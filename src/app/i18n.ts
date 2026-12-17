export type Lang = "en" | "bn";

export function formatEventCount(count: number, lang: Lang): string {
  if (lang === "bn") {
    return `${count}টি ইভেন্ট`;
  }
  return count === 1 ? "1 event" : `${count} events`;
}

export function formatIstDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export const UI_TEXT = {
  en: {
    brand: "SmritiX",
    tagline:
      "AI tutor that remembers students' mistakes and helps them learn better through personalized lessons.",
    nav: {
      home: "Home",
      practice: "Practice",
      mastery: "Mastery",
      remember: "Memory",
      teacher: "Batch View",
      demo: "Demo",
      signOut: "Sign out",
    },
    controls: {
      langLabel: "বাংলা",
      darkLabel: "Dark",
      lightLabel: "Light",
    },
    status: {
      open: "Open",
      improving: "Improving",
      mastered: "Mastered",
    },
    signIn: {
      title: "Sign in to SmritiX",
      subtitle: "Choose a demo student or teacher account (test data only).",
      studentsHeading: "Demo Students (Madhyamik · HS · WBJEE · JEE · NEET)",
      teacherHeading: "Demo Teacher",
      signInBtn: "Continue",
      signingIn: "Signing in...",
    },
    home: {
      greetingPrefix: "Welcome back,",
      subtitle:
        "AI tutor that remembers students' mistakes and helps them learn better through personalized lessons.",
      continueTitle: "Continue where you left off",
      emptyContinue:
        "No saved mistakes yet. Pick a topic below to run a quick diagnostic check.",
      whySeeingThis: "Why am I seeing this?",
      startPractice: "Start practice",
      streakLabel: "Current streak",
      masteryHeading: "Topic mastery",
      targetedMistake: "Next focus",
    },
    practice: {
      heading: "Adaptive Practice",
      topicLabel: "Choose topic",
      memoryChip: "Target focus",
      briefingToggle: "Why am I seeing this?",
      syllabusLabel: "Batch syllabus match",
      tutorOpener: "Tutor note",
      reasoningLabel: "Why I chose this (required)",
      reasoningPlaceholder: "Explain your step in one short sentence...",
      reasoningError:
        "Write a short explanation (at least 4 characters) before submitting.",
      optionError: "Select an answer option first.",
      submitBtn: "Check answer",
      submittingBtn: "Saving…",
      savingState: "Saving to memory…",
      savedState: "Saved",
      correctBanner: "Correct!",
      incorrectBanner: "Misconception diagnosed",
      diagnosisLabel: "Diagnosed misconception",
      masteredBanner: "Mastered! Previous memory updated in history.",
      streakProgress: "Mastery streak",
      nextQuestion: "Next question",
      loadingQuestion: "Recalling your notes…",
      priorHistory: "Selected from prior practice",
      diagnosticBaseline: "Diagnostic check",
      questionCounter: "Question",
      exhaustedTitle: "You've completed this topic's set",
      exhaustedSubtitle:
        "Great work! Switch to another topic, check your Mastery Map, or practice this set again.",
      practiceAgainBtn: "Practice set again",
      viewMasteryBtn: "Review Mastery Map",
      aiAssisted: "AI-assisted",
      offlineMode: "Offline tutor mode",
      memoryUpdated: "Memory updated",
      memoryUpdatePending: "Memory update pending",
    },
    mastery: {
      heading: "Mastery Map",
      subtitle: "Track open, improving, and mastered misconceptions over time.",
      topicsTab: "By topic",
      misconceptionsHeading: "Tracked misconceptions",
      timelineHeading: "Practice timeline",
      emptyTimeline: "Complete a practice question to build your timeline.",
      attemptsUnit: "attempts",
    },
    remember: {
      heading: "What do you remember?",
      subtitle: "Live context recalled from your personal memory space.",
      refreshBtn: "Refresh",
      contextHeading: "Recalled context summary",
      masteredHeading: "Mastered misconceptions",
      memoriesHeading: "Stored memories",
      wrongBtn: "This is wrong",
      saveCorrectionBtn: "Save correction",
      cancelBtn: "Cancel",
      correctionUpdated: "Memory corrected.",
      emptyMemories: "Nothing is stored in your memory space yet.",
      forgetHeading: "Forget me",
      forgetSub:
        "Permanently erase your memory space and remove your events from batch analytics.",
      forgetBtn: "Forget me",
      confirmTitle: "Erase everything remembered about you?",
      confirmBody:
        "This deletes your personal memory space and removes your events from the batch space. This cannot be undone.",
      confirmBtn: "Yes, erase all",
      erasingBtn: "Erasing...",
      forgotSuccess:
        "All memories and batch events for this account have been erased.",
      loadingNotes: "Recalling your notes…",
    },
    teacher: {
      heading: "Teacher Batch Dashboard",
      batchMetaPrefix: "Batch size",
      activeDemoLabel: "active demo students",
      eventsLabel: "logged events",
      privacyNote:
        "Student private reasoning is hidden; only shared mistake clusters, counts, topics, and statuses appear.",
      mistakesHeading: "Most common mistakes across the batch",
      emptyMistakes:
        "No batch mistake events yet. Seed demo data on Demo or run a student session.",
      studentsInCluster: "Students sharing this mistake",
      planHeading: "Plan tomorrow's class",
      planSub: "Built from live batch memory recall and syllabus context.",
      generatePlanBtn: "Generate class plan",
      generatingPlan: "Building plan...",
      syllabusHeading: "Upload batch syllabus",
      syllabusSub:
        "Saved once to the shared batch space for question generation and planning.",
      filenameLabel: "File name",
      contentLabel: "Syllabus notes",
      uploadBtn: "Upload to batch memory",
      uploadingBtn: "Uploading & learning...",
      uploadSuccess: "Syllabus uploaded and learned into batch space.",
      minutesUnit: "min",
    },
    demo: {
      heading: "Demo Helper",
      subtitle:
        "Seed all 10 demo students or reset demo spaces for a clean walkthrough.",
      seedBtn: "Seed test data",
      seedingBtn: "Seeding 10 students…",
      resetBtn: "Reset demo",
      resettingBtn: "Clearing spaces…",
      seedSuccess: "Demo syllabus and 10 student records saved.",
      resetSuccess:
        "All demo student spaces and the batch space have been cleared.",
      scriptHeading: "5-Step Walkthrough",
      teacherOnlyNote:
        "Demo seed and reset tools are restricted to the Teacher account.",
      disabledInProd:
        "Demo controls are disabled in production unless DEMO_MODE=true.",
      confirmSeedTitle: "Reset and seed demo batch?",
      confirmSeedBody:
        "This clears existing demo records, seeds 9 peer students cleanly, and leaves Aarav Sen (STU-01) fresh for the live walkthrough.",
      confirmResetTitle: "Reset all demo accounts?",
      confirmResetBody:
        "This permanently erases all demo student spaces and the batch space.",
      confirmActionBtn: "Confirm",
      cancelBtn: "Cancel",
      progressLabel: "Progress",
      steps: [
        "1. Sign in as Teacher and run 'Seed test data' (keeps Aarav Sen STU-01 clean), then sign in as Aarav Sen (STU-01) and open Fractions.",
        "2. Answer 1/2 + 1/3 = 2/5 with 'I added the tops and the bottoms' to record an open misconception.",
        "3. Refresh or reopen Practice -> SmritiX targets that exact misconception without repeating questions.",
        "4. Answer 2 distinct follow-up fraction questions correctly -> Misconception becomes Mastered and leaves the opener.",
        "5. Sign in as Ananya Chatterjee (Teacher) -> Inspect batch mistake clusters and click 'Generate class plan'.",
      ],
    },
    common: {
      retry: "Try again",
      loading: "Loading…",
      genericError: "Could not complete request. Please try again.",
    },
  },
  bn: {
    brand: "SmritiX",
    tagline:
      "একটি এআই টিউটর যে শিক্ষার্থীদের ভুল মনে রাখে এবং ব্যক্তিগত পাঠের মাধ্যমে ভালোভাবে শিখতে সাহায্য করে।",
    nav: {
      home: "হোম",
      practice: "অনুশীলন",
      mastery: "দক্ষতা",
      remember: "স্মৃতি",
      teacher: "ব্যাচ ড্যাশবোর্ড",
      demo: "ডেমো",
      signOut: "সাইন আউট",
    },
    controls: {
      langLabel: "English",
      darkLabel: "ডার্ক",
      lightLabel: "লাইট",
    },
    status: {
      open: "চলমান",
      improving: "উন্নতি হচ্ছে",
      mastered: "আয়ত্ত",
    },
    signIn: {
      title: "SmritiX-এ সাইন ইন করুন",
      subtitle:
        "একটি ডেমো শিক্ষার্থী বা শিক্ষক অ্যাকাউন্ট বেছে নিন (শুধুমাত্র পরীক্ষার ডেটা)।",
      studentsHeading:
        "ডেমো শিক্ষার্থী (মাধ্যমিক · উচ্চমাধ্যমিক · WBJEE · JEE · NEET)",
      teacherHeading: "ডেমো শিক্ষক",
      signInBtn: "প্রবেশ করুন",
      signingIn: "প্রবেশ করা হচ্ছে...",
    },
    home: {
      greetingPrefix: "স্বাগতম,",
      subtitle:
        "একটি এআই টিউটর যে শিক্ষার্থীদের ভুল মনে রাখে এবং ব্যক্তিগত পাঠের মাধ্যমে ভালোভাবে শিখতে সাহায্য করে।",
      continueTitle: "যেখান থেকে শেষ করেছিলে",
      emptyContinue:
        "এখনও কোনো ভুল নথিভুক্ত হয়নি। শুরু করতে নিচের যেকোনো বিষয় বেছে নাও।",
      whySeeingThis: "এটি কেন দেখানো হচ্ছে?",
      startPractice: "অনুশীলন শুরু করো",
      streakLabel: "বর্তমান স্ট্রিক",
      masteryHeading: "বিষয়ভিত্তিক দক্ষতা",
      targetedMistake: "পরবর্তী লক্ষ্য",
    },
    practice: {
      heading: "অভিযোজিত অনুশীলন",
      topicLabel: "বিষয় বেছে নাও",
      memoryChip: "মূল লক্ষ্য",
      briefingToggle: "এটি কেন দেখানো হচ্ছে?",
      syllabusLabel: "ব্যাচ সিলেবাস মিল",
      tutorOpener: "টিউটরের বার্তা",
      reasoningLabel: "কেন এই উত্তর বেছে নিলে (আবশ্যিক)",
      reasoningPlaceholder: "একটি ছোট বাক্যে তোমার যুক্তি লেখো...",
      reasoningError:
        "জমা দেওয়ার আগে অন্তত ৪ অক্ষরের একটি ছোট যুক্তি লেখো।",
      optionError: "আগে একটি উত্তর বেছে নাও।",
      submitBtn: "উত্তর যাচাই করো",
      submittingBtn: "সংরক্ষণ হচ্ছে…",
      savingState: "স্মৃতিতে সংরক্ষণ হচ্ছে…",
      savedState: "সংরক্ষিত",
      correctBanner: "সঠিক উত্তর!",
      incorrectBanner: "ভুল ধারণা চিহ্নিত হয়েছে",
      diagnosisLabel: "নির্ণীত ভুল ধারণা",
      masteredBanner: "আয়ত্ত হয়েছে! আগের নোটটি ইতিহাসে আপডেট করা হয়েছে।",
      streakProgress: "আয়ত্ত স্ট্রিক",
      nextQuestion: "পরবর্তী প্রশ্ন",
      loadingQuestion: "তোমার নোট মনে করা হচ্ছে…",
      priorHistory: "আগের অনুশীলন থেকে নির্বাচিত",
      diagnosticBaseline: "প্রাথমিক যাচাই",
      questionCounter: "প্রশ্ন",
      exhaustedTitle: "তুমি এই বিষয়ের সব প্রশ্ন অনুশীলন শেষ করেছো",
      exhaustedSubtitle:
        "দারুণ কাজ! অন্য একটি বিষয় বেছে নাও, দক্ষতার মানচিত্র দেখো অথবা পুনরায় অনুশীলন করো।",
      practiceAgainBtn: "সেটটি আবার অনুশীলন করো",
      viewMasteryBtn: "দক্ষতার মানচিত্র দেখো",
      aiAssisted: "AI-assisted",
      offlineMode: "Offline tutor mode",
      memoryUpdated: "স্মৃতি আপডেট হয়েছে",
      memoryUpdatePending: "স্মৃতি আপডেট অপেক্ষমাণ",
    },
    mastery: {
      heading: "দক্ষতার মানচিত্র",
      subtitle: "সময়ের সাথে চলমান, উন্নতিশীল ও আয়ত্ত হওয়া ধারণাগুলো দেখো।",
      topicsTab: "বিষয় অনুযায়ী",
      misconceptionsHeading: "চিহ্নিত ভুল ধারণা",
      timelineHeading: "অনুশীলনের সময়রেখা",
      emptyTimeline: "সময়রেখা তৈরি করতে একটি প্রশ্ন অনুশীলন করো।",
      attemptsUnit: "বার চেষ্টা",
    },
    remember: {
      heading: "টিউটর কী মনে রেখেছে?",
      subtitle: "তোমার ব্যক্তিগত স্মৃতি থেকে সরাসরি সংগৃহীত তথ্য।",
      refreshBtn: "রিফ্রেশ",
      contextHeading: "সংগৃহীত প্রেক্ষাপট",
      masteredHeading: "আয়ত্ত করা ভুল ধারণা",
      memoriesHeading: "সংরক্ষিত স্মৃতি",
      wrongBtn: "এটি ভুল",
      saveCorrectionBtn: "সংশোধন সংরক্ষণ করো",
      cancelBtn: "বাতিল",
      correctionUpdated: "স্মৃতি সংশোধিত হয়েছে।",
      emptyMemories: "তোমার স্মৃতিতে এখনও কিছু সংরক্ষিত নেই।",
      forgetHeading: "আমাকে ভুলে যাও",
      forgetSub:
        "তোমার ব্যক্তিগত স্মৃতি এবং ব্যাচের তথ্য সম্পূর্ণ মুছে ফেলো।",
      forgetBtn: "সব মুছে ফেলো",
      confirmTitle: "তোমার সম্পর্কে সব স্মৃতি মুছে ফেলবে?",
      confirmBody:
        "এটি তোমার ব্যক্তিগত স্মৃতি ও ব্যাচের ইভেন্ট স্থায়ীভাবে মুছে ফেলবে।",
      confirmBtn: "হ্যাঁ, সব মুছুন",
      erasingBtn: "মুছে ফেলা হচ্ছে...",
      forgotSuccess: "তোমার সমস্ত স্মৃতি ও ব্যাচ ইভেন্ট মুছে ফেলা হয়েছে।",
      loadingNotes: "তোমার নোট মনে করা হচ্ছে…",
    },
    teacher: {
      heading: "শিক্ষক ব্যাচ ড্যাশবোর্ড",
      batchMetaPrefix: "ব্যাচ সংখ্যা",
      activeDemoLabel: "সক্রিয় ডেমো শিক্ষার্থী",
      eventsLabel: "মোট ইভেন্ট",
      privacyNote:
        "শিক্ষার্থীদের ব্যক্তিগত যুক্তি গোপন রাখা হয়েছে; শুধুমাত্র ভুলের গুচ্ছ, সংখ্যা ও অবস্থা দেখানো হচ্ছে।",
      mistakesHeading: "ব্যাচের সবচেয়ে সাধারণ ভুলগুলো",
      emptyMistakes:
        "এখনও কোনো ব্যাচ ইভেন্ট নেই। ডেমো থেকে ডেটা সিড করুন।",
      studentsInCluster: "এই ভুলে থাকা শিক্ষার্থীরা",
      planHeading: "আগামীকালের ক্লাস পরিকল্পনা",
      planSub: "ব্যাচের স্মৃতি ও সিলেবাস থেকে তৈরি।",
      generatePlanBtn: "ক্লাস প্ল্যান তৈরি করো",
      generatingPlan: "পরিকল্পনা তৈরি হচ্ছে...",
      syllabusHeading: "ব্যাচ সিলেবাস আপলোড",
      syllabusSub: "প্রশ্ন তৈরি ও ক্লাস পরিকল্পনার জন্য একবার আপলোড করুন।",
      filenameLabel: "ফাইলের নাম",
      contentLabel: "সিলেবাস নোট",
      uploadBtn: "ব্যাচ স্মৃতিতে আপলোড করো",
      uploadingBtn: "আপলোড ও শেখা হচ্ছে...",
      uploadSuccess: "সিলেবাস আপলোড হয়ে ব্যাচ স্মৃতিতে যুক্ত হয়েছে।",
      minutesUnit: "মিনিট",
    },
    demo: {
      heading: "ডেমো সহায়ক",
      subtitle:
        "সুন্দর ডেমোর জন্য ১০ জন শিক্ষার্থীর ডেটা সিড বা রিসেট করুন।",
      seedBtn: "টেস্ট ডেটা সিড করো",
      seedingBtn: "১০ জন শিক্ষার্থীর তথ্য সংরক্ষণ হচ্ছে…",
      resetBtn: "ডেমো রিসেট করো",
      resettingBtn: "পরিষ্কার করা হচ্ছে…",
      seedSuccess: "ডেমো সিলেবাস ও ১০ জন শিক্ষার্থীর তথ্য সংরক্ষিত হয়েছে।",
      resetSuccess: "সব ডেমো শিক্ষার্থী ও ব্যাচের স্মৃতি মুছে ফেলা হয়েছে।",
      scriptHeading: "৫ ধাপের ডেমো নির্দেশিকা",
      teacherOnlyNote:
        "ডেমো সিড ও রিসেট শুধুমাত্র শিক্ষক অ্যাকাউন্টের জন্য সংরক্ষিত।",
      disabledInProd:
        "প্রোডাকশনে DEMO_MODE=true ছাড়া ডেমো নিয়ন্ত্রণ বন্ধ থাকে।",
      confirmSeedTitle: "ডেমো ব্যাচ রিসেট ও সিড করবেন?",
      confirmSeedBody:
        "এটি আগের ডেমো ডেটা মুছে ৯ জন সহপাঠী সিড করবে এবং লাইভ ডেমোর জন্য Aarav Sen (STU-01)-কে পরিষ্কার রাখবে।",
      confirmResetTitle: "সব ডেমো অ্যাকাউন্ট রিসেট করবেন?",
      confirmResetBody:
        "এটি সব ডেমো শিক্ষার্থী ও ব্যাচের স্মৃতি স্থায়ীভাবে মুছে ফেলবে।",
      confirmActionBtn: "নিশ্চিত করুন",
      cancelBtn: "বাতিল",
      progressLabel: "অগ্রগতি",
      steps: [
        "১. শিক্ষক হিসেবে প্রবেশ করে 'টেস্ট ডেটা সিড' চালান (Aarav Sen STU-01 পরিষ্কার থাকবে), তারপর Aarav Sen হিসেবে ভগ্নাংশ খুলুন।",
        "২. ১/২ + ১/৩ = ২/৫ উত্তর দিয়ে 'লব ও হর যোগ করেছি' লিখুন।",
        "৩. পেজ রিলোড বা আবার অনুশীলন খুললে SmritiX ঠিক ওই ভুল থেকেই নতুন প্রশ্ন দেবে।",
        "৪. পরপর ২টি ভিন্ন প্রশ্নের সঠিক উত্তর দিলে ভুলটি 'আয়ত্ত' হবে ও ওপেনারে আসবে না।",
        "৫. শিক্ষক হিসেবে লগইন করে ব্যাচের ভুলের গুচ্ছ ও আগামীকালের ক্লাস প্ল্যান দেখুন।",
      ],
    },
    common: {
      retry: "আবার চেষ্টা করো",
      loading: "লোড হচ্ছে…",
      genericError: "কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করো।",
    },
  },
} as const;
