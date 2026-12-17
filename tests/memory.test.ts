import "dotenv/config";
import assert from "node:assert/strict";
import test from "node:test";
import { Geniffy } from "geniffy";
import {
  SEED_QUESTIONS,
  TOPICS_CATALOG,
  getMisconceptionLabel,
} from "../data/questionBank.ts";
import {
  EMPTY_MEMORY_FALLBACK,
  MASTERY_STREAK_THRESHOLD,
  clearServerStreakCache,
  computeStudentMisconceptionStates,
  formatBatchEventLine,
  get_served_question_ids,
  hydrate_student_state,
  parseBatchEventLine,
  record_served_question_id,
  record_student_attempt,
  user_space_name,
  type StudentAttemptRecord,
} from "../src/memory/memory.ts";
import {
  chooseNextQuestion,
  deterministicClassifyMisconception,
  sanitizeQuestionForClient,
  validateGeneratedVariantCandidate,
} from "../src/server/tutor.ts";
import { isBearerAllowed, isDemoModeEnabled } from "../src/server/roster.ts";
import { UI_TEXT } from "../src/app/i18n.ts";

test("memory module constants and structured batch event formatting", () => {
  assert.equal(MASTERY_STREAK_THRESHOLD, 2);
  assert.equal(EMPTY_MEMORY_FALLBACK, "Nothing is known about this user yet.");
  assert.equal(user_space_name("student_aarav"), "user_student_aarav");

  const line = formatBatchEventLine({
    evtId: "evt_test123",
    timestamp: "2026-12-16T09:30:00.000Z",
    misconceptionId: "frac_add_denominators",
    topic: "Fractions",
    status: "open",
    studentCode: "STU-01",
  });
  const parsed = parseBatchEventLine(line);
  assert.ok(parsed);
  assert.equal(parsed.evtId, "evt_test123");
  assert.equal(parsed.studentCode, "STU-01");
  assert.equal(parsed.misconceptionId, "frac_add_denominators");
});

test("question bank has >= 8 bilingual questions per topic with stable IDs and 3 variants per misconception", () => {
  for (const topic of TOPICS_CATALOG) {
    const qs = SEED_QUESTIONS.filter((q) => q.topic === topic.topicEn);
    assert.ok(
      qs.length >= 8,
      `Expected >= 8 questions for ${topic.topicEn}, got ${qs.length}`,
    );

    const uniqueIds = new Set(qs.map((q) => q.question_id));
    assert.equal(uniqueIds.size, qs.length);

    for (const q of qs) {
      assert.equal(q.id, q.question_id);
      assert.equal(q.targetMisconceptionId, q.targets_misconception_id);
      assert.ok(q.promptEn.trim().length > 0);
      assert.ok(q.promptBn.trim().length > 0);
      assert.ok(getMisconceptionLabel(q.targetMisconceptionId, "en").length > 0);
      assert.ok(getMisconceptionLabel(q.targetMisconceptionId, "bn").length > 0);
      for (const opt of q.options) {
        assert.ok(opt.textEn.trim().length > 0);
        assert.ok(opt.textBn.trim().length > 0);
      }
    }

    const countsByMisc = new Map<string, number>();
    for (const q of qs.filter((item) => !item.isSyllabusFresh)) {
      countsByMisc.set(
        q.targetMisconceptionId,
        (countsByMisc.get(q.targetMisconceptionId) || 0) + 1,
      );
    }
    for (const [miscId, count] of countsByMisc) {
      assert.ok(
        count >= 3,
        `Expected >= 3 variants for ${topic.topicEn}::${miscId}, got ${count}`,
      );
    }
  }
});

test("200-serve option shuffle covers every position <= 40% each and strips correctOptionId pre-submit", () => {
  const sampleQ = SEED_QUESTIONS[0];
  const positionCounts = [0, 0, 0, 0];

  for (let i = 1; i <= 200; i++) {
    const userId = `student_dist_${i % 17}`;
    const sanitized = sanitizeQuestionForClient(sampleQ, {
      userId,
      serveCounter: i,
    });

    assert.equal("correctOptionId" in sanitized, false);
    assert.equal("correctAnswerText" in sanitized, false);
    assert.equal("explanationEn" in sanitized, false);
    assert.equal(sanitized.options.length, 4);

    const pos = sanitized.options.findIndex((o) => o.id === sampleQ.correctOptionId);
    assert.ok(pos >= 0 && pos < 4);
    positionCounts[pos] += 1;
  }

  for (let pos = 0; pos < 4; pos++) {
    assert.ok(
      positionCounts[pos] > 0,
      `Expected correct answer at option slot ${pos} at least once in 200 serves`,
    );
    assert.ok(
      positionCounts[pos] <= 80,
      `Slot ${pos} received ${positionCounts[pos]}/200 (>40%) correct answers`,
    );
  }
});

test("validateGeneratedVariantCandidate rejects bad fraction math, duplicate prompts, and duplicate options", () => {
  const pool = SEED_QUESTIONS.filter((q) => q.topic === "Fractions");
  const validCandidate = {
    promptEn: "Compute the exact sum: 2/5 + 1/4",
    promptBn: "সঠিক যোগফল নির্ণয় করো: ২/৫ + ১/৪",
    optionAEn: "13/20",
    optionABn: "১৩/২০",
    optionBEn: "3/9",
    optionBBn: "৩/৯",
    optionCEn: "3/20",
    optionCBn: "৩/২০",
    optionDEn: "1/3",
    optionDBn: "১/৩",
    explanationEn: "LCM of 5 and 4 is 20, so 8/20 + 5/20 = 13/20.",
    explanationBn: "৫ ও ৪-এর ল.সা.গু. ২০, তাই ৮/২০ + ৫/২০ = ১৩/২০।",
  };
  assert.equal(validateGeneratedVariantCandidate(validCandidate, pool), true);

  // Reject wrong fraction sum
  assert.equal(
    validateGeneratedVariantCandidate(
      { ...validCandidate, optionAEn: "3/9" },
      pool,
    ),
    false,
  );

  // Reject duplicate options
  assert.equal(
    validateGeneratedVariantCandidate(
      { ...validCandidate, optionCEn: "13/20" },
      pool,
    ),
    false,
  );

  // Reject duplicate prompt from bank
  assert.equal(
    validateGeneratedVariantCandidate(
      { ...validCandidate, promptEn: pool[0].promptEn },
      pool,
    ),
    false,
  );
});

test("unmatched wrong answers fall back cleanly to unclassified misconception id", () => {
  const sampleQ = SEED_QUESTIONS.find((q) => q.id === "q_frac_add_1")!;
  const neutralWrongOpt = sampleQ.options.find(
    (o) => o.id !== sampleQ.correctOptionId && !o.likelyMisconceptionId,
  );
  const misc = deterministicClassifyMisconception(
    sampleQ,
    neutralWrongOpt,
    "Just guessed randomly",
    false,
  );
  assert.equal(misc, "unclassified");
});

test("EN and BN UI_TEXT dictionaries maintain 100% recursive key parity", () => {
  function collectKeys(obj: unknown, prefix = ""): string[] {
    if (Array.isArray(obj)) {
      return [`${prefix}[${obj.length}]`];
    }
    if (obj && typeof obj === "object") {
      return Object.keys(obj)
        .sort()
        .flatMap((k) =>
          collectKeys((obj as Record<string, unknown>)[k], prefix ? `${prefix}.${k}` : k),
        );
    }
    return [prefix];
  }

  assert.deepEqual(collectKeys(UI_TEXT.en), collectKeys(UI_TEXT.bn));
});

test("DEMO_MODE and ALLOW_BEARER default to enabled in dev and disabled in production", () => {
  const prevEnv = process.env.NODE_ENV;
  const prevDemo = process.env.DEMO_MODE;
  const prevBearer = process.env.ALLOW_BEARER;

  try {
    delete process.env.DEMO_MODE;
    delete process.env.ALLOW_BEARER;

    process.env.NODE_ENV = "development";
    assert.equal(isDemoModeEnabled(), true);
    assert.equal(isBearerAllowed(), true);

    process.env.NODE_ENV = "production";
    assert.equal(isDemoModeEnabled(), false);
    assert.equal(isBearerAllowed(), false);

    process.env.DEMO_MODE = "true";
    process.env.ALLOW_BEARER = "true";
    assert.equal(isDemoModeEnabled(), true);
    assert.equal(isBearerAllowed(), true);
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevDemo === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = prevDemo;
    if (prevBearer === undefined) delete process.env.ALLOW_BEARER;
    else process.env.ALLOW_BEARER = prevBearer;
  }
});

test("10 consecutive Next question selections never repeat in any topic (en & bn)", () => {
  for (const lang of ["en", "bn"] as const) {
    for (const topic of TOPICS_CATALOG) {
      const pool = SEED_QUESTIONS.filter((q) => q.topic === topic.topicEn);
      const excluded = new Set<string>();
      const servedOrder: string[] = [];

      for (let i = 0; i < 10; i++) {
        const res = chooseNextQuestion({
          pool,
          states: [],
          excludeIds: excluded,
        });
        assert.equal(res.exhausted, false);
        assert.ok(res.question, `Expected question #${i + 1} for ${topic.topicEn} (${lang})`);
        const prompt = lang === "bn" ? res.question.promptBn : res.question.promptEn;
        assert.ok(prompt.trim().length > 0);
        assert.equal(
          excluded.has(res.question.id),
          false,
          `Repeated question ${res.question.id} on step ${i + 1} in ${topic.topicEn}`,
        );
        excluded.add(res.question.id);
        servedOrder.push(res.question.id);
      }

      assert.equal(new Set(servedOrder).size, 10);

      // Consume the 11th question, then confirm exhausted state
      const eleventh = chooseNextQuestion({ pool, states: [], excludeIds: excluded });
      assert.ok(eleventh.question);
      excluded.add(eleventh.question.id);

      const twelfth = chooseNextQuestion({ pool, states: [], excludeIds: excluded });
      assert.equal(twelfth.exhausted, true);
      assert.equal(twelfth.question, null);
    }
  }
});

test("answering the same questionId twice does not advance streak to mastery", () => {
  const baseAttempt = {
    subject: "Madhyamik Maths",
    topic: "Fractions",
    questionPrompt: "What is 1/2 + 1/3?",
    misconceptionId: "frac_add_denominators",
    misconceptionLabel: "Adds numerators and denominators directly when adding fractions",
    streak: 0,
  };

  const attempts: StudentAttemptRecord[] = [
    {
      ...baseAttempt,
      evtId: "evt_1",
      timestamp: "2026-12-16T10:00:00.000Z",
      questionId: "q_frac_add_1",
      answer: "2/5",
      reasoning: "Added tops and bottoms",
      correct: false,
      status: "open",
    },
    {
      ...baseAttempt,
      evtId: "evt_2",
      timestamp: "2026-12-16T10:01:00.000Z",
      questionId: "q_frac_add_1",
      answer: "5/6",
      reasoning: "Used LCM 6",
      correct: true,
      status: "improving",
    },
    {
      ...baseAttempt,
      evtId: "evt_3",
      timestamp: "2026-12-16T10:02:00.000Z",
      questionId: "q_frac_add_1", // Same question ID repeated!
      answer: "5/6",
      reasoning: "Used LCM 6 again",
      correct: true,
      status: "improving",
    },
  ];

  const afterDup = computeStudentMisconceptionStates(attempts);
  const stateAfterDup = afterDup.get("frac_add_denominators");
  assert.ok(stateAfterDup);
  assert.equal(stateAfterDup.streak, 1);
  assert.equal(stateAfterDup.status, "improving");
  assert.deepEqual(stateAfterDup.correctQuestionIds, ["q_frac_add_1"]);

  // Answering a DIFFERENT questionId advances streak to 2 (mastered)
  attempts.push({
    ...baseAttempt,
    evtId: "evt_4",
    timestamp: "2026-12-16T10:03:00.000Z",
    questionId: "q_frac_add_2",
    questionPrompt: "Solve: 1/4 + 2/3",
    answer: "11/12",
    reasoning: "Used LCM 12",
    correct: true,
    status: "mastered",
  });

  const afterDistinct = computeStudentMisconceptionStates(attempts);
  const stateAfterDistinct = afterDistinct.get("frac_add_denominators");
  assert.ok(stateAfterDistinct);
  assert.equal(stateAfterDistinct.streak, 2);
  assert.equal(stateAfterDistinct.status, "mastered");
  assert.deepEqual(stateAfterDistinct.correctQuestionIds, [
    "q_frac_add_1",
    "q_frac_add_2",
  ]);
});

test("mastered misconceptions never drive the opener", () => {
  const pool = SEED_QUESTIONS.filter((q) => q.topic === "Fractions");
  const states = Array.from(
    computeStudentMisconceptionStates([
      {
        evtId: "evt_m1",
        timestamp: "2026-12-16T10:00:00.000Z",
        subject: "Madhyamik Maths",
        topic: "Fractions",
        questionId: "q_frac_add_1",
        questionPrompt: "What is 1/2 + 1/3?",
        answer: "5/6",
        reasoning: "Used LCM 6",
        correct: true,
        misconceptionId: "frac_add_denominators",
        misconceptionLabel: "Adds denominators",
        status: "improving",
        streak: 1,
      },
      {
        evtId: "evt_m2",
        timestamp: "2026-12-16T10:01:00.000Z",
        subject: "Madhyamik Maths",
        topic: "Fractions",
        questionId: "q_frac_add_2",
        questionPrompt: "Solve: 1/4 + 2/3",
        answer: "11/12",
        reasoning: "Used LCM 12",
        correct: true,
        misconceptionId: "frac_add_denominators",
        misconceptionLabel: "Adds denominators",
        status: "mastered",
        streak: 2,
      },
    ]).values(),
  );

  // Even though q_frac_add_3 is unseen, frac_add_denominators is mastered so it must NOT drive the opener
  const pick = chooseNextQuestion({
    pool,
    states,
    excludeIds: new Set(["q_frac_add_1", "q_frac_add_2"]),
  });
  assert.ok(pick.question);
  assert.equal(pick.targetedMisconception, null);
  assert.notEqual(pick.question.targetMisconceptionId, "frac_add_denominators");
});

test("Geniffy round-trip & restart rotation persistence: save, clear cache, rehydrate, and forget", async (t) => {
  const apiKey = process.env.GENIFFY_API_KEY?.trim();
  if (!apiKey) {
    t.skip("GENIFFY_API_KEY is not set; skipping live Geniffy integration test.");
    return;
  }

  const client = new Geniffy({ apiKey });
  const testUser = `test_rot_${Date.now()}`;

  try {
    await record_student_attempt(testUser, {
      subject: "Madhyamik Maths",
      topic: "Fractions",
      questionId: "q_frac_add_1",
      questionPrompt: "What is 1/2 + 1/3?",
      answer: "2/5",
      reasoning: "Added tops and bottoms",
      correct: false,
      misconceptionId: "frac_add_denominators",
      misconceptionLabel: "Adds numerators and denominators directly",
      waitForLearn: true,
    });
    await record_served_question_id(testUser, "Fractions", "q_frac_add_1");

    // Simulate server restart
    clearServerStreakCache(testUser);

    const [rehydrated, servedAfterRestart] = await Promise.all([
      hydrate_student_state(testUser),
      get_served_question_ids(testUser, "Fractions"),
    ]);

    assert.ok(
      rehydrated.states.some((s) => s.misconceptionId === "frac_add_denominators"),
    );
    assert.ok(servedAfterRestart.includes("q_frac_add_1"));
  } finally {
    await client.forgetSpace(user_space_name(testUser)).catch(() => undefined);
  }
});
