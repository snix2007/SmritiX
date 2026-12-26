import type { LanguageCode, SeedQuestion } from "../../data/questionBank";

export interface DemoAccountSummary {
  id: string;
  studentCode?: string;
  name: string;
  role: "student" | "teacher";
  batchCode: string;
  batchName: string;
  examTrack: string;
  authorizedTracks?: string[];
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
  departmentCode: string;
  departmentName: string;
  batchSize: number;
  activeDemoStudents: number;
  totalEvents: number;
  departmentStudents: Array<{
    id: string;
    studentCode: string;
    name: string;
    examTrack: string;
    activeEvents: number;
  }>;
  syllabi: Array<{
    id: string;
    filename: string;
    contentExcerpt: string;
    createdAt: string;
  }>;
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

export interface StorageStatusDto {
  configured: boolean;
  connected: boolean;
  mode: "connected" | "unconfigured" | "schema_missing" | "empty" | "error";
  notice: string | null;
  counts?: {
    examTracks: number;
    accounts: number;
    accountTracks: number;
    topics: number;
    questions: number;
    questionBanks: number;
  };
  errorCode?: string | null;
}

export interface QuestionBankSummaryDto {
  id: string;
  title: string;
  trackCode: string;
  topicId: string;
  uploadedBy: string;
  sourceType: "pdf" | "text";
  sourceFilename: string | null;
  status: "draft" | "published" | "archived";
  questionCount: number;
  createdAt: string;
  publishedAt: string | null;
}

export interface BankDraftQuestionDto {
  id: string;
  bankId: string;
  trackCode: string;
  topicId: string;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
  status: "draft" | "published" | "archived";
  sourceNumber?: string;
  pageNumber?: number;
  hasDiagram?: boolean;
  diagramDescription?: string;
  diagramVerified?: boolean;
  confidence?: "high" | "medium" | "low";
  notes?: string;
  reviewFlags: string[];
}

export interface PageCoverageSummaryDto {
  pageNumber: number;
  foundCount: number;
  questionNumbers: string[];
  hasDiagrams: boolean;
}

export interface CoverageReportDto {
  extractedCount: number;
  expectedTotal: number | null;
  detectedNumbers: string[];
  missingNumbers: number[];
  duplicateNumbers: number[];
  diagramCount: number;
  unverifiedDiagramCount: number;
  lowConfidenceCount: number;
  pageSummaries: PageCoverageSummaryDto[];
  warnings: string[];
}

export interface TopicOptionDto {
  id: string;
  subject: string;
  subjectBn: string;
  topicEn: string;
  topicBn: string;
  examTag: string;
  accentKey: "maths" | "physics" | "chemistry";
}

export interface QuestionBankListResponseDto {
  trackCode: string;
  trackLabel: string;
  storageStatus: StorageStatusDto;
  visionAvailable?: boolean;
  banks: QuestionBankSummaryDto[];
  topics: TopicOptionDto[];
}

export interface ExtractBankResponseDto {
  persisted: boolean;
  extractionMethod?: "text" | "vision" | "hybrid-vision";
  storageStatus: StorageStatusDto;
  trackCode: string;
  trackLabel: string;
  extractedChars: number;
  warnings: string[];
  coverage?: CoverageReportDto;
  bank: QuestionBankSummaryDto;
  questions: BankDraftQuestionDto[];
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

export class ApiError extends Error {
  code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const token = getStoredSessionToken();
  const isFormData = typeof FormData !== "undefined" && opts.body instanceof FormData;
  const res = await fetch(path, {
    ...opts,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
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
    throw new ApiError(
      typeof payload.error === "string" && payload.error.trim()
        ? payload.error
        : "Request failed. Please try again.",
      typeof payload.code === "string" ? payload.code : undefined,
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
  signup: async (params: {
    name: string;
    email: string;
    password: string;
    role: "student" | "teacher";
    track: string;
    securityQuestion: string;
    securityAnswer: string;
    keepSignedIn: boolean;
  }) => {
    const res = await request<{
      user: DemoAccountSummary;
      sessionToken?: string;
    }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(params),
    });
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken);
    } else {
      setStoredSessionToken(null);
    }
    return { user: res.user };
  },
  verifySecurityAnswer: (params: {
    email: string;
    securityQuestion: string;
    securityAnswer: string;
  }) =>
    request<{ verified: boolean; resetToken: string }>(
      "/api/auth/verify-security-answer",
      {
        method: "POST",
        body: JSON.stringify(params),
      },
    ),
  resetPassword: (params: {
    email: string;
    resetToken: string;
    newPassword: string;
  }) =>
    request<{ updated: boolean }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify(params),
    }),
  loginWithPassword: async (params: {
    email: string;
    password: string;
    keepSignedIn: boolean;
  }) => {
    const res = await request<{
      user: DemoAccountSummary;
      sessionToken?: string;
    }>("/api/auth/login-password", {
      method: "POST",
      body: JSON.stringify(params),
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
  seedStorage: () =>
    request<{
      seeded: boolean;
      result: {
        examTracks: number;
        accounts: number;
        accountTracks: number;
        topics: number;
        questions: number;
      };
      storageStatus: StorageStatusDto;
    }>("/api/teacher/storage/seed", { method: "POST" }),
  getQuestionBanks: () =>
    request<QuestionBankListResponseDto>("/api/teacher/question-banks"),
  getQuestionBankDetail: (bankId: string) =>
    request<{
      bank: QuestionBankSummaryDto;
      questions: BankDraftQuestionDto[];
      coverage?: CoverageReportDto;
    }>(`/api/teacher/question-banks/${encodeURIComponent(bankId)}`),
  uploadQuestionBankFiles: (
    files: File[],
    onUploadProgress?: (percent: number) => void,
    signal?: AbortSignal,
  ) => {
    const form = new FormData();
    for (const file of files) {
      form.append("files", file);
    }
    return new Promise<{
      uploads: Array<{
        uploadId: string;
        filename: string;
        size: number;
        mimeType: string;
      }>;
    }>((resolve, reject) => {
      if (signal?.aborted) {
        reject(new ApiError("Upload cancelled.", "ABORTED"));
        return;
      }

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/teacher/question-banks/uploads", true);
      xhr.withCredentials = true;
      const token = getStoredSessionToken();
      if (token) {
        xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      }

      const onAbort = () => {
        xhr.abort();
      };
      if (signal) {
        signal.addEventListener("abort", onAbort, { once: true });
      }
      const cleanup = () => {
        if (signal) {
          signal.removeEventListener("abort", onAbort);
        }
      };

      if (onUploadProgress) {
        onUploadProgress(0);
        xhr.upload.addEventListener("progress", (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            const pct = Math.min(100, Math.max(0, Math.round((evt.loaded / evt.total) * 100)));
            onUploadProgress(pct);
          }
        });
      }

      xhr.addEventListener("load", () => {
        cleanup();
        if (xhr.status === 401) {
          setStoredSessionToken(null);
        }
        let payload: Record<string, unknown> = {};
        try {
          payload = JSON.parse(xhr.responseText || "{}") as Record<string, unknown>;
        } catch {
          payload = {};
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          onUploadProgress?.(100);
          resolve(
            payload as {
              uploads: Array<{
                uploadId: string;
                filename: string;
                size: number;
                mimeType: string;
              }>;
            },
          );
          return;
        }
        reject(
          new ApiError(
            typeof payload.error === "string" && payload.error.trim()
              ? payload.error
              : "Upload failed. Please try again.",
            typeof payload.code === "string" ? payload.code : undefined,
          ),
        );
      });

      xhr.addEventListener("error", () => {
        cleanup();
        reject(new ApiError("Couldn't upload file. Check your internet and try again."));
      });

      xhr.addEventListener("abort", () => {
        cleanup();
        reject(new ApiError("Upload cancelled.", "ABORTED"));
      });

      xhr.send(form);
    });
  },
  deleteStagedQuestionBankUpload: (uploadId: string) =>
    request<{ ok: boolean }>(
      `/api/teacher/question-banks/uploads/${encodeURIComponent(uploadId)}`,
      { method: "DELETE" },
    ),
  extractQuestionBank: (
    params: {
      title: string;
      topicId: string;
      text?: string;
      files?: File[];
      uploadIds?: string[];
      scanMode?: "auto" | "vision" | "text";
      expectedTotal?: number | null;
      pageRangeHint?: string;
      appendToBankId?: string;
    },
    onUploadProgress?: (percent: number) => void,
  ) => {
    if (params.files && params.files.length > 0 && (!params.uploadIds || params.uploadIds.length === 0)) {
      const form = new FormData();
      form.append("title", params.title);
      form.append("topicId", params.topicId);
      if (params.text) form.append("text", params.text);
      if (params.scanMode) form.append("scanMode", params.scanMode);
      if (params.expectedTotal) form.append("expectedTotal", String(params.expectedTotal));
      if (params.pageRangeHint) form.append("pageRangeHint", params.pageRangeHint);
      if (params.appendToBankId) form.append("appendToBankId", params.appendToBankId);
      for (const file of params.files) {
        form.append("files", file);
      }

      return new Promise<ExtractBankResponseDto>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/teacher/question-banks/extract", true);
        xhr.withCredentials = true;
        const token = getStoredSessionToken();
        if (token) {
          xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        }

        if (onUploadProgress) {
          onUploadProgress(0);
          xhr.upload.addEventListener("progress", (evt) => {
            if (evt.lengthComputable && evt.total > 0) {
              const pct = Math.min(100, Math.max(0, Math.round((evt.loaded / evt.total) * 100)));
              onUploadProgress(pct);
            }
          });
          xhr.upload.addEventListener("load", () => {
            onUploadProgress(100);
          });
        }

        xhr.addEventListener("load", () => {
          if (xhr.status === 401) {
            setStoredSessionToken(null);
          }
          let payload: Record<string, unknown> = {};
          try {
            payload = JSON.parse(xhr.responseText || "{}") as Record<string, unknown>;
          } catch {
            payload = {};
          }
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(payload as unknown as ExtractBankResponseDto);
            return;
          }
          reject(
            new ApiError(
              typeof payload.error === "string" && payload.error.trim()
                ? payload.error
                : "Upload failed. Please try again.",
              typeof payload.code === "string" ? payload.code : undefined,
            ),
          );
        });

        xhr.addEventListener("error", () => {
          reject(new ApiError("Couldn't upload file. Check your internet and try again."));
        });

        xhr.addEventListener("abort", () => {
          reject(new ApiError("Upload cancelled.", "ABORTED"));
        });

        xhr.send(form);
      });
    }
    return request<ExtractBankResponseDto>("/api/teacher/question-banks/extract", {
      method: "POST",
      body: JSON.stringify({
        title: params.title,
        topicId: params.topicId,
        text: params.text || "",
        uploadIds: params.uploadIds && params.uploadIds.length > 0 ? params.uploadIds : undefined,
        scanMode: params.scanMode || "auto",
        expectedTotal: params.expectedTotal || undefined,
        pageRangeHint: params.pageRangeHint || undefined,
        appendToBankId: params.appendToBankId || undefined,
      }),
    });
  },
  updateQuestionBank: (
    bankId: string,
    params: {
      title?: string;
      topicId?: string;
      questions: Array<{
        id?: string;
        prompt: string;
        options: Array<{ id: string; text: string }>;
        correctOptionId: string;
        explanation?: string;
        sourceNumber?: string;
        pageNumber?: number;
        hasDiagram?: boolean;
        diagramDescription?: string;
        diagramVerified?: boolean;
        confidence?: "high" | "medium" | "low";
        notes?: string;
      }>;
    },
  ) =>
    request<{
      bank: QuestionBankSummaryDto;
      questions: BankDraftQuestionDto[];
      coverage?: CoverageReportDto;
    }>(`/api/teacher/question-banks/${encodeURIComponent(bankId)}`, {
      method: "PUT",
      body: JSON.stringify(params),
    }),
  publishQuestionBank: (bankId: string) =>
    request<{
      bank: QuestionBankSummaryDto;
      publishedCount: number;
      trackLabel: string;
    }>(`/api/teacher/question-banks/${encodeURIComponent(bankId)}/publish`, {
      method: "POST",
    }),
  deleteQuestionBank: (bankId: string) =>
    request<{ deleted: boolean }>(
      `/api/teacher/question-banks/${encodeURIComponent(bankId)}`,
      { method: "DELETE" },
    ),
  askAssistant: (params: {
    message: string;
    lang: "en" | "bn";
    history?: Array<{ role: "user" | "assistant"; text: string }>;
  }) =>
    request<{ reply: string; generatedAtIst: string }>("/api/assistant/ask", {
      method: "POST",
      body: JSON.stringify(params),
    }),
};
