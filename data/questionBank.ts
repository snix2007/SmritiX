export type LanguageCode = "en" | "bn";

export interface QuestionOption {
  id: string;
  textEn: string;
  textBn: string;
  likelyMisconceptionId?: string;
}

export interface SeedQuestion {
  id: string;
  question_id: string;
  subject: string;
  subjectBn: string;
  topic: string;
  topicBn: string;
  examTag: string;
  targetMisconceptionId: string;
  targets_misconception_id: string;
  misconceptionLabelEn: string;
  misconceptionLabelBn: string;
  promptEn: string;
  promptBn: string;
  options: QuestionOption[];
  correctOptionId: string;
  correctAnswerText: string;
  explanationEn: string;
  explanationBn: string;
  isSyllabusFresh?: boolean;
}

export const TOPICS_CATALOG = [
  {
    id: "Fractions",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topicEn: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik · Foundation",
    accentKey: "maths" as const,
  },
  {
    id: "Algebra",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topicEn: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    accentKey: "maths" as const,
  },
  {
    id: "Motion",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topicEn: "Motion",
    topicBn: "গতি",
    examTag: "WBJEE · JEE · NEET",
    accentKey: "physics" as const,
  },
  {
    id: "Acids & Reactions",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topicEn: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    accentKey: "chemistry" as const,
  },
] as const;

const LEGACY_MISCONCEPTION_ALIASES: Record<string, string> = {
  adds_denominators: "frac_add_denominators",
  larger_denominator_larger_fraction: "frac_larger_denominator",
  drops_middle_term_2ab: "alg_drop_2ab",
  transpose_without_sign_flip: "alg_transpose_sign",
  arithmetic_mean_average_speed: "phys_avg_speed_mean",
  higher_ph_means_stronger_acid: "chem_higher_ph_acid",
};

export function normalizeMisconceptionId(raw: string): string {
  const cleaned = raw.trim();
  return LEGACY_MISCONCEPTION_ALIASES[cleaned] || cleaned;
}

interface RawQuestionDef {
  id: string;
  subject: string;
  subjectBn: string;
  topic: string;
  topicBn: string;
  examTag: string;
  targetMisconceptionId: string;
  misconceptionLabelEn: string;
  misconceptionLabelBn: string;
  promptEn: string;
  promptBn: string;
  options: QuestionOption[];
  correctOptionId: string;
  correctAnswerText: string;
  explanationEn: string;
  explanationBn: string;
  isSyllabusFresh?: boolean;
}

function makeQuestion(q: RawQuestionDef): SeedQuestion {
  return {
    ...q,
    question_id: q.id,
    targets_misconception_id: q.targetMisconceptionId,
  };
}

const FRACTIONS_QUESTIONS: SeedQuestion[] = [
  // Misconception 1: frac_add_denominators (3 distinct variants)
  makeQuestion({
    id: "q_frac_add_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_add_denominators",
    misconceptionLabelEn:
      "Adds numerators and denominators directly when adding fractions",
    misconceptionLabelBn:
      "ভগ্নাংশ যোগ করার সময় লব ও হর আলাদাভাবে যোগ করে",
    promptEn: "What is 1/2 + 1/3?",
    promptBn: "১/২ + ১/৩ সমান কত?",
    options: [
      { id: "a", textEn: "5/6", textBn: "৫/৬" },
      {
        id: "b",
        textEn: "2/5",
        textBn: "২/৫",
        likelyMisconceptionId: "frac_add_denominators",
      },
      { id: "c", textEn: "1/6", textBn: "১/৬" },
      { id: "d", textEn: "3/5", textBn: "৩/৫" },
    ],
    correctOptionId: "a",
    correctAnswerText: "5/6",
    explanationEn:
      "Convert to common denominator 6 first: 1/2 = 3/6 and 1/3 = 2/6, so 3/6 + 2/6 = 5/6.",
    explanationBn:
      "আগে সাধারণ হর ৬ বের করো: ১/২ = ৩/৬ এবং ১/৩ = ২/৬, তাই যোগফল ৫/৬।",
  }),
  makeQuestion({
    id: "q_frac_add_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_add_denominators",
    misconceptionLabelEn:
      "Adds numerators and denominators directly when adding fractions",
    misconceptionLabelBn:
      "ভগ্নাংশ যোগ করার সময় লব ও হর আলাদাভাবে যোগ করে",
    promptEn: "Solve: 1/4 + 2/3",
    promptBn: "সমাধান করো: ১/৪ + ২/৩",
    options: [
      { id: "a", textEn: "11/12", textBn: "১১/১২" },
      {
        id: "b",
        textEn: "3/7",
        textBn: "৩/৭",
        likelyMisconceptionId: "frac_add_denominators",
      },
      { id: "c", textEn: "3/12", textBn: "৩/১২" },
      { id: "d", textEn: "8/12", textBn: "৮/১২" },
    ],
    correctOptionId: "a",
    correctAnswerText: "11/12",
    explanationEn:
      "Using LCM(4, 3) = 12: 1/4 = 3/12 and 2/3 = 8/12, giving 11/12.",
    explanationBn:
      "৪ ও ৩-এর লসাগু ১২: ১/৪ = ৩/১২ এবং ২/৩ = ৮/১২, তাই ১১/১২।",
  }),
  makeQuestion({
    id: "q_frac_add_3",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_add_denominators",
    misconceptionLabelEn:
      "Adds numerators and denominators directly when adding fractions",
    misconceptionLabelBn:
      "ভগ্নাংশ যোগ করার সময় লব ও হর আলাদাভাবে যোগ করে",
    promptEn: "A ribbon has two pieces measuring 2/5 m and 1/2 m. Find the total length.",
    promptBn: "একটি ফিতের দুটি অংশের দৈর্ঘ্য ২/৫ মি ও ১/২ মি। মোট দৈর্ঘ্য কত?",
    options: [
      { id: "a", textEn: "9/10 m", textBn: "৯/১০ মি" },
      {
        id: "b",
        textEn: "3/7 m",
        textBn: "৩/৭ মি",
        likelyMisconceptionId: "frac_add_denominators",
      },
      { id: "c", textEn: "3/10 m", textBn: "৩/১০ মি" },
      { id: "d", textEn: "7/10 m", textBn: "৭/১০ মি" },
    ],
    correctOptionId: "a",
    correctAnswerText: "9/10 m",
    explanationEn:
      "Convert to tenths: 2/5 = 4/10 and 1/2 = 5/10, so 4/10 + 5/10 = 9/10 m.",
    explanationBn:
      "সাধারণ হর ১০ করলে ২/৫ = ৪/১০ এবং ১/২ = ৫/১০, অতএব মোট ৯/১০ মি।",
  }),

  // Misconception 2: frac_larger_denominator (3 distinct variants)
  makeQuestion({
    id: "q_frac_compare_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_larger_denominator",
    misconceptionLabelEn:
      "Assumes a larger denominator always means a larger fraction",
    misconceptionLabelBn:
      "মনে করে হর বড় হলেই ভগ্নাংশটি বড় হয়",
    promptEn: "Which fraction is greater: 1/4 or 1/7?",
    promptBn: "কোন ভগ্নাংশটি বড়: ১/৪ নাকি ১/৭?",
    options: [
      { id: "a", textEn: "1/4", textBn: "১/৪" },
      {
        id: "b",
        textEn: "1/7",
        textBn: "১/৭",
        likelyMisconceptionId: "frac_larger_denominator",
      },
      { id: "c", textEn: "Both are equal", textBn: "দুটিই সমান" },
      { id: "d", textEn: "Cannot be compared", textBn: "তুলনা করা যায় না" },
    ],
    correctOptionId: "a",
    correctAnswerText: "1/4",
    explanationEn:
      "With equal numerators, dividing into fewer parts (4) gives larger pieces than 7 parts.",
    explanationBn:
      "লব সমান হলে কম ভাগে ভাগ করলে (৪ ভাগ) প্রতিটি ভাগ বেশি বড় হয়।",
  }),
  makeQuestion({
    id: "q_frac_compare_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_larger_denominator",
    misconceptionLabelEn:
      "Assumes a larger denominator always means a larger fraction",
    misconceptionLabelBn:
      "মনে করে হর বড় হলেই ভগ্নাংশটি বড় হয়",
    promptEn: "Arrange 3/5, 3/8, and 3/11 from smallest to largest.",
    promptBn: "৩/৫, ৩/৮ এবং ৩/১১ কে ছোট থেকে বড় ক্রমে সাজাও।",
    options: [
      { id: "a", textEn: "3/11 < 3/8 < 3/5", textBn: "৩/১১ < ৩/৮ < ৩/৫" },
      {
        id: "b",
        textEn: "3/5 < 3/8 < 3/11",
        textBn: "৩/৫ < ৩/৮ < ৩/১১",
        likelyMisconceptionId: "frac_larger_denominator",
      },
      { id: "c", textEn: "3/8 < 3/11 < 3/5", textBn: "৩/৮ < ৩/১১ < ৩/৫" },
      { id: "d", textEn: "3/11 < 3/5 < 3/8", textBn: "৩/১১ < ৩/৫ < ৩/৮" },
    ],
    correctOptionId: "a",
    correctAnswerText: "3/11 < 3/8 < 3/5",
    explanationEn:
      "Since all numerators are 3, the largest denominator (11) produces the smallest value.",
    explanationBn:
      "সবগুলোর লব ৩, তাই হর যত বড় হবে (১১), ভগ্নাংশটি তত ছোট হবে।",
  }),
  makeQuestion({
    id: "q_frac_compare_3",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_larger_denominator",
    misconceptionLabelEn:
      "Assumes a larger denominator always means a larger fraction",
    misconceptionLabelBn:
      "মনে করে হর বড় হলেই ভগ্নাংশটি বড় হয়",
    promptEn: "Two friends share identical cakes. Rina eats 2/6 and Mita eats 2/9. Who ate more?",
    promptBn: "সমান দুটি কেকের মধ্যে রীনা খায় ২/৬ অংশ এবং মিতা খায় ২/৯ অংশ। কে বেশি খেল?",
    options: [
      { id: "a", textEn: "Rina (2/6)", textBn: "রীনা (২/৬)" },
      {
        id: "b",
        textEn: "Mita (2/9)",
        textBn: "মিতা (২/৯)",
        likelyMisconceptionId: "frac_larger_denominator",
      },
      { id: "c", textEn: "Both ate the same amount", textBn: "দুজন সমান খেয়েছে" },
      { id: "d", textEn: "Not enough data", textBn: "তথ্য পর্যাপ্ত নয়" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Rina (2/6)",
    explanationEn:
      "2/6 = 1/3 is larger than 2/9 because 6 slices per cake are bigger than 9 slices.",
    explanationBn:
      "৬ ভাগের ২ ভাগ (২/৬), ৯ ভাগের ২ ভাগের (২/৯) চেয়ে বড়।",
  }),

  // Misconception 3: frac_subtract_order (3 distinct variants)
  makeQuestion({
    id: "q_frac_sub_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_subtract_order",
    misconceptionLabelEn:
      "Subtracts numerators and denominators directly instead of converting to a common denominator",
    misconceptionLabelBn:
      "ভগ্নাংশ বিয়োগের সময় লসাগু না করে লব ও হর সরাসরি বিয়োগ করে",
    promptEn: "Calculate: 5/6 - 1/3",
    promptBn: "মান বের করো: ৫/৬ - ১/৩",
    options: [
      { id: "a", textEn: "1/2", textBn: "১/২" },
      {
        id: "b",
        textEn: "4/3",
        textBn: "৪/৩",
        likelyMisconceptionId: "frac_subtract_order",
      },
      { id: "c", textEn: "2/3", textBn: "২/৩" },
      { id: "d", textEn: "4/6", textBn: "৪/৬" },
    ],
    correctOptionId: "a",
    correctAnswerText: "1/2",
    explanationEn:
      "Rewrite 1/3 as 2/6, then 5/6 - 2/6 = 3/6 = 1/2.",
    explanationBn:
      "১/৩ = ২/৬, তাই ৫/৬ - ২/৬ = ৩/৬ = ১/২।",
  }),
  makeQuestion({
    id: "q_frac_sub_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_subtract_order",
    misconceptionLabelEn:
      "Subtracts numerators and denominators directly instead of converting to a common denominator",
    misconceptionLabelBn:
      "ভগ্নাংশ বিয়োগের সময় লসাগু না করে লব ও হর সরাসরি বিয়োগ করে",
    promptEn: "Find the value of 7/8 - 1/4.",
    promptBn: "৭/৮ - ১/৪ এর মান কত?",
    options: [
      { id: "a", textEn: "5/8", textBn: "৫/৮" },
      {
        id: "b",
        textEn: "6/4",
        textBn: "৬/৪",
        likelyMisconceptionId: "frac_subtract_order",
      },
      { id: "c", textEn: "3/8", textBn: "৩/৮" },
      { id: "d", textEn: "6/8", textBn: "৬/৮" },
    ],
    correctOptionId: "a",
    correctAnswerText: "5/8",
    explanationEn:
      "Convert 1/4 to 2/8: 7/8 - 2/8 = 5/8.",
    explanationBn:
      "১/৪ = ২/৮ করে নিলে ৭/৮ - ২/৮ = ৫/৮।",
  }),
  makeQuestion({
    id: "q_frac_sub_3",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_subtract_order",
    misconceptionLabelEn:
      "Subtracts numerators and denominators directly instead of converting to a common denominator",
    misconceptionLabelBn:
      "ভগ্নাংশ বিয়োগের সময় লসাগু না করে লব ও হর সরাসরি বিয়োগ করে",
    promptEn: "A bottle has 3/4 L of water and 1/6 L is poured out. How much remains?",
    promptBn: "একটি বোতলে ৩/৪ লিটার জল ছিল, ১/৬ লিটার ঢেলে ফেলা হলো। কতটুকু বাকি আছে?",
    options: [
      { id: "a", textEn: "7/12 L", textBn: "৭/১২ লি" },
      {
        id: "b",
        textEn: "2/2 L",
        textBn: "২/২ লি",
        likelyMisconceptionId: "frac_subtract_order",
      },
      { id: "c", textEn: "5/12 L", textBn: "৫/১২ লি" },
      { id: "d", textEn: "2/12 L", textBn: "২/১২ লি" },
    ],
    correctOptionId: "a",
    correctAnswerText: "7/12 L",
    explanationEn:
      "LCM(4, 6) = 12. So 9/12 - 2/12 = 7/12 L.",
    explanationBn:
      "৪ ও ৬-এর লসাগু ১২। তাই ৯/১২ - ২/১২ = ৭/১২ লিটার।",
  }),

  // Syllabus-fresh general Fractions questions (2 extra -> 11 total)
  makeQuestion({
    id: "q_frac_fresh_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_multiply_inverse",
    misconceptionLabelEn:
      "Forgets to take the reciprocal of the second fraction when dividing fractions",
    misconceptionLabelBn:
      "ভগ্নাংশ ভাগের সময় দ্বিতীয় ভগ্নাংশটিকে উল্টে গুণ করতে ভুলে যায়",
    promptEn: "Divide: (3/5) ÷ (9/10)",
    promptBn: "ভাগ করো: (৩/৫) ÷ (৯/১০)",
    options: [
      { id: "a", textEn: "2/3", textBn: "২/৩" },
      {
        id: "b",
        textEn: "27/50",
        textBn: "২৭/৫০",
        likelyMisconceptionId: "frac_multiply_inverse",
      },
      { id: "c", textEn: "3/2", textBn: "৩/২" },
      { id: "d", textEn: "1/3", textBn: "১/৩" },
    ],
    correctOptionId: "a",
    correctAnswerText: "2/3",
    explanationEn:
      "Multiply by the reciprocal: (3/5) × (10/9) = 30/45 = 2/3.",
    explanationBn:
      "দ্বিতীয় ভগ্নাংশের অনোন্যক দিয়ে গুণ করো: (৩/৫) × (১০/৯) = ৩০/৪৫ = ২/৩।",
    isSyllabusFresh: true,
  }),
  makeQuestion({
    id: "q_frac_fresh_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Fractions",
    topicBn: "ভগ্নাংশ",
    examTag: "Madhyamik",
    targetMisconceptionId: "frac_mixed_convert",
    misconceptionLabelEn:
      "Adds whole part directly to numerator instead of multiplying by denominator in mixed fractions",
    misconceptionLabelBn:
      "মিশ্র ভগ্নাংশকে অপ্রকৃত ভগ্নাংশে নেওয়ার সময় পূর্ণসংখ্যাকে হর দিয়ে গুণ না করে সরাসরি যোগ করে",
    promptEn: "Convert the mixed fraction 2 3/4 into an improper fraction.",
    promptBn: "মিশ্র ভগ্নাংশ ২ পূর্ণ ৩/৪-কে অপ্রকৃত ভগ্নাংশে প্রকাশ করো।",
    options: [
      { id: "a", textEn: "11/4", textBn: "১১/৪" },
      {
        id: "b",
        textEn: "5/4",
        textBn: "৫/৪",
        likelyMisconceptionId: "frac_mixed_convert",
      },
      { id: "c", textEn: "9/4", textBn: "৯/৪" },
      { id: "d", textEn: "6/4", textBn: "৬/৪" },
    ],
    correctOptionId: "a",
    correctAnswerText: "11/4",
    explanationEn:
      "2 3/4 = (2 × 4 + 3)/4 = 11/4.",
    explanationBn:
      "২ পূর্ণ ৩/৪ = (২ × ৪ + ৩)/৪ = ১১/৪।",
    isSyllabusFresh: true,
  }),
];

const ALGEBRA_QUESTIONS: SeedQuestion[] = [
  // Misconception 1: alg_drop_2ab (3 distinct variants)
  makeQuestion({
    id: "q_alg_identity_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_drop_2ab",
    misconceptionLabelEn:
      "Distributes square over sum as (a + b)² = a² + b², dropping 2ab",
    misconceptionLabelBn:
      "(a + b)² = a² + b² লিখে মাঝের 2ab পদ বাদ দেয়",
    promptEn: "Expand (x + 3)².",
    promptBn: "(x + 3)² এর বিস্তৃতি কোনটি?",
    options: [
      { id: "a", textEn: "x² + 6x + 9", textBn: "x² + 6x + 9" },
      {
        id: "b",
        textEn: "x² + 9",
        textBn: "x² + 9",
        likelyMisconceptionId: "alg_drop_2ab",
      },
      { id: "c", textEn: "x² + 3x + 9", textBn: "x² + 3x + 9" },
      { id: "d", textEn: "2x + 6", textBn: "2x + 6" },
    ],
    correctOptionId: "a",
    correctAnswerText: "x² + 6x + 9",
    explanationEn:
      "(a + b)² = a² + 2ab + b². With 2·x·3 = 6x, we get x² + 6x + 9.",
    explanationBn:
      "(a + b)² = a² + 2ab + b²। এখানে 2·x·3 = 6x, তাই উত্তর x² + 6x + 9।",
  }),
  makeQuestion({
    id: "q_alg_identity_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_drop_2ab",
    misconceptionLabelEn:
      "Distributes square over sum as (a + b)² = a² + b², dropping 2ab",
    misconceptionLabelBn:
      "(a + b)² = a² + b² লিখে মাঝের 2ab পদ বাদ দেয়",
    promptEn: "Simplify (2y + 5)².",
    promptBn: "(2y + 5)² সরল করলে কী হবে?",
    options: [
      { id: "a", textEn: "4y² + 20y + 25", textBn: "4y² + 20y + 25" },
      {
        id: "b",
        textEn: "4y² + 25",
        textBn: "4y² + 25",
        likelyMisconceptionId: "alg_drop_2ab",
      },
      { id: "c", textEn: "4y² + 10y + 25", textBn: "4y² + 10y + 25" },
      { id: "d", textEn: "2y² + 20y + 25", textBn: "2y² + 20y + 25" },
    ],
    correctOptionId: "a",
    correctAnswerText: "4y² + 20y + 25",
    explanationEn:
      "(2y)² + 2(2y)(5) + 5² = 4y² + 20y + 25.",
    explanationBn:
      "(2y)² + 2(2y)(5) + 5² = 4y² + 20y + 25।",
  }),
  makeQuestion({
    id: "q_alg_identity_3",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_drop_2ab",
    misconceptionLabelEn:
      "Distributes square over sum as (a + b)² = a² + b², dropping 2ab",
    misconceptionLabelBn:
      "(a + b)² = a² + b² লিখে মাঝের 2ab পদ বাদ দেয়",
    promptEn: "What is the value of (a - 4)²?",
    promptBn: "(a - 4)² এর মান কত?",
    options: [
      { id: "a", textEn: "a² - 8a + 16", textBn: "a² - 8a + 16" },
      {
        id: "b",
        textEn: "a² - 16",
        textBn: "a² - 16",
        likelyMisconceptionId: "alg_drop_2ab",
      },
      { id: "c", textEn: "a² + 16", textBn: "a² + 16" },
      { id: "d", textEn: "a² - 4a + 16", textBn: "a² - 4a + 16" },
    ],
    correctOptionId: "a",
    correctAnswerText: "a² - 8a + 16",
    explanationEn:
      "(a - b)² = a² - 2ab + b² = a² - 8a + 16.",
    explanationBn:
      "(a - b)² = a² - 2ab + b² = a² - 8a + 16।",
  }),

  // Misconception 2: alg_transpose_sign (3 distinct variants)
  makeQuestion({
    id: "q_alg_sign_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik",
    targetMisconceptionId: "alg_transpose_sign",
    misconceptionLabelEn:
      "Moves a term across the equals sign without flipping its sign",
    misconceptionLabelBn:
      "সমান চিহ্নের অন্য পাশে পদ সরালে চিহ্ন পরিবর্তন করে না",
    promptEn: "If 2x - 5 = 9, what is x?",
    promptBn: "যদি 2x - 5 = 9 হয়, তবে x এর মান কত?",
    options: [
      { id: "a", textEn: "x = 7", textBn: "x = 7" },
      {
        id: "b",
        textEn: "x = 2",
        textBn: "x = 2",
        likelyMisconceptionId: "alg_transpose_sign",
      },
      { id: "c", textEn: "x = 4", textBn: "x = 4" },
      { id: "d", textEn: "x = 14", textBn: "x = 14" },
    ],
    correctOptionId: "a",
    correctAnswerText: "x = 7",
    explanationEn:
      "Add 5 to both sides: 2x = 9 + 5 = 14, so x = 7.",
    explanationBn:
      "দুপাশে ৫ যোগ করলে 2x = 9 + 5 = 14 হয়, অতএব x = 7।",
  }),
  makeQuestion({
    id: "q_alg_sign_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik",
    targetMisconceptionId: "alg_transpose_sign",
    misconceptionLabelEn:
      "Moves a term across the equals sign without flipping its sign",
    misconceptionLabelBn:
      "সমান চিহ্নের অন্য পাশে পদ সরালে চিহ্ন পরিবর্তন করে না",
    promptEn: "Solve for p: 3p + 8 = 23.",
    promptBn: "সমাধান করো: 3p + 8 = 23",
    options: [
      { id: "a", textEn: "p = 5", textBn: "p = 5" },
      {
        id: "b",
        textEn: "p = 31/3",
        textBn: "p = 31/3",
        likelyMisconceptionId: "alg_transpose_sign",
      },
      { id: "c", textEn: "p = 15", textBn: "p = 15" },
      { id: "d", textEn: "p = 4", textBn: "p = 4" },
    ],
    correctOptionId: "a",
    correctAnswerText: "p = 5",
    explanationEn:
      "Subtract 8 from both sides: 3p = 23 - 8 = 15, so p = 5.",
    explanationBn:
      "৮ ডান পাশে গেলে বিয়োগ হয়: 3p = 23 - 8 = 15, অতএব p = 5।",
  }),
  makeQuestion({
    id: "q_alg_sign_3",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik",
    targetMisconceptionId: "alg_transpose_sign",
    misconceptionLabelEn:
      "Moves a term across the equals sign without flipping its sign",
    misconceptionLabelBn:
      "সমান চিহ্নের অন্য পাশে পদ সরালে চিহ্ন পরিবর্তন করে না",
    promptEn: "Find m if 4m - 7 = m + 11.",
    promptBn: "যদি 4m - 7 = m + 11 হয়, তবে m কত?",
    options: [
      { id: "a", textEn: "m = 6", textBn: "m = 6" },
      {
        id: "b",
        textEn: "m = 4/3",
        textBn: "m = 4/3",
        likelyMisconceptionId: "alg_transpose_sign",
      },
      { id: "c", textEn: "m = 18", textBn: "m = 18" },
      { id: "d", textEn: "m = 3.6", textBn: "m = 3.6" },
    ],
    correctOptionId: "a",
    correctAnswerText: "m = 6",
    explanationEn:
      "4m - m = 11 + 7 gives 3m = 18, so m = 6.",
    explanationBn:
      "4m - m = 11 + 7 অর্থাৎ 3m = 18, তাই m = 6।",
  }),

  // Misconception 3: alg_negative_distribute (3 distinct variants)
  makeQuestion({
    id: "q_alg_dist_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_negative_distribute",
    misconceptionLabelEn:
      "Applies minus sign only to the first term inside brackets instead of all terms",
    misconceptionLabelBn:
      "বন্ধনীর বাইরে ঋণাত্মক চিহ্ন থাকলে কেবল প্রথম পদের চিহ্ন পরিবর্তন করে",
    promptEn: "Simplify: 5x - 2(x - 4)",
    promptBn: "সরল করো: 5x - 2(x - 4)",
    options: [
      { id: "a", textEn: "3x + 8", textBn: "3x + 8" },
      {
        id: "b",
        textEn: "3x - 8",
        textBn: "3x - 8",
        likelyMisconceptionId: "alg_negative_distribute",
      },
      { id: "c", textEn: "3x - 4", textBn: "3x - 4" },
      { id: "d", textEn: "7x + 8", textBn: "7x + 8" },
    ],
    correctOptionId: "a",
    correctAnswerText: "3x + 8",
    explanationEn:
      "-2 × (-4) = +8, so 5x - 2x + 8 = 3x + 8.",
    explanationBn:
      "-2 × (-4) = +8 হয়, তাই 5x - 2x + 8 = 3x + 8।",
  }),
  makeQuestion({
    id: "q_alg_dist_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_negative_distribute",
    misconceptionLabelEn:
      "Applies minus sign only to the first term inside brackets instead of all terms",
    misconceptionLabelBn:
      "বন্ধনীর বাইরে ঋণাত্মক চিহ্ন থাকলে কেবল প্রথম পদের চিহ্ন পরিবর্তন করে",
    promptEn: "Expand and simplify: 7 - (3 - 2a)",
    promptBn: "সরল করো: 7 - (3 - 2a)",
    options: [
      { id: "a", textEn: "4 + 2a", textBn: "4 + 2a" },
      {
        id: "b",
        textEn: "4 - 2a",
        textBn: "4 - 2a",
        likelyMisconceptionId: "alg_negative_distribute",
      },
      { id: "c", textEn: "10 - 2a", textBn: "10 - 2a" },
      { id: "d", textEn: "4 + a", textBn: "4 + a" },
    ],
    correctOptionId: "a",
    correctAnswerText: "4 + 2a",
    explanationEn:
      "Subtracting (3 - 2a) flips both signs: 7 - 3 + 2a = 4 + 2a.",
    explanationBn:
      "-(3 - 2a) = -3 + 2a, তাই 7 - 3 + 2a = 4 + 2a।",
  }),
  makeQuestion({
    id: "q_alg_dist_3",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_negative_distribute",
    misconceptionLabelEn:
      "Applies minus sign only to the first term inside brackets instead of all terms",
    misconceptionLabelBn:
      "বন্ধনীর বাইরে ঋণাত্মক চিহ্ন থাকলে কেবল প্রথম পদের চিহ্ন পরিবর্তন করে",
    promptEn: "What is 6k - 3(k + 5) equal to?",
    promptBn: "6k - 3(k + 5) সমান কত?",
    options: [
      { id: "a", textEn: "3k - 15", textBn: "3k - 15" },
      {
        id: "b",
        textEn: "3k + 15",
        textBn: "3k + 15",
        likelyMisconceptionId: "alg_negative_distribute",
      },
      { id: "c", textEn: "3k + 5", textBn: "3k + 5" },
      { id: "d", textEn: "9k - 15", textBn: "9k - 15" },
    ],
    correctOptionId: "a",
    correctAnswerText: "3k - 15",
    explanationEn:
      "-3 × (+5) = -15, so 6k - 3k - 15 = 3k - 15.",
    explanationBn:
      "-3 × (+5) = -15, তাই 6k - 3k - 15 = 3k - 15।",
  }),

  // Syllabus-fresh Algebra questions (2 extra -> 11 total)
  makeQuestion({
    id: "q_alg_fresh_1",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "Madhyamik · HS",
    targetMisconceptionId: "alg_diff_squares",
    misconceptionLabelEn:
      "Confuses difference of squares x² - y² with (x - y)²",
    misconceptionLabelBn:
      "x² - y² কে (x - y)(x + y) না লিখে (x - y)² ভাবে",
    promptEn: "Factorise x² - 49.",
    promptBn: "উৎপাদকে বিশ্লেষণ করো: x² - 49",
    options: [
      { id: "a", textEn: "(x - 7)(x + 7)", textBn: "(x - 7)(x + 7)" },
      {
        id: "b",
        textEn: "(x - 7)²",
        textBn: "(x - 7)²",
        likelyMisconceptionId: "alg_diff_squares",
      },
      { id: "c", textEn: "(x + 7)²", textBn: "(x + 7)²" },
      { id: "d", textEn: "(x - 49)(x + 1)", textBn: "(x - 49)(x + 1)" },
    ],
    correctOptionId: "a",
    correctAnswerText: "(x - 7)(x + 7)",
    explanationEn:
      "By the difference of squares identity, a² - b² = (a - b)(a + b).",
    explanationBn:
      "a² - b² = (a - b)(a + b) সূত্রানুসারে (x - 7)(x + 7)।",
    isSyllabusFresh: true,
  }),
  makeQuestion({
    id: "q_alg_fresh_2",
    subject: "Madhyamik Maths",
    subjectBn: "মাধ্যমিক গণিত",
    topic: "Algebra",
    topicBn: "বীজগণিত",
    examTag: "HS · WBJEE",
    targetMisconceptionId: "alg_quadratic_roots",
    misconceptionLabelEn:
      "Cancels variable x from both sides of x² = 5x, losing root x = 0",
    misconceptionLabelBn:
      "x² = 5x সমীকরণের দুপাশ থেকে x কেটে দিয়ে x = 0 মূলটি বাদ দেয়",
    promptEn: "What are all solutions of x² = 5x?",
    promptBn: "x² = 5x সমীকরণের সব বীজ কী কী?",
    options: [
      { id: "a", textEn: "x = 0 or x = 5", textBn: "x = 0 অথবা x = 5" },
      {
        id: "b",
        textEn: "Only x = 5",
        textBn: "শুধুমাত্র x = 5",
        likelyMisconceptionId: "alg_quadratic_roots",
      },
      { id: "c", textEn: "Only x = 0", textBn: "শুধুমাত্র x = 0" },
      { id: "d", textEn: "x = 5 or x = -5", textBn: "x = 5 অথবা x = -5" },
    ],
    correctOptionId: "a",
    correctAnswerText: "x = 0 or x = 5",
    explanationEn:
      "Rewrite as x(x - 5) = 0; dividing by x misses the valid root x = 0.",
    explanationBn:
      "x(x - 5) = 0 আকারে লিখলে দুটি মূল পাওয়া যায়: x = 0 ও x = 5।",
    isSyllabusFresh: true,
  }),
];

const MOTION_QUESTIONS: SeedQuestion[] = [
  // Misconception 1: phys_avg_speed_mean (3 distinct variants)
  makeQuestion({
    id: "q_phys_motion_1",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "WBJEE · JEE · NEET",
    targetMisconceptionId: "phys_avg_speed_mean",
    misconceptionLabelEn:
      "Averages two speeds directly instead of using total distance / total time",
    misconceptionLabelBn:
      "মোট দূরত্ব/মোট সময়ের বদলে দুটি বেগের সরল গড় করে",
    promptEn:
      "A cyclist travels from A to B at 20 km/h and returns from B to A at 30 km/h. What is the average speed for the round trip?",
    promptBn:
      "একজন সাইকেল আরোহী A থেকে B-তে ২০ কিমি/ঘণ্টা বেগে গিয়ে ৩০ কিমি/ঘণ্টা বেগে ফিরে আসে। পুরো যাত্রায় গড় দ্রুতি কত?",
    options: [
      { id: "a", textEn: "24 km/h", textBn: "২৪ কিমি/ঘণ্টা" },
      {
        id: "b",
        textEn: "25 km/h",
        textBn: "২৫ কিমি/ঘণ্টা",
        likelyMisconceptionId: "phys_avg_speed_mean",
      },
      { id: "c", textEn: "0 km/h", textBn: "০ কিমি/ঘণ্টা" },
      { id: "d", textEn: "26 km/h", textBn: "২৬ কিমি/ঘণ্টা" },
    ],
    correctOptionId: "a",
    correctAnswerText: "24 km/h",
    explanationEn:
      "For equal distances, average speed = 2v₁v₂ / (v₁ + v₂) = 2×20×30 / 50 = 24 km/h.",
    explanationBn:
      "সমান দূরত্বের জন্য গড় দ্রুতি = 2v₁v₂ / (v₁ + v₂) = ২৪ কিমি/ঘণ্টা।",
  }),
  makeQuestion({
    id: "q_phys_motion_2",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "WBJEE · JEE · NEET",
    targetMisconceptionId: "phys_avg_speed_mean",
    misconceptionLabelEn:
      "Averages two speeds directly instead of using total distance / total time",
    misconceptionLabelBn:
      "মোট দূরত্ব/মোট সময়ের বদলে দুটি বেগের সরল গড় করে",
    promptEn:
      "A car covers the first half of a distance at 40 km/h and the second half at 60 km/h. Find the average speed.",
    promptBn:
      "একটি গাড়ি মোট দূরত্বের প্রথম অর্ধেক ৪০ কিমি/ঘণ্টা এবং বাকি অর্ধেক ৬০ কিমি/ঘণ্টা বেগে যায়। গড় দ্রুতি কত?",
    options: [
      { id: "a", textEn: "48 km/h", textBn: "৪৮ কিমি/ঘণ্টা" },
      {
        id: "b",
        textEn: "50 km/h",
        textBn: "৫০ কিমি/ঘণ্টা",
        likelyMisconceptionId: "phys_avg_speed_mean",
      },
      { id: "c", textEn: "45 km/h", textBn: "৪৫ কিমি/ঘণ্টা" },
      { id: "d", textEn: "52 km/h", textBn: "৫২ কিমি/ঘণ্টা" },
    ],
    correctOptionId: "a",
    correctAnswerText: "48 km/h",
    explanationEn:
      "Total distance / total time gives 2×40×60 / (40+60) = 48 km/h, not (40+60)/2.",
    explanationBn:
      "সমান অর্ধেক দূরত্বের জন্য 2×40×60 / (40+60) = ৪৮ কিমি/ঘণ্টা।",
  }),
  makeQuestion({
    id: "q_phys_motion_3",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "JEE · NEET",
    targetMisconceptionId: "phys_avg_speed_mean",
    misconceptionLabelEn:
      "Averages two speeds directly instead of using total distance / total time",
    misconceptionLabelBn:
      "মোট দূরত্ব/মোট সময়ের বদলে দুটি বেগের সরল গড় করে",
    promptEn:
      "A runner sprints 100 m at 10 m/s and walks back the same 100 m at 2 m/s. What is the average speed?",
    promptBn:
      "একজন দৌড়বিদ ১০০ মিটার ১০ মি/সে বেগে গিয়ে একই পথ ২ মি/সে বেগে হেঁটে ফেরে। গড় দ্রুতি কত?",
    options: [
      { id: "a", textEn: "3.33 m/s", textBn: "৩.৩৩ মি/সে" },
      {
        id: "b",
        textEn: "6 m/s",
        textBn: "৬ মি/সে",
        likelyMisconceptionId: "phys_avg_speed_mean",
      },
      { id: "c", textEn: "5 m/s", textBn: "৫ মি/সে" },
      { id: "d", textEn: "4 m/s", textBn: "৪ মি/সে" },
    ],
    correctOptionId: "a",
    correctAnswerText: "3.33 m/s",
    explanationEn:
      "Total distance = 200 m, total time = 10 s + 50 s = 60 s, so 200/60 ≈ 3.33 m/s.",
    explanationBn:
      "মোট দূরত্ব ২০০ মি, মোট সময় ১০ + ৫০ = ৬০ সে, তাই গড় দ্রুতি ২০০/৬০ = ৩.৩৩ মি/সে।",
  }),

  // Misconception 2: phys_zero_vel_zero_acc (3 distinct variants)
  makeQuestion({
    id: "q_phys_acc_1",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "JEE · NEET",
    targetMisconceptionId: "phys_zero_vel_zero_acc",
    misconceptionLabelEn:
      "Assumes zero instantaneous velocity at the highest point implies zero acceleration",
    misconceptionLabelBn:
      "সর্বোচ্চ বিন্দুতে বেগ শূন্য হলেই ত্বরণ শূন্য বলে মনে করে",
    promptEn:
      "A ball thrown vertically upward reaches its highest point. At that instant, what are its velocity and acceleration?",
    promptBn:
      "উপরে ছোড়া একটি বল সর্বোচ্চ বিন্দুতে পৌঁছালে সেই মুহূর্তে তার বেগ ও ত্বরণ কত হয়?",
    options: [
      { id: "a", textEn: "Velocity = 0, Acceleration = g downward", textBn: "বেগ = ০, ত্বরণ = নিচের দিকে g" },
      {
        id: "b",
        textEn: "Velocity = 0, Acceleration = 0",
        textBn: "বেগ = ০, ত্বরণ = ০",
        likelyMisconceptionId: "phys_zero_vel_zero_acc",
      },
      { id: "c", textEn: "Velocity = g, Acceleration = 0", textBn: "বেগ = g, ত্বরণ = ০" },
      { id: "d", textEn: "Both point upward", textBn: "উভয়ই উপরের দিকে থাকে" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Velocity = 0, Acceleration = g downward",
    explanationEn:
      "Gravity still acts at the peak, so acceleration remains g downward even while instantaneous velocity is 0.",
    explanationBn:
      "সর্বোচ্চ বিন্দুতে বেগ শূন্য হলেও অভিকর্ষজ ত্বরণ g নিচের দিকে ক্রিয়াশীল থাকে।",
  }),
  makeQuestion({
    id: "q_phys_acc_2",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "JEE · NEET",
    targetMisconceptionId: "phys_zero_vel_zero_acc",
    misconceptionLabelEn:
      "Assumes zero instantaneous velocity at the highest point implies zero acceleration",
    misconceptionLabelBn:
      "সর্বোচ্চ বিন্দুতে বেগ শূন্য হলেই ত্বরণ শূন্য বলে মনে করে",
    promptEn:
      "A particle reverses direction along a straight line at t = 3 s, so v(3) = 0 while v changes from +4 m/s to -4 m/s. Which is true at t = 3 s?",
    promptBn:
      "একটি কণা t = 3 সে সময়ে দিক পরিবর্তন করে (বেগ +4 থেকে -4 মি/সে হয়)। t = 3 সে সময়ে কোনটি সত্য?",
    options: [
      { id: "a", textEn: "Velocity is zero, acceleration is non-zero", textBn: "বেগ শূন্য, কিন্তু ত্বরণ শূন্য নয়" },
      {
        id: "b",
        textEn: "Both velocity and acceleration are zero",
        textBn: "বেগ ও ত্বরণ উভয়ই শূন্য",
        likelyMisconceptionId: "phys_zero_vel_zero_acc",
      },
      { id: "c", textEn: "Velocity is constant", textBn: "বেগ ধ্রুবক" },
      { id: "d", textEn: "Displacement must be zero", textBn: "সরণ অবশ্যই শূন্য" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Velocity is zero, acceleration is non-zero",
    explanationEn:
      "Acceleration is the rate of change of velocity (dv/dt); since velocity is changing through 0, acceleration is non-zero.",
    explanationBn:
      "বেগের পরিবর্তনের হারই ত্বরণ; দিক বদলের সময় বেগ শূন্য হলেও বেগ পরিবর্তিত হচ্ছে তাই ত্বরণ শূন্য নয়।",
  }),
  makeQuestion({
    id: "q_phys_acc_3",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "WBJEE · NEET",
    targetMisconceptionId: "phys_zero_vel_zero_acc",
    misconceptionLabelEn:
      "Assumes zero instantaneous velocity at the highest point implies zero acceleration",
    misconceptionLabelBn:
      "সর্বোচ্চ বিন্দুতে বেগ শূন্য হলেই ত্বরণ শূন্য বলে মনে করে",
    promptEn:
      "On a velocity–time graph, a line crosses the time axis cleanly with slope -5 m/s². At the crossing instant, what is the acceleration?",
    promptBn:
      "বেগ–সময় লেখচিত্রে একটি সরলরেখা -5 মি/সে² নতি নিয়ে সময়-অক্ষকে ছেদ করে। ছেদবিন্দুতে ত্বরণ কত?",
    options: [
      { id: "a", textEn: "-5 m/s²", textBn: "-৫ মি/সে²" },
      {
        id: "b",
        textEn: "0 m/s²",
        textBn: "০ মি/সে²",
        likelyMisconceptionId: "phys_zero_vel_zero_acc",
      },
      { id: "c", textEn: "+5 m/s²", textBn: "+৫ মি/সে²" },
      { id: "d", textEn: "Undefined", textBn: "অসংজ্ঞায়িত" },
    ],
    correctOptionId: "a",
    correctAnswerText: "-5 m/s²",
    explanationEn:
      "Acceleration equals the slope of the v–t graph, which stays -5 m/s² as the line crosses v = 0.",
    explanationBn:
      "বেগ–সময় লেখচিত্রের নতিই ত্বরণ, যা ছেদবিন্দুতেও -৫ মি/সে² থাকে।",
  }),

  // Misconception 3: phys_dist_displacement (3 distinct variants)
  makeQuestion({
    id: "q_phys_disp_1",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "Madhyamik · WBJEE",
    targetMisconceptionId: "phys_dist_displacement",
    misconceptionLabelEn:
      "Treats path distance and vector displacement as equal even when returning or turning",
    misconceptionLabelBn:
      "দিক পরিবর্তন বা ফিরে আসার পরেও দূরত্ব ও সরণকে সমান ধরে",
    promptEn:
      "An athlete completes one full lap of a 400 m circular track. What are distance and displacement?",
    promptBn:
      "একজন দৌড়বিদ ৪০০ মি বৃত্তাকার ট্র্যাকে ১ পাক সম্পূর্ণ করলে দূরত্ব ও সরণ কত?",
    options: [
      { id: "a", textEn: "Distance = 400 m, Displacement = 0 m", textBn: "দূরত্ব = ৪০০ মি, সরণ = ০ মি" },
      {
        id: "b",
        textEn: "Distance = 400 m, Displacement = 400 m",
        textBn: "দূরত্ব = ৪০০ মি, সরণ = ৪০০ মি",
        likelyMisconceptionId: "phys_dist_displacement",
      },
      { id: "c", textEn: "Distance = 0 m, Displacement = 400 m", textBn: "দূরত্ব = ০ মি, সরণ = ৪০০ মি" },
      { id: "d", textEn: "Distance = 200 m, Displacement = 0 m", textBn: "দূরত্ব = ২০০ মি, সরণ = ০ মি" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Distance = 400 m, Displacement = 0 m",
    explanationEn:
      "Total path length is 400 m, but starting and ending at the same point gives 0 displacement.",
    explanationBn:
      "মোট অতিক্রান্ত পথ ৪০০ মি, কিন্তু প্রারম্ভিক ও অন্তিম বিন্দু এক হওয়ায় সরণ ০ মি।",
  }),
  makeQuestion({
    id: "q_phys_disp_2",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "Madhyamik · JEE",
    targetMisconceptionId: "phys_dist_displacement",
    misconceptionLabelEn:
      "Treats path distance and vector displacement as equal even when returning or turning",
    misconceptionLabelBn:
      "দিক পরিবর্তন বা ফিরে আসার পরেও দূরত্ব ও সরণকে সমান ধরে",
    promptEn:
      "A student walks 30 m east and then 40 m north. What is the magnitude of displacement?",
    promptBn:
      "একজন শিক্ষার্থী পূর্ব দিকে ৩০ মি এবং পরে উত্তর দিকে ৪০ মি হাঁটে। সরণের মান কত?",
    options: [
      { id: "a", textEn: "50 m", textBn: "৫০ মি" },
      {
        id: "b",
        textEn: "70 m",
        textBn: "৭০ মি",
        likelyMisconceptionId: "phys_dist_displacement",
      },
      { id: "c", textEn: "10 m", textBn: "১০ মি" },
      { id: "d", textEn: "35 m", textBn: "৩৫ মি" },
    ],
    correctOptionId: "a",
    correctAnswerText: "50 m",
    explanationEn:
      "By Pythagoras' theorem, displacement = √(30² + 40²) = 50 m (while distance is 70 m).",
    explanationBn:
      "পিথাগোরাসের উপপাদ্যে সরণ = √(30² + 40²) = ৫০ মি, যদিও অতিক্রান্ত দূরত্ব ৭০ মি।",
  }),
  makeQuestion({
    id: "q_phys_disp_3",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "WBJEE · NEET",
    targetMisconceptionId: "phys_dist_displacement",
    misconceptionLabelEn:
      "Treats path distance and vector displacement as equal even when returning or turning",
    misconceptionLabelBn:
      "দিক পরিবর্তন বা ফিরে আসার পরেও দূরত্ব ও সরণকে সমান ধরে",
    promptEn:
      "A boy moves 12 m forward and 5 m straight backward. Compare distance covered and displacement magnitude.",
    promptBn:
      "একটি ছেলে ১২ মি সামনে গিয়ে সোজা ৫ মি পিছনে ফিরে আসে। দূরত্ব ও সরণের মান কত?",
    options: [
      { id: "a", textEn: "Distance = 17 m, Displacement = 7 m", textBn: "দূরত্ব = ১৭ মি, সরণ = ৭ মি" },
      {
        id: "b",
        textEn: "Distance = 17 m, Displacement = 17 m",
        textBn: "দূরত্ব = ১৭ মি, সরণ = ১৭ মি",
        likelyMisconceptionId: "phys_dist_displacement",
      },
      { id: "c", textEn: "Distance = 7 m, Displacement = 17 m", textBn: "দূরত্ব = ৭ মি, সরণ = ১৭ মি" },
      { id: "d", textEn: "Distance = 7 m, Displacement = 7 m", textBn: "দূরত্ব = ৭ মি, সরণ = ৭ মি" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Distance = 17 m, Displacement = 7 m",
    explanationEn:
      "Total path = 12 + 5 = 17 m; net displacement from start = 12 - 5 = 7 m.",
    explanationBn:
      "মোট দূরত্ব ১২ + ৫ = ১৭ মি, কিন্তু সরণ ১২ - ৫ = ৭ মি।",
  }),

  // Syllabus-fresh Motion questions (2 extra -> 11 total)
  makeQuestion({
    id: "q_phys_fresh_1",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "WBJEE · JEE",
    targetMisconceptionId: "phys_vt_area_slope",
    misconceptionLabelEn:
      "Confuses slope and area under a velocity–time graph",
    misconceptionLabelBn:
      "বেগ–সময় লেখচিত্রের নতি এবং ক্ষেত্রফলের অর্থ গুলিয়ে ফেলে",
    promptEn: "What physical quantity does the area under a velocity–time graph represent?",
    promptBn: "বেগ–সময় লেখচিত্রের নিচের ক্ষেত্রফল কী নির্দেশ করে?",
    options: [
      { id: "a", textEn: "Displacement", textBn: "সরণ" },
      {
        id: "b",
        textEn: "Acceleration",
        textBn: "ত্বরণ",
        likelyMisconceptionId: "phys_vt_area_slope",
      },
      { id: "c", textEn: "Force", textBn: "বল" },
      { id: "d", textEn: "Momentum", textBn: "ভরবেগ" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Displacement",
    explanationEn:
      "Area = ∫v dt gives displacement, whereas slope = dv/dt gives acceleration.",
    explanationBn:
      "বেগ–সময় লেখচিত্রের ক্ষেত্রফল সরণ এবং নতি ত্বরণ নির্দেশ করে।",
    isSyllabusFresh: true,
  }),
  makeQuestion({
    id: "q_phys_fresh_2",
    subject: "Physics",
    subjectBn: "পদার্থবিদ্যা",
    topic: "Motion",
    topicBn: "গতি",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "phys_unit_conversion",
    misconceptionLabelEn:
      "Multiplies by 18/5 instead of 5/18 when converting km/h to m/s",
    misconceptionLabelBn:
      "কিমি/ঘণ্টা থেকে মি/সে-তে নেওয়ার সময় ৫/১৮-এর বদলে ১৮/৫ দিয়ে গুণ করে",
    promptEn: "Convert 72 km/h into m/s.",
    promptBn: "৭২ কিমি/ঘণ্টা-কে মি/সে এককে প্রকাশ করো।",
    options: [
      { id: "a", textEn: "20 m/s", textBn: "২০ মি/সে" },
      {
        id: "b",
        textEn: "259.2 m/s",
        textBn: "২৫৯.২ মি/সে",
        likelyMisconceptionId: "phys_unit_conversion",
      },
      { id: "c", textEn: "36 m/s", textBn: "৩৬ মি/সে" },
      { id: "d", textEn: "12 m/s", textBn: "১২ মি/সে" },
    ],
    correctOptionId: "a",
    correctAnswerText: "20 m/s",
    explanationEn:
      "Multiply by 5/18: 72 × (5/18) = 20 m/s.",
    explanationBn:
      "কিমি/ঘণ্টা থেকে মি/সে করতে ৫/১৮ দিয়ে গুণ করতে হয়: ৭২ × (৫/১৮) = ২০ মি/সে।",
    isSyllabusFresh: true,
  }),
];

const CHEMISTRY_QUESTIONS: SeedQuestion[] = [
  // Misconception 1: chem_higher_ph_acid (3 distinct variants)
  makeQuestion({
    id: "q_chem_ph_1",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_higher_ph_acid",
    misconceptionLabelEn:
      "Confuses higher pH number with stronger acidity",
    misconceptionLabelBn:
      "মনে করে pH মান বেশি হলে অম্লত্ব বাড়ে",
    promptEn: "Between Solution X (pH 2) and Solution Y (pH 5), which is more acidic?",
    promptBn: "দ্রবণ X (pH ২) এবং দ্রবণ Y (pH ৫)-এর মধ্যে কোনটি বেশি আম্লিক?",
    options: [
      { id: "a", textEn: "Solution X (pH 2)", textBn: "দ্রবণ X (pH ২)" },
      {
        id: "b",
        textEn: "Solution Y (pH 5)",
        textBn: "দ্রবণ Y (pH ৫)",
        likelyMisconceptionId: "chem_higher_ph_acid",
      },
      { id: "c", textEn: "Both have equal acidity", textBn: "দুটিই সমান আম্লিক" },
      { id: "d", textEn: "Neither is acidic", textBn: "কোনোটিই আম্লিক নয়" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Solution X (pH 2)",
    explanationEn:
      "Lower pH means higher H⁺ concentration. pH 2 is 1000× more acidic than pH 5.",
    explanationBn:
      "pH যত কম হয়, H⁺ আয়নের ঘনত্ব তত বেশি হয়। তাই pH ২ বেশি আম্লিক।",
  }),
  makeQuestion({
    id: "q_chem_ph_2",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_higher_ph_acid",
    misconceptionLabelEn:
      "Confuses higher pH number with stronger acidity",
    misconceptionLabelBn:
      "মনে করে pH মান বেশি হলে অম্লত্ব বাড়ে",
    promptEn: "Three solutions A, B, and C have pH 1, pH 4, and pH 6. Order them from strongest to weakest acid.",
    promptBn: "তিনটি দ্রবণ A, B ও C-এর pH যথাক্রমে ১, ৪ ও ৬। সবচেয়ে তীব্র থেকে মৃদু অ্যাসিড ক্রমে সাজাও।",
    options: [
      { id: "a", textEn: "A > B > C", textBn: "A > B > C" },
      {
        id: "b",
        textEn: "C > B > A",
        textBn: "C > B > A",
        likelyMisconceptionId: "chem_higher_ph_acid",
      },
      { id: "c", textEn: "B > A > C", textBn: "B > A > C" },
      { id: "d", textEn: "C > A > B", textBn: "C > A > B" },
    ],
    correctOptionId: "a",
    correctAnswerText: "A > B > C",
    explanationEn:
      "Acidity increases as pH drops toward 0, so pH 1 (A) is strongest and pH 6 (C) is weakest.",
    explanationBn:
      "pH ০-এর যত কাছে হয় অ্যাসিড তত তীব্র হয়, তাই A > B > C।",
  }),
  makeQuestion({
    id: "q_chem_ph_3",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "NEET",
    targetMisconceptionId: "chem_higher_ph_acid",
    misconceptionLabelEn:
      "Confuses higher pH number with stronger acidity",
    misconceptionLabelBn:
      "মনে করে pH মান বেশি হলে অম্লত্ব বাড়ে",
    promptEn: "Gastric juice has pH ≈ 1.5 and lemon juice has pH ≈ 2.5. Which has the higher H⁺ ion concentration?",
    promptBn: "পাকস্থলীর রসের pH ≈ ১.৫ এবং লেবুর রসের pH ≈ ২.৫। কোনটিতে H⁺ আয়নের ঘনত্ব বেশি?",
    options: [
      { id: "a", textEn: "Gastric juice (pH 1.5)", textBn: "পাকস্থলীর রস (pH ১.৫)" },
      {
        id: "b",
        textEn: "Lemon juice (pH 2.5)",
        textBn: "লেবুর রস (pH ২.৫)",
        likelyMisconceptionId: "chem_higher_ph_acid",
      },
      { id: "c", textEn: "Both have identical [H⁺]", textBn: "উভয়টিতে সমান [H⁺]" },
      { id: "d", textEn: "Neither contains H⁺ ions", textBn: "কোনোটিতেই H⁺ আয়ন নেই" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Gastric juice (pH 1.5)",
    explanationEn:
      "Because pH = -log₁₀[H⁺], a lower pH (1.5) means 10× more H⁺ ions than pH 2.5.",
    explanationBn:
      "pH = -log₁₀[H⁺] হওয়ায় কম pH (১.৫) মানে ১০ গুণ বেশি H⁺ আয়ন।",
  }),

  // Misconception 2: chem_dilution_ph (3 distinct variants)
  makeQuestion({
    id: "q_chem_dilute_1",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_dilution_ph",
    misconceptionLabelEn:
      "Thinks diluting an acid with water makes its pH drop or become basic (> 7)",
    misconceptionLabelBn:
      "মনে করে অ্যাসিডে জল মেশালে pH কমে যায় বা ক্ষারীয় (> ৭) হয়ে যায়",
    promptEn: "When pure water is added to dilute an acidic solution of pH 2, what happens to its pH?",
    promptBn: "pH ২-এর একটি আম্লিক দ্রবণে বিশুদ্ধ জল মিশিয়ে লঘু করলে pH-এর কী পরিবর্তন হবে?",
    options: [
      { id: "a", textEn: "Increases toward 7 (stays below 7)", textBn: "বেড়ে ৭-এর দিকে যায় (৭-এর নিচে থাকে)" },
      {
        id: "b",
        textEn: "Decreases below 2",
        textBn: "কমে ২-এর নিচে নামে",
        likelyMisconceptionId: "chem_dilution_ph",
      },
      { id: "c", textEn: "Jumps above 7 (becomes basic)", textBn: "৭ ছাড়িয়ে ক্ষারীয় হয়" },
      { id: "d", textEn: "Remains strictly 2", textBn: "একইভাবে ২ থাকে" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Increases toward 7 (stays below 7)",
    explanationEn:
      "Diluting reduces [H⁺] per unit volume, so pH rises closer to 7, never crossing 7.",
    explanationBn:
      "জল মেশালে H⁺ আয়নের ঘনত্ব কমে, ফলে pH বেড়ে ৭-এর কাছাকাছি আসে কিন্তু ৭ অতিক্রম করে না।",
  }),
  makeQuestion({
    id: "q_chem_dilute_2",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "NEET",
    targetMisconceptionId: "chem_dilution_ph",
    misconceptionLabelEn:
      "Thinks diluting an acid with water makes its pH drop or become basic (> 7)",
    misconceptionLabelBn:
      "মনে করে অ্যাসিডে জল মেশালে pH কমে যায় বা ক্ষারীয় (> ৭) হয়ে যায়",
    promptEn: "10 mL of HCl solution at pH 3 is diluted with water to 100 mL. What is the new pH?",
    promptBn: "pH ৩ বিশিষ্ট ১০ মিলি HCl দ্রবণে জল মিশিয়ে ১০০ মিলি করা হলে নতুন pH কত হবে?",
    options: [
      { id: "a", textEn: "pH 4", textBn: "pH ৪" },
      {
        id: "b",
        textEn: "pH 2",
        textBn: "pH ২",
        likelyMisconceptionId: "chem_dilution_ph",
      },
      { id: "c", textEn: "pH 8", textBn: "pH ৮" },
      { id: "d", textEn: "pH 0.3", textBn: "pH ০.৩" },
    ],
    correctOptionId: "a",
    correctAnswerText: "pH 4",
    explanationEn:
      "10× dilution lowers [H⁺] by a factor of 10, increasing pH by 1 unit from 3 to 4.",
    explanationBn:
      "১০ গুণ লঘু করলে H⁺ ঘনত্ব ১০ গুণ কমে এবং pH ১ একক বেড়ে ৩ থেকে ৪ হয়।",
  }),
  makeQuestion({
    id: "q_chem_dilute_3",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_dilution_ph",
    misconceptionLabelEn:
      "Thinks diluting an acid with water makes its pH drop or become basic (> 7)",
    misconceptionLabelBn:
      "মনে করে অ্যাসিডে জল মেশালে pH কমে যায় বা ক্ষারীয় (> ৭) হয়ে যায়",
    promptEn: "If you dilute a strong base (NaOH, pH 12) with lots of water, how does its pH change?",
    promptBn: "একটি তীব্র ক্ষার (NaOH, pH ১২)-এ বেশি পরিমাণ জল মেশালে pH কীভাবে পরিবর্তিত হয়?",
    options: [
      { id: "a", textEn: "Decreases toward 7 (stays above 7)", textBn: "কমে ৭-এর দিকে আসে (৭-এর উপরে থাকে)" },
      {
        id: "b",
        textEn: "Increases toward 14",
        textBn: "বেড়ে ১৪-এর দিকে যায়",
        likelyMisconceptionId: "chem_dilution_ph",
      },
      { id: "c", textEn: "Drops to pH 3", textBn: "কমে pH ৩ হয়" },
      { id: "d", textEn: "Does not change", textBn: "পরিবর্তিত হয় না" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Decreases toward 7 (stays above 7)",
    explanationEn:
      "Diluting a base lowers [OH⁻], so pH drops toward neutral 7 while remaining basic (> 7).",
    explanationBn:
      "ক্ষার লঘু করলে OH⁻ ঘনত্ব কমে, তাই pH কমে ৭-এর দিকে আসে কিন্তু ৭-এর উপরে থাকে।",
  }),

  // Misconception 3: chem_neutralization_gas (3 distinct variants)
  makeQuestion({
    id: "q_chem_neut_1",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_neutralization_gas",
    misconceptionLabelEn:
      "Confuses acid + base neutralization (salt + water) with acid + metal (hydrogen gas)",
    misconceptionLabelBn:
      "অ্যাসিড ও ক্ষারের প্রশমন বিক্রিয়াকে (লবণ + জল) ধাতুর সাথে বিক্রিয়ার (হাইড্রোজেন গ্যাস) সাথে গুলিয়ে ফেলে",
    promptEn: "What are the products when hydrochloric acid (HCl) neutralizes sodium hydroxide (NaOH)?",
    promptBn: "হাইড্রোক্লোরিক অ্যাসিড (HCl) ও সোডিয়াম হাইড্রোক্সাইড (NaOH)-এর প্রশমন বিক্রিয়ায় কী উৎপন্ন হয়?",
    options: [
      { id: "a", textEn: "NaCl + H₂O", textBn: "NaCl + H₂O (লবণ ও জল)" },
      {
        id: "b",
        textEn: "NaCl + H₂ gas",
        textBn: "NaCl + H₂ গ্যাস",
        likelyMisconceptionId: "chem_neutralization_gas",
      },
      { id: "c", textEn: "Na₂O + Cl₂", textBn: "Na₂O + Cl₂" },
      { id: "d", textEn: "NaOH + Cl₂ + H₂", textBn: "NaOH + Cl₂ + H₂" },
    ],
    correctOptionId: "a",
    correctAnswerText: "NaCl + H₂O",
    explanationEn:
      "Acid + Base → Salt + Water (no gas is evolved in HCl + NaOH neutralization).",
    explanationBn:
      "অ্যাসিড + ক্ষার → লবণ + জল; প্রশমন বিক্রিয়ায় কোনো গ্যাস উৎপন্ন হয় না।",
  }),
  makeQuestion({
    id: "q_chem_neut_2",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik",
    targetMisconceptionId: "chem_neutralization_gas",
    misconceptionLabelEn:
      "Confuses acid + base neutralization (salt + water) with acid + metal (hydrogen gas)",
    misconceptionLabelBn:
      "অ্যাসিড ও ক্ষারের প্রশমন বিক্রিয়াকে (লবণ + জল) ধাতুর সাথে বিক্রিয়ার (হাইড্রোজেন গ্যাস) সাথে গুলিয়ে ফেলে",
    promptEn: "Which reaction releases Hydrogen (H₂) gas?",
    promptBn: "নিচের কোন বিক্রিয়ায় হাইড্রোজেন (H₂) গ্যাস নির্গত হয়?",
    options: [
      { id: "a", textEn: "Zn + dilute H₂SO₄", textBn: "Zn + লঘু H₂SO₄" },
      {
        id: "b",
        textEn: "NaOH + H₂SO₄",
        textBn: "NaOH + H₂SO₄",
        likelyMisconceptionId: "chem_neutralization_gas",
      },
      { id: "c", textEn: "KOH + HNO₃", textBn: "KOH + HNO₃" },
      { id: "d", textEn: "NaCl + H₂O", textBn: "NaCl + H₂O" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Zn + dilute H₂SO₄",
    explanationEn:
      "Active metal + dilute acid produces salt + H₂ gas, whereas acid + base gives only salt + water.",
    explanationBn:
      "সক্রিয় ধাতু (Zn) লঘু অ্যাসিডের সাথে বিক্রিয়ায় H₂ গ্যাস দেয়; অ্যাসিড + ক্ষারে শুধু লবণ ও জল হয়।",
  }),
  makeQuestion({
    id: "q_chem_neut_3",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_neutralization_gas",
    misconceptionLabelEn:
      "Confuses acid + base neutralization (salt + water) with acid + metal (hydrogen gas)",
    misconceptionLabelBn:
      "অ্যাসিড ও ক্ষারের প্রশমন বিক্রিয়াকে (লবণ + জল) ধাতুর সাথে বিক্রিয়ার (হাইড্রোজেন গ্যাস) সাথে গুলিয়ে ফেলে",
    promptEn: "Complete: H₂SO₄ + 2KOH → ______",
    promptBn: "সম্পূর্ণ করো: H₂SO₄ + 2KOH → ______",
    options: [
      { id: "a", textEn: "K₂SO₄ + 2H₂O", textBn: "K₂SO₄ + 2H₂O" },
      {
        id: "b",
        textEn: "K₂SO₄ + H₂↑",
        textBn: "K₂SO₄ + H₂↑",
        likelyMisconceptionId: "chem_neutralization_gas",
      },
      { id: "c", textEn: "K₂O + SO₂ + H₂O", textBn: "K₂O + SO₂ + H₂O" },
      { id: "d", textEn: "KH + H₂O", textBn: "KH + H₂O" },
    ],
    correctOptionId: "a",
    correctAnswerText: "K₂SO₄ + 2H₂O",
    explanationEn:
      "Sulfuric acid plus potassium hydroxide is a classic neutralization yielding potassium sulfate salt and water.",
    explanationBn:
      "H₂SO₄ ও KOH-এর প্রশমন বিক্রিয়ায় পটাশিয়াম সালফেট লবণ (K₂SO₄) ও জল উৎপন্ন হয়।",
  }),

  // Syllabus-fresh Chemistry questions (2 extra -> 11 total)
  makeQuestion({
    id: "q_chem_fresh_1",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik",
    targetMisconceptionId: "chem_litmus_colors",
    misconceptionLabelEn:
      "Mixes up red/blue litmus color changes for acids and bases",
    misconceptionLabelBn:
      "অ্যাসিড ও ক্ষারে লাল এবং নীল লিটমাসের রঙ পরিবর্তন গুলিয়ে ফেলে",
    promptEn: "What color change occurs when blue litmus paper is dipped into lemon juice?",
    promptBn: "লেবুর রসে নীল লিটমাস কাগজ ডোবালে রঙের কী পরিবর্তন হয়?",
    options: [
      { id: "a", textEn: "Turns red", textBn: "লাল হয়ে যায়" },
      {
        id: "b",
        textEn: "Stays blue",
        textBn: "নীলই থাকে",
        likelyMisconceptionId: "chem_litmus_colors",
      },
      { id: "c", textEn: "Turns green", textBn: "সবুজ হয়ে যায়" },
      { id: "d", textEn: "Turns colorless", textBn: "বর্ণহীন হয়ে যায়" },
    ],
    correctOptionId: "a",
    correctAnswerText: "Turns red",
    explanationEn:
      "Acids turn blue litmus red (citric acid in lemon juice is acidic).",
    explanationBn:
      "অ্যাসিড নীল লিটমাসকে লাল করে।",
    isSyllabusFresh: true,
  }),
  makeQuestion({
    id: "q_chem_fresh_2",
    subject: "Chemistry",
    subjectBn: "রসায়ন",
    topic: "Acids & Reactions",
    topicBn: "অম্ল ও রাসায়নিক বিক্রিয়া",
    examTag: "Madhyamik · NEET",
    targetMisconceptionId: "chem_carbonate_gas",
    misconceptionLabelEn:
      "Identifies the gas from acid + carbonate reaction as H₂ instead of CO₂",
    misconceptionLabelBn:
      "অ্যাসিড ও কার্বনেটের বিক্রিয়ায় নির্গত গ্যাসটিকে CO₂-এর বদলে H₂ মনে করে",
    promptEn: "Which gas turns limewater milky when dilute HCl reacts with CaCO₃?",
    promptBn: "CaCO₃-এর সাথে লঘু HCl-এর বিক্রিয়ায় কোন গ্যাস চুনজলকে ঘোলা করে?",
    options: [
      { id: "a", textEn: "CO₂", textBn: "CO₂ (কার্বন ডাইঅক্সাইড)" },
      {
        id: "b",
        textEn: "H₂",
        textBn: "H₂ (হাইড্রোজেন)",
        likelyMisconceptionId: "chem_carbonate_gas",
      },
      { id: "c", textEn: "O₂", textBn: "O₂ (অক্সিজেন)" },
      { id: "d", textEn: "Cl₂", textBn: "Cl₂ (ক্লোরিন)" },
    ],
    correctOptionId: "a",
    correctAnswerText: "CO₂",
    explanationEn:
      "Acid + metal carbonate produces salt + water + CO₂, which turns limewater milky.",
    explanationBn:
      "অ্যাসিড + কার্বনেট → লবণ + জল + CO₂ গ্যাস, যা চুনজলকে ঘোলা করে।",
    isSyllabusFresh: true,
  }),
];

export const SEED_QUESTIONS: SeedQuestion[] = [
  ...FRACTIONS_QUESTIONS,
  ...ALGEBRA_QUESTIONS,
  ...MOTION_QUESTIONS,
  ...CHEMISTRY_QUESTIONS,
];

export const SYLLABUS_SEED_TEXT = [
  "Madhyamik 2027 · Batch A — Core Syllabus & Common Pitfalls",
  "1. Fractions (Madhyamik Maths): Always find LCM for unlike denominators before adding or subtracting. Never add or subtract denominators directly (e.g., 1/2 + 1/3 = 5/6, not 2/5). With equal numerators, larger denominators produce smaller fractions.",
  "2. Algebra (Madhyamik & HS): Use (a + b)^2 = a^2 + 2ab + b^2; keep the 2ab middle term. Invert signs when transposing terms across equals, and distribute minus signs across every term in parentheses.",
  "3. Motion (WBJEE / JEE / NEET): Average speed equals total distance divided by total time (2*v1*v2/(v1+v2) for equal distances). Zero instantaneous velocity at peak height does not mean zero acceleration (a = g downward). Distinguish path distance from vector displacement.",
  "4. Acids & Reactions (Madhyamik & NEET): pH scale runs 0-14; lower pH means higher [H+] and stronger acidity. Diluting an acid moves pH closer to 7 without crossing 7. Acid + base yields salt + water (neutralization), whereas acid + active metal releases H2.",
].join("\n\n");

export function getMisconceptionLabel(
  misconceptionId: string,
  lang: LanguageCode,
): string {
  const normalized = normalizeMisconceptionId(misconceptionId);
  if (normalized === "unclassified") {
    return lang === "bn"
      ? "অনির্ধারিত ধারণাগত ত্রুটি"
      : "Unclassified conceptual slip";
  }
  const match = SEED_QUESTIONS.find(
    (q) =>
      q.targetMisconceptionId === normalized ||
      q.targetMisconceptionId === misconceptionId,
  );
  if (!match) {
    return normalized.replace(/_/g, " ");
  }
  return lang === "bn" ? match.misconceptionLabelBn : match.misconceptionLabelEn;
}

export function getTopicMisconceptions(topic: string): Array<{
  id: string;
  labelEn: string;
  labelBn: string;
}> {
  const seen = new Map<
    string,
    { id: string; labelEn: string; labelBn: string }
  >();
  for (const q of SEED_QUESTIONS) {
    if (q.topic === topic && !seen.has(q.targetMisconceptionId)) {
      seen.set(q.targetMisconceptionId, {
        id: q.targetMisconceptionId,
        labelEn: q.misconceptionLabelEn,
        labelBn: q.misconceptionLabelBn,
      });
    }
  }
  return Array.from(seen.values());
}
