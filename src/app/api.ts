import type { LanguageCode, SeedQuestion } from "../../data/questionBank";

export interface DemoAccountSummary {
  id: string;
  studentCode?: string;
  name: string;
  role: "student" | "teacher";
  batchCode: string;
  batchName: string;
  examTrack: string;
}

export interface MisconceptionStateDto {
  misconceptionId: string;
  misconceptionLabel: string;
  topic: string;
  subject: string;
  status: "open" | "improving" | "mastered";
  streak: number;
  attempts: number;
  lastUpdated: string;
  memoryId?: number | null;
}

export interface StudentAttemptDto {
  evtId: string;
  timestamp: string;
  subject: string;
  topic: string;
  questionId: string;
  questionPrompt: string;
  answer: string;
  reasoning: string;
  correct: boolean;
  misconceptionId: string;
  misconceptionLabel: string;
  status: "open" | "improving" | "mastered";
  streak: number;
}

export interface StudentOverviewDto {
  briefing: string;
  hasMemory: boolean;
  currentStreak: number;
  masteryThreshold: number;
  nextTarget: MisconceptionStateDto | null;
  nextFocusSummary: string | null;
  topicSummaries: Array<{
    id: string;
    subject: string;
    subjectBn: string;
    topicEn: string;
    topicBn: string;
    examTag: string;
    accentKey?: "maths" | "physics" | "chemistry";
    openCount: number;
    improvingCount: number;
    masteredCount: number;
    totalTracked: number;
    masteryPercent: number;
  }>;
  misconceptions: MisconceptionStateDto[];
  timeline: StudentAttemptDto[];
}

export type ClientPracticeQuestionDto = Omit<
  SeedQuestion,
  | "correctOptionId"
  | "correctAnswerText"
  | "explanationEn"
  | "explanationBn"
  | "likelyMisconceptionId"
>;

export interface PracticeStartDto {
  question: ClientPracticeQuestionDto | null;
  exhausted: boolean;
  totalInTopic: number;
  servedCount: number;
  briefingUsed: string;
  hasMemory: boolean;
  syllabusExcerpt: string;
  targetedMisconception: MisconceptionStateDto | null;
  tutorOpener: string;
}

export interface PracticeSubmitDto {
  correct: boolean;
  correctOptionId: string;
  misconceptionId: string;
  misconceptionLabel: string;
  feedbackText: string;
  usedFallback: boolean;
  briefingUsed: string;
  deferredSave?: boolean;
  attempt: StudentAttemptDto | null;
  state: MisconceptionStateDto | null;
  masteredNow: boolean;
  previousMemoryCorrected: boolean;
}

export interface PracticeSaveDto {
  attempt: StudentAttemptDto;
  state: MisconceptionStateDto;
  masteredNow: boolean;
  previousMemoryCorrected: boolean;
}

export interface DemoJobDto {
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

export interface RememberDto {
  query: string;
  contextText: string;
  empty: boolean;
  memories: Array<{
    id: number;
    text: string;
    kind: string;
    status: string;
    learned_at?: string | null;
    said_at?: string | null;
  }>;
  total: number;
  states: MisconceptionStateDto[];
}

export interface TeacherDashboardDto {
  batchCode: string;
  batchName: string;
  batchSize: number;
  activeDemoStudents: number;
  totalEvents: number;
  clusters: Array<{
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
  }>;
  batchBriefing: string;
  syllabusHighlights: string[];
}

export interface ClassPlanDto {
  summary: string;
  activities: Array<{
    title: string;
    targetGroup: string;
    durationMinutes: number;
    steps: string;
  }>;
  usedFallback: boolean;
  batchBriefingUsed: string;
}

const SESSION_TOKEN_KEY = "smriti_demo_session_token";

function getStoredSessionToken(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
    }
  } catch {
    // Ignore storage restriction in private/locked contexts
  }
}

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getStoredSessionToken();
  const res = await fetch(path, {
    ...opts,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers as Record<string, string> | undefined),
    },
  });

  if (res.status === 401) {
    setStoredSessionToken(null);
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!res.ok) {
    throw new Error(
      typeof payload.error === "string" && payload.error.trim()
        ? payload.error
        : "Request failed. Please try again.",
    );
  }

  return payload as T;
}

export const api = {
  getDemoAccounts: () =>
    request<{ accounts: DemoAccountSummary[] }>("/api/auth/demo-accounts"),
  getCurrentUser: () =>
    request<{ user: DemoAccountSummary; demoMode?: boolean }>("/api/auth/me"),
  loginDemo: async (accountId: string) => {
    const res = await request<{
      user: DemoAccountSummary;
      sessionToken?: string;
    }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ accountId }),
    });
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken);
    } else {
      setStoredSessionToken(null);
    }
    return { user: res.user };
  },
  logout: async () => {
    try {
      return await request<{ signedOut: boolean }>("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      setStoredSessionToken(null);
    }
  },
  getStudentOverview: (lang: LanguageCode = "en") =>
    request<StudentOverviewDto>(`/api/student/overview?lang=${lang}`),
  startPractice: (params: {
    topic: string;
    lang: LanguageCode;
    excludeQuestionIds?: string[];
    resetRotation?: boolean;
  }) =>
    request<PracticeStartDto>("/api/practice/start", {
      method: "POST",
      body: JSON.stringify(params),
    }),
  submitPractice: (params: {
    questionId: string;
    selectedOptionId: string;
    reasoning: string;
    lang: LanguageCode;
    deferSave?: boolean;
  }) =>
    request<PracticeSubmitDto>("/api/practice/submit", {
      method: "POST",
      body: JSON.stringify(params),
    }),
  savePracticeAttempt: (params: {
    questionId: string;
    selectedOptionId: string;
    reasoning: string;
    lang: LanguageCode;
    misconceptionId?: string;
    misconceptionLabel?: string;
  }) =>
    request<PracticeSaveDto>("/api/practice/save", {
      method: "POST",
      body: JSON.stringify(params),
    }),
  getRememberPage: (q?: string) =>
    request<RememberDto>(
      `/api/student/remember${q ? `?q=${encodeURIComponent(q)}` : ""}`,
    ),
  correctMemory: (id: number, text: string) =>
    request<{ id: number; corrected: boolean }>(`/api/student/memories/${id}/correct`, {
      method: "POST",
      body: JSON.stringify({ text }),
    }),
  forgetMe: () =>
    request<{ forgotten: boolean; removedBatchEvents: number }>(
      "/api/student/forget",
      { method: "POST" },
    ),
  getTeacherDashboard: (lang: LanguageCode) =>
    request<TeacherDashboardDto>(`/api/teacher/dashboard?lang=${lang}`),
  generateTeacherPlan: (lang: LanguageCode) =>
    request<ClassPlanDto>("/api/teacher/plan", {
      method: "POST",
      body: JSON.stringify({ lang }),
    }),
  uploadSyllabus: (params: { filename: string; content: string }) =>
    request<{ source: { id: string; status: string } }>("/api/teacher/syllabus", {
      method: "POST",
      body: JSON.stringify(params),
    }),
  getDemoStatus: () =>
    request<{ demoMode: boolean; job: DemoJobDto }>("/api/demo/status"),
  seedDemo: () =>
    request<{ accepted: boolean; job: DemoJobDto }>("/api/demo/seed", {
      method: "POST",
    }),
  resetDemo: () =>
    request<{ accepted: boolean; job: DemoJobDto }>("/api/demo/reset", {
      method: "POST",
    }),
  resetAarav: () =>
    request<{
      reset: boolean;
      studentId: string;
      studentCode: string;
      removedBatchEvents: number;
    }>("/api/demo/reset-aarav", {
      method: "POST",
    }),
  addStudentNote: (text: string) =>
    request<{ source: { id: string; status: string; title: string } }>(
      "/api/student/memories",
      {
        method: "POST",
        body: JSON.stringify({ text }),
      },
    ),
  waitForSource: (sourceId: string) =>
    request<{ source: { id: string; status: string; error?: string | null } }>(
      "/api/sources/wait",
      {
        method: "POST",
        body: JSON.stringify({ sourceId }),
      },
    ),
  runSelfTest: () =>
    request<{
      verdict: string;
      runId: string;
      results: Array<{
        id: string;
        name: string;
        status: "PASS" | "FAIL" | "NOT RUN";
        evidence: string;
      }>;
      timings: Record<string, number>;
      usage: Record<string, unknown> | null;
      spacesBefore: string[];
      cleanedSpaces: string[];
      spacesAfter: string[];
    }>("/api/selftest"),
};
