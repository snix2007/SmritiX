import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import {
  MASTERY_STREAK_THRESHOLD,
  add_syllabus,
  clearServerStreakCache,
  forget,
  forget_batch_space,
  get_memory_detail,
  hydrate_student_state,
  list_batch_events,
  list_memories,
  recall,
  record_batch_event,
  record_student_attempt,
  remember,
  search_batch,
} from "../src/memory/memory.ts";
import { selectPracticeQuestion } from "../src/server/tutor.ts";

type CheckStatus = "PASS" | "FAIL" | "SKIP";

interface CheckResult {
  id: number;
  name: string;
  rubric: string;
  status: CheckStatus;
  detail: string;
}

function scanForLeakedKeys(): { ok: boolean; detail: string } {
  const rootDir = process.cwd();
  const scanDirs = ["src", "server.ts", "data", "scripts", "dist"];
  const suspiciousPatterns = [
    /gnf_live_[A-Za-z0-9_-]{12,}/,
    /AIza[0-9A-Za-z_-]{20,}/,
  ];

  const findings: string[] = [];

  function walk(targetPath: string) {
    if (!fs.existsSync(targetPath)) return;
    const stat = fs.statSync(targetPath);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(targetPath)) {
        if (entry === "node_modules" || entry === ".git") continue;
        walk(path.join(targetPath, entry));
      }
      return;
    }

    if (!/\.(ts|tsx|js|mjs|cjs|html)$/.test(targetPath)) return;
    const content = fs.readFileSync(targetPath, "utf8");
    for (const pat of suspiciousPatterns) {
      if (pat.test(content)) {
        findings.push(`Matched secret pattern in ${path.relative(rootDir, targetPath)}`);
      }
    }
    if (
      targetPath.startsWith(path.join(rootDir, "dist")) &&
      content.includes("GENIFFY_API_KEY")
    ) {
      findings.push(`GENIFFY_API_KEY string found in client bundle: ${path.relative(rootDir, targetPath)}`);
    }
  }

  for (const d of scanDirs) {
    walk(path.join(rootDir, d));
  }

  // Also ensure only src/memory/memory.ts references process.env.GENIFFY_API_KEY in src/
  const memoryFile = path.join(rootDir, "src", "memory", "memory.ts");
  const memoryContent = fs.readFileSync(memoryFile, "utf8");
  if (!memoryContent.includes("process.env.GENIFFY_API_KEY")) {
    findings.push("src/memory/memory.ts does not read process.env.GENIFFY_API_KEY");
  }

  return findings.length === 0
    ? { ok: true, detail: "GENIFFY_API_KEY read only from env in src/memory/memory.ts; 0 leaks in repo or dist/." }
    : { ok: false, detail: findings.join("; ") };
}

async function runVerification() {
  const results: CheckResult[] = [];
  const hasGeniffyKey = Boolean(process.env.GENIFFY_API_KEY?.trim());

  // 1. Key hygiene & client bundle grep
  const keyCheck = scanForLeakedKeys();
  results.push({
    id: 1,
    name: "Env-only GENIFFY_API_KEY & repo/bundle leak scan",
    rubric: "Technical execution (20%)",
    status: keyCheck.ok ? "PASS" : "FAIL",
    detail: keyCheck.detail,
  });

  if (!hasGeniffyKey) {
    const blockedReason =
      "Skipped: GENIFFY_API_KEY is not set. Add GENIFFY_API_KEY in .env or Settings > Secrets and re-run `npm run verify:geniffy`.";
    const pendingItems: Array<[number, string, string]> = [
      [2, "Space isolation between two test students", "Geniffy depth (30%)"],
      [3, "Save misconception, wait for learning, briefing recalls it", "Geniffy depth (30%)"],
      [4, "Cross-session recall after simulated restart", "Memory moment & demo (15%)"],
      [5, "Mastery lifecycle (2x correct -> correct() -> hidden from openers)", "Geniffy depth (30%)"],
      [6, "Batch syllabus upload via addFile() & search retrieval", "Problem & impact (20%)"],
      [7, "Exact structured batch event counts (unique evtId + ISO timestamp)", "Problem & impact (20%)"],
      [8, "Forget me erases student space & removes pseudonymous batch events", "Geniffy depth (30%)"],
    ];
    for (const [id, name, rubric] of pendingItems) {
      results.push({ id, name, rubric, status: "SKIP", detail: blockedReason });
    }
    printReport(results);
    return;
  }

  const ts = Date.now();
  const studentA = `verify_a_${ts}`;
  const studentB = `verify_b_${ts}`;
  const codeA = `STU-VA-${ts}`;
  const codeB = `STU-VB-${ts}`;
  const batchCode = `verify_batch_${ts}`;

  try {
    // 2. Two test students isolated
    await remember(studentA, {
      text: "DIAGNOSED MISCONCEPTION [adds_denominators]: Student A adds denominators when adding fractions.",
      title: "Verification note A",
      waitForLearn: true,
    });
    await remember(studentB, {
      text: "DIAGNOSED MISCONCEPTION [drops_middle_term_2ab]: Student B forgets 2ab when squaring binomials.",
      title: "Verification note B",
      waitForLearn: true,
    });

    const recallA = await recall(studentA, "Fractions and Algebra");
    const recallB = await recall(studentB, "Fractions and Algebra");
    const isolated =
      !recallA.briefing.includes("drops_middle_term_2ab") &&
      !recallA.briefing.includes("squaring binomials") &&
      !recallB.briefing.includes("adds_denominators") &&
      !recallB.briefing.includes("adds denominators");

    results.push({
      id: 2,
      name: "Space isolation between two test students",
      rubric: "Geniffy depth (30%)",
      status: isolated ? "PASS" : "FAIL",
      detail: isolated
        ? "Student A and B spaces are strictly isolated."
        : "Cross-space leakage detected in briefing.",
    });

    // 3. Save misconception, wait, and confirm briefing finds it
    const attempt1 = await record_student_attempt(studentA, {
      subject: "Maths",
      topic: "Fractions",
      questionId: "q_frac_add_1",
      questionPrompt: "What is 1/2 + 1/3?",
      answer: "2/5",
      reasoning: "I added the tops and the bottoms",
      correct: false,
      misconceptionId: "adds_denominators",
      misconceptionLabel: "Adds numerators and denominators directly when adding fractions",
      batchCode,
      studentCode: codeA,
      waitForLearn: true,
    });
    const recallAfterSave = await recall(studentA, "Fractions");
    const recalledMisconception =
      recallAfterSave.hasMemory &&
      (recallAfterSave.briefing.toLowerCase().includes("denominator") ||
        recallAfterSave.briefing.toLowerCase().includes("fraction") ||
        recallAfterSave.briefing.toLowerCase().includes("2/5"));

    results.push({
      id: 3,
      name: "Save misconception, wait for learning, briefing recalls it",
      rubric: "Geniffy depth (30%)",
      status: recalledMisconception ? "PASS" : "FAIL",
      detail: recalledMisconception
        ? `Saved evt=${attempt1.attempt.evtId} and recalled in briefing.`
        : `Briefing did not recall saved misconception: ${recallAfterSave.briefing}`,
    });

    // 4. Simulate server restart by clearing volatile cache and re-hydrating from Geniffy
    clearServerStreakCache();
    const rehydrated = await hydrate_student_state(studentA);
    const restartRecall = await recall(studentA, "Fractions");
    const survivedRestart =
      rehydrated.states.some((s) => s.misconceptionId === "adds_denominators") &&
      restartRecall.hasMemory;

    results.push({
      id: 4,
      name: "Cross-session recall after simulated restart",
      rubric: "Memory moment & demo (15%)",
      status: survivedRestart ? "PASS" : "FAIL",
      detail: survivedRestart
        ? "Rehydrated state from Geniffy after clearing server cache."
        : "Failed to restore student state from Geniffy.",
    });

    // 5. Drive lifecycle to mastered (2 consecutive correct answers -> memories.correct() -> hidden from openers)
    await record_student_attempt(studentA, {
      subject: "Maths",
      topic: "Fractions",
      questionId: "q_frac_add_2",
      questionPrompt: "Solve: 1/4 + 2/3",
      answer: "11/12",
      reasoning: "Found LCM 12: 3/12 + 8/12 = 11/12",
      correct: true,
      misconceptionId: "adds_denominators",
      misconceptionLabel: "Adds numerators and denominators directly when adding fractions",
      batchCode,
      studentCode: codeA,
      waitForLearn: true,
    });

    const masteryRes = await record_student_attempt(studentA, {
      subject: "Maths",
      topic: "Fractions",
      questionId: "q_frac_add_3",
      questionPrompt: "Evaluate: 2/5 + 1/2",
      answer: "9/10",
      reasoning: "Used denominator 10: 4/10 + 5/10",
      correct: true,
      misconceptionId: "adds_denominators",
      misconceptionLabel: "Adds numerators and denominators directly when adding fractions",
      batchCode,
      studentCode: codeA,
      waitForLearn: true,
    });

    const memListAfterMastery = await list_memories(studentA);
    const hasMasteredMemory = memListAfterMastery.memories.some(
      (m) =>
        m.status !== "wrong" &&
        m.status !== "struck" &&
        /mastered/i.test(m.text),
    );
    const correctedId = masteryRes.attempt.memoryId ?? null;
    let oldMemoryRetired = false;
    let oldStatusObserved = "unknown";
    if (correctedId) {
      const oldDetail = await get_memory_detail(studentA, correctedId);
      oldStatusObserved = oldDetail.memory.status;
      oldMemoryRetired =
        oldDetail.memory.status === "wrong" ||
        oldDetail.memory.status === "struck";
    }

    const nextOpener = await selectPracticeQuestion({
      userId: studentA,
      batchCode,
      topic: "Fractions",
      lang: "en",
    });
    const lifecycleOk =
      masteryRes.state.status === "mastered" &&
      masteryRes.state.streak >= MASTERY_STREAK_THRESHOLD &&
      masteryRes.masteredNow &&
      masteryRes.previousMemoryCorrected &&
      Boolean(correctedId) &&
      oldMemoryRetired &&
      hasMasteredMemory &&
      nextOpener.targetedMisconception?.misconceptionId !== "adds_denominators";

    results.push({
      id: 5,
      name: "Mastery lifecycle (2x correct -> correct() -> old struck + Mastered memory)",
      rubric: "Geniffy depth (30%)",
      status: lifecycleOk ? "PASS" : "FAIL",
      detail: lifecycleOk
        ? `Transitioned open -> improving -> mastered; corrected memory #${correctedId} (status=${oldStatusObserved}) and added mastered memory record.`
        : `correct() check failed (previousMemoryCorrected=${masteryRes.previousMemoryCorrected}, correctedId=${correctedId}, oldStatus=${oldStatusObserved}, hasMastered=${hasMasteredMemory}).`,
    });

    // 6. Add syllabus file to batch space & confirm retrieval
    await add_syllabus(
      batchCode,
      "Madhyamik Batch Syllabus: Always convert fractions to LCM denominators before addition.",
      "verify_syllabus.txt",
      "Verify Batch Syllabus",
    );
    const syllabusSearch = await search_batch(batchCode, "LCM denominators fractions", 5);
    const syllabusOk =
      syllabusSearch.briefing.toLowerCase().includes("lcm") ||
      syllabusSearch.memories.some((m) => m.text.toLowerCase().includes("lcm"));

    results.push({
      id: 6,
      name: "Batch syllabus upload via addFile() & search retrieval",
      rubric: "Problem & impact (20%)",
      status: syllabusOk ? "PASS" : "FAIL",
      detail: syllabusOk
        ? "Uploaded syllabus file and retrieved via batch search."
        : "Syllabus search did not return uploaded content.",
    });

    // 7. Exact batch event counts (save 2 more events for studentB -> verify total exact count, unique evtId, ISO timestamp)
    await record_batch_event(batchCode, {
      misconceptionId: "adds_denominators",
      topic: "Fractions",
      status: "open",
      studentCode: codeB,
    });
    await record_batch_event(batchCode, {
      misconceptionId: "adds_denominators",
      topic: "Fractions",
      status: "open",
      studentCode: codeB,
    });

    const batchEventsBeforeForget = await list_batch_events(batchCode);
    const studentAEvents = batchEventsBeforeForget.filter(
      (e) => e.studentCode === codeA,
    );
    const studentBEvents = batchEventsBeforeForget.filter(
      (e) => e.studentCode === codeB,
    );
    const uniqueEvtIds = new Set(batchEventsBeforeForget.map((e) => e.evtId));
    const allValidIso = batchEventsBeforeForget.every(
      (e) => !Number.isNaN(Date.parse(e.timestamp)),
    );

    const exactCountOk =
      studentAEvents.length === 3 &&
      studentBEvents.length === 2 &&
      batchEventsBeforeForget.length === 5 &&
      uniqueEvtIds.size === 5 &&
      allValidIso;

    results.push({
      id: 7,
      name: "Exact structured batch event counts (unique evtId + ISO timestamp)",
      rubric: "Problem & impact (20%)",
      status: exactCountOk ? "PASS" : "FAIL",
      detail: `Counted ${batchEventsBeforeForget.length}/5 events (${uniqueEvtIds.size} unique IDs, valid ISO=${allValidIso}).`,
    });

    // 8. Forget me erases studentA space AND removes studentA's pseudonymous events from batch space
    await forget(studentA, { batchCode, studentCode: codeA });
    const recallAfterForget = await recall(studentA, "Fractions");
    const batchEventsAfterForget = await list_batch_events(batchCode);

    const forgetOk =
      !recallAfterForget.hasMemory &&
      batchEventsAfterForget.length === 2 &&
      batchEventsAfterForget.every((e) => e.studentCode === codeB);

    results.push({
      id: 8,
      name: "Forget me erases student space & drops pseudonymous batch counts",
      rubric: "Geniffy depth (30%)",
      status: forgetOk ? "PASS" : "FAIL",
      detail: forgetOk
        ? `Student A forgotten; batch events dropped 5 -> ${batchEventsAfterForget.length} (only Student B left).`
        : `Remaining events=${batchEventsAfterForget.length}, hasMemory=${recallAfterForget.hasMemory}`,
    });
  } finally {
    // Cleanup all ephemeral verification spaces
    await forget(studentA).catch(() => undefined);
    await forget(studentB).catch(() => undefined);
    await forget_batch_space(batchCode).catch(() => undefined);
  }

  printReport(results);
}

function printReport(results: CheckResult[]) {
  console.log("\n=== SMRITIX · GENIFFY VERIFICATION REPORT ===");
  for (const r of results) {
    console.log(`[${r.status}] #${r.id} ${r.name} (${r.rubric})`);
    console.log(`       ${r.detail}`);
  }

  console.log("\n=== JUDGING RUBRIC MAPPING ===");
  console.log("- Geniffy depth (30%): Isolated user_<id> + batch_<code>, recall before act, add/addFile/correct/context/search/forget");
  console.log("- Technical execution (20%): Single gateway src/memory/memory.ts, Interactions API + fallback, cookie auth, zero key leaks");
  console.log("- Problem & impact (20%): Madhyamik/HS/JEE/NEET/Placement bilingual misconceptions + teacher 60-student batch clusters");
  console.log("- Memory moment & demo (15%): Cross-session opener targeting + mastery retirement + /demo seed/reset");
  console.log("- UX & creativity (15%): Light/dark mode, English + Noto Sans Bengali, mastery rings, mobile-first layout");

  console.log("\n=== SUBMISSION CHECKLIST ===");
  console.log("- [x] Source code & single Geniffy gateway (src/memory/memory.ts)");
  console.log("- [x] Studio1 README with file links & SNIGDHA SARKAR team lead");
  console.log("- [x] Architecture diagram (docs/architecture.png)");
  console.log("- [ ] Set GENIFFY_API_KEY in Secrets/env & run `npm run verify:geniffy` (if skipped above)");
  console.log("- [ ] Deploy to Render/Railway for live URL");
  console.log("- [ ] Record 3-minute demo video & prepare slides PDF");
  console.log("- [ ] Submit developer feedback form: https://forms.gle/mLqomeCAViCzQPEN7");
  console.log("- [ ] Need help? Studio1 Discord team");

  const hasFail = results.some((r) => r.status === "FAIL");
  if (hasFail) {
    process.exit(1);
  }
}

runVerification().catch((err) => {
  console.error("Verification crashed:", err);
  process.exit(1);
});
