import "dotenv/config";
import { SEED_QUESTIONS, SYLLABUS_SEED_TEXT } from "../data/questionBank.ts";
import {
  add_syllabus,
  record_student_attempt,
} from "../src/memory/memory.ts";
import { DEFAULT_BATCH_CODE } from "../src/server/roster.ts";

async function runSeed() {
  if (!process.env.GENIFFY_API_KEY?.trim()) {
    console.error("GENIFFY_API_KEY is required to seed Geniffy spaces.");
    process.exit(1);
  }

  console.log(`Uploading syllabus to batch_${DEFAULT_BATCH_CODE}...`);
  const src = await add_syllabus(
    DEFAULT_BATCH_CODE,
    SYLLABUS_SEED_TEXT,
    "madhyamik_2027_batch_a_syllabus.txt",
    "Madhyamik 2027 Batch A Syllabus",
  );
  console.log(`Syllabus learned (source=${src.id}, status=${src.status}).`);

  // Keep student_aarav (STU-01) clean as the live demo hero so 1/2 + 1/3 = 2/5 runs live.
  const sampleAttempts = [
    { userId: "student_diya", studentCode: "STU-02", qId: "q_frac_add_1", answer: "2/5", reasoning: "Added 1+1 for numerator and 2+3 for denominator", correct: false },
    { userId: "student_kabya", studentCode: "STU-03", qId: "q_alg_identity_1", answer: "x² + 9", reasoning: "Squared x and 3 separately", correct: false },
    { userId: "student_riya", studentCode: "STU-04", qId: "q_frac_add_2", answer: "3/7", reasoning: "Added 1+2 and 4+3 directly", correct: false },
    { userId: "student_riya", studentCode: "STU-04", qId: "q_frac_add_3", answer: "9/10", reasoning: "Converted to common denominator 10: 4/10 + 5/10", correct: true },
    { userId: "student_sourav", studentCode: "STU-05", qId: "q_phys_motion_1", answer: "25 km/h", reasoning: "Took arithmetic mean of 20 and 30", correct: false },
    { userId: "student_anisha", studentCode: "STU-06", qId: "q_chem_ph_1", answer: "Solution Y (pH 5)", reasoning: "Assumed higher pH means stronger acid", correct: false },
    { userId: "student_ritam", studentCode: "STU-07", qId: "q_frac_add_1", answer: "2/5", reasoning: "Added numerators and denominators directly", correct: false },
    { userId: "student_ritam", studentCode: "STU-07", qId: "q_frac_add_2", answer: "11/12", reasoning: "Used LCM 12: 3/12 + 8/12", correct: true },
    { userId: "student_ritam", studentCode: "STU-07", qId: "q_frac_add_3", answer: "9/10", reasoning: "Used common denominator 10: 4/10 + 5/10", correct: true },
    { userId: "student_tania", studentCode: "STU-08", qId: "q_alg_identity_2", answer: "a² + 25", reasoning: "Squared each term inside brackets without middle term", correct: false },
    { userId: "student_neel", studentCode: "STU-09", qId: "q_phys_acc_1", answer: "Zero", reasoning: "Assumed zero velocity means zero acceleration", correct: false },
    { userId: "student_neel", studentCode: "STU-09", qId: "q_phys_acc_2", answer: "10 m/s² downward", reasoning: "Gravity pulls downward continuously", correct: true },
    { userId: "student_megha", studentCode: "STU-10", qId: "q_alg_sign_1", answer: "x = 2", reasoning: "Moved -5 across equals as -5 instead of +5, getting 2x = 9 - 5", correct: false },
  ];

  for (const item of sampleAttempts) {
    const q = SEED_QUESTIONS.find((sq) => sq.id === item.qId)!;
    await record_student_attempt(item.userId, {
      subject: q.subject,
      topic: q.topic,
      questionId: q.id,
      questionPrompt: q.promptEn,
      answer: item.answer,
      reasoning: item.reasoning,
      correct: item.correct,
      misconceptionId: q.targetMisconceptionId,
      misconceptionLabel: q.misconceptionLabelEn,
      batchCode: DEFAULT_BATCH_CODE,
      studentCode: item.studentCode,
      waitForLearn: true,
    });
    console.log(`Seeded attempt for ${item.userId} (${item.studentCode}) [${q.id}].`);
  }

  console.log("Demo seed completed (9 peer students seeded; Aarav STU-01 kept clean for live demo).");
}

runSeed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
