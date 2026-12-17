import "dotenv/config";
import express, { type Request, type Response } from "express";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import {
  SEED_QUESTIONS,
  SYLLABUS_SEED_TEXT,
  TOPICS_CATALOG,
  getMisconceptionLabel,
  normalizeMisconceptionId,
  type LanguageCode,
} from "./data/questionBank.ts";
import {
  MASTERY_STREAK_THRESHOLD,
  MemoryGatewayError,
  add_syllabus,
  clearServerStreakCache,
  context_for,
  correct_memory,
  delete_memory,
  find_generated_variant,
  forget,
  forget_batch_space,
  get_or_compute_batch_cached,
  hydrate_student_state,
  list_batch_events,
  list_memories,
  recall,
  record_student_attempt,
  search_batch,
  wait_for_source,
} from "./src/memory/memory.ts";
import {
  DEFAULT_BATCH_CODE,
  DEFAULT_BATCH_NAME,
  DEMO_ACCOUNTS,
  DEMO_BATCH_SIZE,
  SESSION_COOKIE_NAME,
  createSessionCookieToken,
  getAccountById,
  getStudentNameByCode,
  isBearerAllowed,
  isDemoModeEnabled,
  requireAuth,
  requireTeacher,
  resolveSessionSecret,
  verifyOriginHost,
  type AuthedRequest,
} from "./src/server/roster.ts";
import {
  diagnoseAttempt,
  generateClassPlan,
  getGeminiHealth,
  runGeminiStartupSelfTest,
  selectPracticeQuestion,
} from "./src/server/tutor.ts";

// Validate session secret on startup (refuses to boot in production if missing)
resolveSessionSecret();

function parseLanguage(raw: unknown): LanguageCode {
  return raw === "bn" ? "bn" : "en";
}

function sendMemoryError(res: Response, err: unknown): void {
  if (err instanceof MemoryGatewayError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  res.status(500).json({ error: "Unexpected server error. Please try again." });
}

function buildCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isProd,
    path: "/",
    maxAge: 14 * 24 * 60 * 60 * 1000,
  };
}

interface DemoJobStatus {
  id: string;
  action: "seed" | "reset";
  status: "idle" | "running" | "done" | "error";
  completedSteps: number;
  totalSteps: number;
  percent: number;
  currentStepLabel: string;
  message: string;
  error?: string;
  updatedAt: string;
}

const demoJobState: DemoJobStatus = {
  id: "none",
  action: "seed",
  status: "idle",
  completedSteps: 0,
  totalSteps: 0,
  percent: 0,
  currentStepLabel: "",
  message: "",
  updatedAt: new Date().toISOString(),
};

function updateDemoJob(patch: Partial<DemoJobStatus>) {
  Object.assign(demoJobState, patch, { updatedAt: new Date().toISOString() });
}

export async function createAppServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", verifyOriginHost);

  // Health endpoint for Render / Railway
  app.get("/api/health", (_req: Request, res: Response) => {
    const gem = getGeminiHealth();
    res.json({
      ok: true,
      env: process.env.NODE_ENV || "development",
      geniffyConfigured: Boolean(process.env.GENIFFY_API_KEY?.trim()),
      geminiConfigured: gem.configured,
      geminiOk: gem.ok,
      geminiModel: gem.model,
      demoMode: isDemoModeEnabled(),
      allowBearer: isBearerAllowed(),
    });
  });

  // Demo Auth Routes (test accounts only)
  app.get("/api/auth/demo-accounts", (_req: Request, res: Response) => {
    res.json({
      accounts: DEMO_ACCOUNTS.map((a) => ({
        id: a.id,
        studentCode: a.studentCode,
        name: a.name,
        role: a.role,
        batchCode: a.batchCode,
        batchName: a.batchName,
        examTrack: a.examTrack,
      })),
    });
  });

  app.post("/api/auth/login", (req: Request, res: Response) => {
    const accountId =
      typeof req.body?.accountId === "string" ? req.body.accountId.trim() : "";
    const account = getAccountById(accountId);
    if (!account) {
      res.status(400).json({ error: "Please choose a valid demo account." });
      return;
    }

    const token = createSessionCookieToken(account);
    res.cookie(SESSION_COOKIE_NAME, token, buildCookieOptions());
    res.json(
      isBearerAllowed()
        ? { user: account, sessionToken: token }
        : { user: account },
    );
  });

  app.post("/api/auth/logout", (_req: Request, res: Response) => {
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    res.json({ signedOut: true });
  });

  app.get("/api/auth/me", requireAuth, (req: AuthedRequest, res: Response) => {
    res.json({ user: req.user, demoMode: isDemoModeEnabled() });
  });

  // Catalog endpoint
  app.get("/api/topics", (_req: Request, res: Response) => {
    res.json({
      topics: TOPICS_CATALOG,
      masteryThreshold: MASTERY_STREAK_THRESHOLD,
    });
  });

  // Student Home & Mastery Map (driven by Geniffy recall + memories.list/attempts)
  app.get(
    "/api/student/overview",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const lang = parseLanguage(req.query?.lang);
      try {
        const [briefingResult, hydrated] = await Promise.all([
          recall(user.id, "recent mistakes and study progress"),
          hydrate_student_state(user.id),
        ]);

        const topicSummaries = TOPICS_CATALOG.map((topic) => {
          const states = hydrated.states.filter(
            (s) => s.topic === topic.topicEn,
          );
          const openCount = states.filter((s) => s.status === "open").length;
          const improvingCount = states.filter(
            (s) => s.status === "improving",
          ).length;
          const masteredCount = states.filter(
            (s) => s.status === "mastered",
          ).length;
          const totalTracked = states.length;
          const masteryPercent =
            totalTracked === 0
              ? 0
              : Math.round(
                  ((masteredCount + improvingCount * 0.5) / totalTracked) * 100,
                );
          return {
            ...topic,
            openCount,
            improvingCount,
            masteredCount,
            totalTracked,
            masteryPercent,
          };
        });

        // Compute consecutive correct streak from latest attempts
        let currentStreak = 0;
        for (let i = hydrated.attempts.length - 1; i >= 0; i--) {
          if (hydrated.attempts[i].correct) {
            currentStreak++;
          } else {
            break;
          }
        }

        const rawTarget =
          hydrated.states.find((s) => s.status === "open") ||
          hydrated.states.find((s) => s.status === "improving") ||
          null;

        const localizedStates = hydrated.states.map((s) => ({
          ...s,
          misconceptionLabel: getMisconceptionLabel(s.misconceptionId, lang),
        }));

        const nextTarget = rawTarget
          ? {
              ...rawTarget,
              misconceptionLabel: getMisconceptionLabel(
                rawTarget.misconceptionId,
                lang,
              ),
            }
          : null;

        const topicCatalogMatch = nextTarget
          ? TOPICS_CATALOG.find((tc) => tc.topicEn === nextTarget.topic)
          : null;
        const targetTopicDisplay = nextTarget
          ? lang === "bn"
            ? topicCatalogMatch?.topicBn || nextTarget.topic
            : nextTarget.topic
          : "";

        const nextFocusSummary = nextTarget
          ? lang === "bn"
            ? `${targetTopicDisplay} · ${nextTarget.misconceptionLabel}`
            : `${targetTopicDisplay} · ${nextTarget.misconceptionLabel}`
          : hydrated.states.some((s) => s.status === "mastered")
            ? lang === "bn"
              ? "আগের সব চিহ্নিত ভুল ধারণা আয়ত্ত হয়েছে! নতুন অনুশীলনের জন্য একটি বিষয় বেছে নাও।"
              : "All tracked misconceptions are mastered. Pick any topic below to explore fresh questions."
            : null;

        res.json({
          briefing: briefingResult.briefing,
          hasMemory: briefingResult.hasMemory,
          currentStreak,
          masteryThreshold: MASTERY_STREAK_THRESHOLD,
          nextTarget,
          nextFocusSummary,
          topicSummaries,
          misconceptions: localizedStates,
          timeline: [...hydrated.attempts].reverse().slice(0, 30),
        });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  // Practice Step 1: Recall memory + syllabus BEFORE picking opener question
  app.post(
    "/api/practice/start",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const topic =
        typeof req.body?.topic === "string" && req.body.topic.trim()
          ? req.body.topic.trim()
          : "Fractions";
      const lang = parseLanguage(req.body?.lang);
      const excludeQuestionIds = Array.isArray(req.body?.excludeQuestionIds)
        ? req.body.excludeQuestionIds.filter(
            (id: unknown): id is string => typeof id === "string",
          )
        : [];
      const resetRotation = Boolean(req.body?.resetRotation);

      try {
        const result = await selectPracticeQuestion({
          userId: user.id,
          batchCode: user.batchCode,
          topic,
          lang,
          excludeQuestionIds,
          resetRotation,
        });
        res.json(result);
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  // Practice Step 2: Diagnose reasoning, save to student space + structured batch event
  app.post(
    "/api/practice/submit",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const questionId =
        typeof req.body?.questionId === "string"
          ? req.body.questionId.trim()
          : "";
      const selectedOptionId =
        typeof req.body?.selectedOptionId === "string"
          ? req.body.selectedOptionId.trim()
          : "";
      const reasoning =
        typeof req.body?.reasoning === "string"
          ? req.body.reasoning.trim()
          : "";
      const lang = parseLanguage(req.body?.lang);

      const question =
        SEED_QUESTIONS.find((q) => q.id === questionId) ||
        (await find_generated_variant(user.id, questionId));
      if (!question) {
        res.status(400).json({ error: "Selected question was not found." });
        return;
      }
      if (!selectedOptionId) {
        res.status(400).json({ error: "Please choose an answer option." });
        return;
      }
      if (reasoning.length < 4 || reasoning.length > 600) {
        res.status(400).json({
          error: "Please write a short 'Why I chose this' explanation (4-600 chars).",
        });
        return;
      }

      try {
        const diagnosis = await diagnoseAttempt({
          userId: user.id,
          batchCode: user.batchCode,
          question,
          selectedOptionId,
          reasoning,
          lang,
        });

        const selectedOption = question.options.find(
          (o) => o.id === selectedOptionId,
        );
        const answerDisplay = selectedOption
          ? lang === "bn"
            ? selectedOption.textBn
            : selectedOption.textEn
          : selectedOptionId;

        const saved = await record_student_attempt(user.id, {
          subject: question.subject,
          topic: question.topic,
          questionId: question.id,
          questionPrompt: question.promptEn,
          answer: answerDisplay,
          reasoning,
          correct: diagnosis.correct,
          misconceptionId: diagnosis.misconceptionId,
          misconceptionLabel: diagnosis.misconceptionLabel,
          batchCode: user.batchCode,
          studentCode: user.studentCode,
          waitForLearn: Boolean(req.body?.waitForLearn),
        });

        res.json({
          correct: diagnosis.correct,
          correctOptionId: question.correctOptionId,
          misconceptionId: diagnosis.misconceptionId,
          misconceptionLabel: diagnosis.misconceptionLabel,
          feedbackText: diagnosis.feedbackText,
          usedFallback: diagnosis.usedFallback,
          briefingUsed: diagnosis.briefingUsed,
          attempt: saved.attempt,
          state: saved.state,
          masteredNow: saved.masteredNow,
          previousMemoryCorrected: saved.previousMemoryCorrected,
        });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  // "What do you remember?" page
  app.get(
    "/api/student/remember",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const q =
        typeof req.query?.q === "string" && req.query.q.trim()
          ? req.query.q.trim()
          : "What mistakes, misconceptions, and topics have I practiced recently?";

      try {
        const [contextResult, listed, hydrated] = await Promise.all([
          context_for(user.id, q),
          list_memories(user.id),
          hydrate_student_state(user.id),
        ]);

        res.json({
          query: q,
          contextText: contextResult.context,
          empty: contextResult.empty,
          memories: listed.memories,
          total: listed.total,
          states: hydrated.states,
        });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  app.post(
    "/api/student/memories/:id/correct",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const memoryId = Number(req.params.id);
      const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

      if (!Number.isInteger(memoryId) || memoryId <= 0) {
        res.status(400).json({ error: "Invalid memory ID." });
        return;
      }
      if (text.length < 3 || text.length > 1000) {
        res
          .status(400)
          .json({ error: "Enter a correction between 3 and 1000 characters." });
        return;
      }

      try {
        const result = await correct_memory(user.id, memoryId, text);
        res.json(result);
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  app.delete(
    "/api/student/memories/:id",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const memoryId = Number(req.params.id);
      if (!Number.isInteger(memoryId) || memoryId <= 0) {
        res.status(400).json({ error: "Invalid memory ID." });
        return;
      }
      try {
        await delete_memory(user.id, memoryId);
        clearServerStreakCache(user.id);
        res.json({ deleted: true });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  // "Forget me": erases student's space AND removes their pseudonymous batch events
  app.post(
    "/api/student/forget",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      try {
        const result = await forget(user.id, {
          batchCode: user.batchCode,
          studentCode: user.studentCode,
        });
        res.json({
          forgotten: true,
          removedBatchEvents: result.removedBatchEvents,
        });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  // Teacher Dashboard: exact mistake clusters from structured batch events
  async function computeBatchClusters(
    batchCode: string,
    lang: LanguageCode,
  ) {
    const events = await list_batch_events(batchCode);

    // Latest status per (studentCode, misconceptionId)
    const studentMisconceptionLatest = new Map<
      string,
      {
        studentCode: string;
        misconceptionId: string;
        topic: string;
        status: "open" | "improving" | "mastered";
        timestamp: string;
      }
    >();

    for (const ev of events) {
      const normId = normalizeMisconceptionId(ev.misconceptionId);
      const key = `${ev.studentCode}::${normId}`;
      studentMisconceptionLatest.set(key, {
        studentCode: ev.studentCode,
        misconceptionId: normId,
        topic: ev.topic,
        status: ev.status,
        timestamp: ev.timestamp,
      });
    }

    const clusterMap = new Map<
      string,
      {
        misconceptionId: string;
        label: string;
        topic: string;
        totalEvents: number;
        openCount: number;
        improvingCount: number;
        masteredCount: number;
        students: Array<{
          studentCode: string;
          studentName: string;
          status: "open" | "improving" | "mastered";
          lastSeen: string;
        }>;
      }
    >();

    for (const ev of events) {
      const normId = normalizeMisconceptionId(ev.misconceptionId);
      const existing = clusterMap.get(normId);
      if (!existing) {
        clusterMap.set(normId, {
          misconceptionId: normId,
          label: getMisconceptionLabel(normId, lang),
          topic: ev.topic,
          totalEvents: 1,
          openCount: 0,
          improvingCount: 0,
          masteredCount: 0,
          students: [],
        });
      } else {
        existing.totalEvents += 1;
      }
    }

    for (const latest of studentMisconceptionLatest.values()) {
      const cluster = clusterMap.get(latest.misconceptionId);
      if (!cluster) continue;
      if (latest.status === "open") cluster.openCount += 1;
      else if (latest.status === "improving") cluster.improvingCount += 1;
      else cluster.masteredCount += 1;

      cluster.students.push({
        studentCode: latest.studentCode,
        studentName: getStudentNameByCode(latest.studentCode).replace(" (Demo)", ""),
        status: latest.status,
        lastSeen: latest.timestamp,
      });
    }

    const clusters = Array.from(clusterMap.values()).sort((a, b) => {
      const activeA = a.openCount + a.improvingCount;
      const activeB = b.openCount + b.improvingCount;
      if (activeB !== activeA) return activeB - activeA;
      return b.totalEvents - a.totalEvents;
    });

    return { events, clusters };
  }

  app.get(
    "/api/teacher/dashboard",
    requireAuth,
    requireTeacher,
    async (req: AuthedRequest, res: Response) => {
      const lang = parseLanguage(req.query?.lang);
      const batchCode = req.user!.batchCode || DEFAULT_BATCH_CODE;

      try {
        const [{ events, clusters }, batchSearch] = await get_or_compute_batch_cached(
          batchCode,
          `dashboard_${lang}`,
          () =>
            Promise.all([
              computeBatchClusters(batchCode, lang),
              search_batch(batchCode, "syllabus misconceptions fractions algebra", 6),
            ]),
        );

        const activeStudentsSet = new Set(events.map((e) => e.studentCode));

        res.json({
          batchCode,
          batchName: req.user!.batchName || DEFAULT_BATCH_NAME,
          batchSize: DEMO_BATCH_SIZE,
          activeDemoStudents: activeStudentsSet.size,
          totalEvents: events.length,
          clusters,
          batchBriefing: batchSearch.briefing,
          syllabusHighlights: batchSearch.memories.map((m) => m.text).slice(0, 5),
        });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  app.post(
    "/api/teacher/plan",
    requireAuth,
    requireTeacher,
    async (req: AuthedRequest, res: Response) => {
      const lang = parseLanguage(req.body?.lang);
      const batchCode = req.user!.batchCode || DEFAULT_BATCH_CODE;

      try {
        const { clusters } = await get_or_compute_batch_cached(
          batchCode,
          `clusters_${lang}`,
          () => computeBatchClusters(batchCode, lang),
        );
        const plan = await generateClassPlan({
          batchCode,
          clusters: clusters.map((c) => ({
            misconceptionId: c.misconceptionId,
            label: c.label,
            topic: c.topic,
            studentCount: c.students.length,
            openCount: c.openCount,
          })),
          lang,
        });
        res.json(plan);
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  app.post(
    "/api/teacher/syllabus",
    requireAuth,
    requireTeacher,
    async (req: AuthedRequest, res: Response) => {
      const batchCode = req.user!.batchCode || DEFAULT_BATCH_CODE;
      const filename =
        typeof req.body?.filename === "string" && req.body.filename.trim()
          ? req.body.filename.trim()
          : "syllabus_notes.txt";
      const content =
        typeof req.body?.content === "string" ? req.body.content.trim() : "";

      if (content.length < 10 || content.length > 50000) {
        res.status(400).json({
          error: "Syllabus content must be between 10 and 50,000 characters.",
        });
        return;
      }

      try {
        const source = await add_syllabus(
          batchCode,
          content,
          filename,
          `Batch syllabus · ${filename}`,
        );
        res.status(201).json({ source });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  app.post(
    "/api/sources/wait",
    requireAuth,
    async (req: AuthedRequest, res: Response) => {
      const user = req.user!;
      const sourceId =
        typeof req.body?.sourceId === "string" ? req.body.sourceId.trim() : "";
      if (!sourceId) {
        res.status(400).json({ error: "Missing sourceId." });
        return;
      }
      try {
        const source = await wait_for_source("user", user.id, sourceId);
        res.json({ source });
      } catch (err) {
        sendMemoryError(res, err);
      }
    },
  );

  // Demo helper endpoints (/demo) — guarded by DEMO_MODE + Teacher role + background job
  app.get(
    "/api/demo/status",
    requireAuth,
    requireTeacher,
    (_req: AuthedRequest, res: Response) => {
      res.json({
        demoMode: isDemoModeEnabled(),
        job: demoJobState,
      });
    },
  );

  app.post(
    "/api/demo/seed",
    requireAuth,
    requireTeacher,
    (req: AuthedRequest, res: Response) => {
      if (!isDemoModeEnabled()) {
        res.status(403).json({
          error: "Demo seeding is disabled in production unless DEMO_MODE=true.",
        });
        return;
      }
      if (demoJobState.status === "running") {
        res.status(202).json({ accepted: true, job: demoJobState });
        return;
      }

      const batchCode = req.user!.batchCode || DEFAULT_BATCH_CODE;
      const studentAccounts = DEMO_ACCOUNTS.filter((a) => a.role === "student");

      // Keep student_aarav (STU-01) clean so the live demo's "1/2 + 1/3 = 2/5" flow starts fresh
      const seededAttempts = [
        {
          id: "student_diya",
          code: "STU-02",
          qId: "q_frac_add_1",
          ans: "2/5",
          reason: "Added 1+1 for numerator and 2+3 for denominator",
          correct: false,
          miscId: "frac_add_denominators",
        },
        {
          id: "student_kabya",
          code: "STU-03",
          qId: "q_alg_identity_1",
          ans: "x² + 9",
          reason: "Squared x and squared 3 separately",
          correct: false,
          miscId: "alg_drop_2ab",
        },
        {
          id: "student_riya",
          code: "STU-04",
          qId: "q_frac_add_2",
          ans: "3/7",
          reason: "Added numerators 1+2 and denominators 4+3",
          correct: false,
          miscId: "frac_add_denominators",
        },
        {
          id: "student_riya",
          code: "STU-04",
          qId: "q_frac_add_3",
          ans: "9/10",
          reason: "Found common denominator 10 first: 4/10 + 5/10",
          correct: true,
          miscId: "frac_add_denominators",
        },
        {
          id: "student_sourav",
          code: "STU-05",
          qId: "q_phys_motion_1",
          ans: "25 km/h",
          reason: "Took arithmetic mean of 20 and 30",
          correct: false,
          miscId: "phys_avg_speed_mean",
        },
        {
          id: "student_anisha",
          code: "STU-06",
          qId: "q_chem_ph_1",
          ans: "Solution Y (pH 5)",
          reason: "Assumed higher pH number means stronger acid",
          correct: false,
          miscId: "chem_higher_ph_acid",
        },
        {
          id: "student_ritam",
          code: "STU-07",
          qId: "q_frac_add_1",
          ans: "2/5",
          reason: "Added numerators and denominators directly",
          correct: false,
          miscId: "frac_add_denominators",
        },
        {
          id: "student_ritam",
          code: "STU-07",
          qId: "q_frac_add_2",
          ans: "11/12",
          reason: "Used LCM 12: 3/12 + 8/12 = 11/12",
          correct: true,
          miscId: "frac_add_denominators",
        },
        {
          id: "student_ritam",
          code: "STU-07",
          qId: "q_frac_add_3",
          ans: "9/10",
          reason: "Used common denominator 10: 4/10 + 5/10",
          correct: true,
          miscId: "frac_add_denominators",
        },
        {
          id: "student_tania",
          code: "STU-08",
          qId: "q_alg_identity_2",
          ans: "a² + 25",
          reason: "Squared each term inside brackets without middle term",
          correct: false,
          miscId: "alg_drop_2ab",
        },
        {
          id: "student_neel",
          code: "STU-09",
          qId: "q_phys_acc_1",
          ans: "Zero",
          reason: "Assumed zero velocity at peak means zero acceleration",
          correct: false,
          miscId: "phys_zero_vel_zero_acc",
        },
        {
          id: "student_neel",
          code: "STU-09",
          qId: "q_phys_acc_2",
          ans: "10 m/s² downward",
          reason: "Gravity keeps pulling downward even at peak height",
          correct: true,
          miscId: "phys_zero_vel_zero_acc",
        },
        {
          id: "student_megha",
          code: "STU-10",
          qId: "q_alg_sign_1",
          ans: "x = 2",
          reason: "Moved -5 across equals as -5 instead of +5, getting 2x = 9 - 5",
          correct: false,
          miscId: "alg_transpose_sign",
        },
      ];

      const totalSteps = studentAccounts.length + 2 + seededAttempts.length;
      const jobId = `seed_${Date.now()}`;
      updateDemoJob({
        id: jobId,
        action: "seed",
        status: "running",
        completedSteps: 0,
        totalSteps,
        percent: 2,
        currentStepLabel: "Clearing demo spaces before idempotent re-seed…",
        message: "Clearing existing demo data…",
        error: undefined,
      });

      void (async () => {
        try {
          let done = 0;
          // 1) Idempotent reset first (students + batch)
          for (const st of studentAccounts) {
            await forget(st.id);
            done++;
            updateDemoJob({
              completedSteps: done,
              percent: Math.round((done / totalSteps) * 100),
              currentStepLabel: `Cleared ${st.studentCode || st.id}`,
            });
          }
          await forget_batch_space(batchCode);
          clearServerStreakCache();
          done++;
          updateDemoJob({
            completedSteps: done,
            percent: Math.round((done / totalSteps) * 100),
            currentStepLabel: "Cleared batch space",
          });

          // 2) Upload syllabus
          await add_syllabus(
            batchCode,
            SYLLABUS_SEED_TEXT,
            "madhyamik_2027_batch_a_syllabus.txt",
            "Madhyamik 2027 Batch A Syllabus",
          );
          done++;
          updateDemoJob({
            completedSteps: done,
            percent: Math.round((done / totalSteps) * 100),
            currentStepLabel: "Learned batch syllabus",
          });

          // 3) Seed 9 peer students (leaving Aarav clean)
          for (const item of seededAttempts) {
            const q = SEED_QUESTIONS.find((sq) => sq.id === item.qId)!;
            await record_student_attempt(item.id, {
              subject: q.subject,
              topic: q.topic,
              questionId: q.id,
              questionPrompt: q.promptEn,
              answer: item.ans,
              reasoning: item.reason,
              correct: item.correct,
              misconceptionId: item.miscId,
              misconceptionLabel: getMisconceptionLabel(item.miscId, "en"),
              batchCode,
              studentCode: item.code,
              waitForLearn: false,
            });
            done++;
            updateDemoJob({
              completedSteps: done,
              percent: Math.round((done / totalSteps) * 100),
              currentStepLabel: `Seeded ${item.code} (${q.topic})`,
            });
          }

          updateDemoJob({
            status: "done",
            completedSteps: totalSteps,
            percent: 100,
            currentStepLabel: "Complete",
            message: "Seeded syllabus and 9 peer students cleanly; Aarav (STU-01) kept clean for live demo.",
          });
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Demo seeding failed.";
          updateDemoJob({
            status: "error",
            error: msg,
            message: msg,
          });
        }
      })();

      res.status(202).json({ accepted: true, job: demoJobState });
    },
  );

  app.post(
    "/api/demo/reset",
    requireAuth,
    requireTeacher,
    (req: AuthedRequest, res: Response) => {
      if (!isDemoModeEnabled()) {
        res.status(403).json({
          error: "Demo reset is disabled in production unless DEMO_MODE=true.",
        });
        return;
      }
      if (demoJobState.status === "running") {
        res.status(202).json({ accepted: true, job: demoJobState });
        return;
      }

      const batchCode = req.user!.batchCode || DEFAULT_BATCH_CODE;
      const studentAccounts = DEMO_ACCOUNTS.filter((a) => a.role === "student");
      const totalSteps = studentAccounts.length + 1;
      const jobId = `reset_${Date.now()}`;

      updateDemoJob({
        id: jobId,
        action: "reset",
        status: "running",
        completedSteps: 0,
        totalSteps,
        percent: 5,
        currentStepLabel: "Resetting student spaces…",
        message: "Clearing demo spaces…",
        error: undefined,
      });

      void (async () => {
        try {
          let done = 0;
          for (const student of studentAccounts) {
            await forget(student.id);
            done++;
            updateDemoJob({
              completedSteps: done,
              percent: Math.round((done / totalSteps) * 100),
              currentStepLabel: `Cleared ${student.studentCode || student.id}`,
            });
          }
          await forget_batch_space(batchCode);
          clearServerStreakCache();
          updateDemoJob({
            status: "done",
            completedSteps: totalSteps,
            percent: 100,
            currentStepLabel: "Complete",
            message: "All demo student spaces and the batch space have been cleared.",
          });
        } catch (err) {
          const msg =
            err instanceof Error ? err.message : "Demo reset failed.";
          updateDemoJob({
            status: "error",
            error: msg,
            message: msg,
          });
        }
      })();

      res.status(202).json({ accepted: true, job: demoJobState });
    },
  );

  // Unknown API routes always return structured JSON 404 before frontend fallback
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "API route not found." });
  });

  // Frontend serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  return app;
}

const port = Number(process.env.PORT) || 3000;
createAppServer()
  .then((app) => {
    app.listen(port, "0.0.0.0", () => {
      console.log(`SmritiX listening on http://0.0.0.0:${port}`);
      void runGeminiStartupSelfTest();
    });
  })
  .catch((err) => {
    console.error("Failed to start SmritiX:", err);
    process.exit(1);
  });
