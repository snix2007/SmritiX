import crypto from "node:crypto";
import { createClient, type RealtimeChannel, type SupabaseClient } from "@supabase/supabase-js";
import {
  SEED_QUESTIONS,
  TOPICS_CATALOG,
  type QuestionOption,
  type SeedQuestion,
} from "../../../data/questionBank.ts";
import {
  DEFAULT_BATCH_CODE,
  DEMO_ACCOUNTS,
  EXAM_TRACKS,
  hashPassword,
  verifyPassword,
  type DemoAccount,
  type UserRole,
} from "../roster.ts";

export type BankStatus = "draft" | "published" | "archived";
export type BankSourceType = "pdf" | "text";

export interface TopicRecord {
  id: string;
  subject: string;
  subjectBn: string;
  topicEn: string;
  topicBn: string;
  examTag: string;
  accentKey: "maths" | "physics" | "chemistry";
}

export interface QuestionBankRecord {
  id: string;
  title: string;
  trackCode: string;
  topicId: string;
  uploadedBy: string;
  sourceType: BankSourceType;
  sourceFilename: string | null;
  status: BankStatus;
  questionCount: number;
  createdAt: string;
  publishedAt: string | null;
}

export interface QuestionTrackingMeta {
  sourceNumber?: string;
  pageNumber?: number;
  hasDiagram?: boolean;
  diagramDescription?: string;
  diagramVerified?: boolean;
  confidence?: "high" | "medium" | "low";
  notes?: string;
}

export interface DraftQuestionInput extends QuestionTrackingMeta {
  id?: string;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation?: string;
  topicId?: string;
  reviewFlags?: string[];
}

export interface StoredBankQuestion extends Required<QuestionTrackingMeta> {
  id: string;
  bankId: string;
  trackCode: string;
  topicId: string;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionId: string;
  explanation: string;
  status: BankStatus;
  reviewFlags: string[];
}

export interface StorageStatus {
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

export interface SeedResult {
  examTracks: number;
  accounts: number;
  accountTracks: number;
  topics: number;
  questions: number;
}

export interface LiveChangeEvent {
  scope: "accounts" | "topics" | "question_banks" | "questions" | "syllabi" | "all";
  event: string;
  ts: string;
}

export class StorageError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "STORAGE_ERROR") {
    super(message);
    this.name = "StorageError";
    this.status = status;
    this.code = code;
  }
}

const META_PREFIX = "__meta__:";

function encodeReviewFlagsWithMeta(
  flags: string[],
  meta: QuestionTrackingMeta,
): string[] {
  const cleanFlags = flags.filter((f) => typeof f === "string" && !f.startsWith(META_PREFIX));
  const payload: QuestionTrackingMeta = {
    sourceNumber: meta.sourceNumber || "",
    pageNumber: meta.pageNumber && meta.pageNumber >= 1 ? Math.floor(meta.pageNumber) : 1,
    hasDiagram: Boolean(meta.hasDiagram),
    diagramDescription: (meta.diagramDescription || "").trim(),
    diagramVerified: Boolean(meta.diagramVerified),
    confidence:
      meta.confidence === "high" || meta.confidence === "low" ? meta.confidence : "medium",
    notes: (meta.notes || "").trim(),
  };
  return [`${META_PREFIX}${JSON.stringify(payload)}`, ...cleanFlags];
}

function decodeReviewFlagsAndMeta(raw: unknown): {
  flags: string[];
  meta: Required<QuestionTrackingMeta>;
} {
  const list: unknown[] = Array.isArray(raw) ? raw : [];
  const flags: string[] = [];
  let meta: Required<QuestionTrackingMeta> = {
    sourceNumber: "",
    pageNumber: 1,
    hasDiagram: false,
    diagramDescription: "",
    diagramVerified: false,
    confidence: "medium",
    notes: "",
  };

  for (const item of list) {
    if (typeof item !== "string") continue;
    if (item.startsWith(META_PREFIX)) {
      try {
        const parsed = JSON.parse(item.slice(META_PREFIX.length)) as Partial<QuestionTrackingMeta>;
        meta = {
          sourceNumber: typeof parsed.sourceNumber === "string" ? parsed.sourceNumber : "",
          pageNumber:
            typeof parsed.pageNumber === "number" && parsed.pageNumber >= 1
              ? Math.floor(parsed.pageNumber)
              : 1,
          hasDiagram: Boolean(parsed.hasDiagram),
          diagramDescription:
            typeof parsed.diagramDescription === "string" ? parsed.diagramDescription : "",
          diagramVerified: Boolean(parsed.diagramVerified),
          confidence:
            parsed.confidence === "high" || parsed.confidence === "low"
              ? parsed.confidence
              : "medium",
          notes: typeof parsed.notes === "string" ? parsed.notes : "",
        };
      } catch {
        // Ignore malformed metadata entry
      }
    } else {
      flags.push(item);
    }
  }

  return { flags, meta };
}

let cachedClient: SupabaseClient | null = null;
let cachedKeyFingerprint = "";
let realtimeChannel: RealtimeChannel | null = null;
let realtimeSubscribedFingerprint = "";
const changeListeners = new Set<(evt: LiveChangeEvent) => void>();

export function notifyStorageChanged(
  scope: LiveChangeEvent["scope"],
  event = "UPDATE",
): void {
  const payload: LiveChangeEvent = {
    scope,
    event,
    ts: new Date().toISOString(),
  };
  for (const listener of changeListeners) {
    try {
      listener(payload);
    } catch {
      // Ignore closed listener
    }
  }
}

export function subscribeStorageChanges(
  listener: (evt: LiveChangeEvent) => void,
): () => void {
  changeListeners.add(listener);
  ensureRealtimeBridge();
  return () => {
    changeListeners.delete(listener);
  };
}

function getRemoteCredentials(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim() || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  if (!url || !serviceKey) {
    return null;
  }
  return { url, serviceKey };
}

export function isStorageConfigured(): boolean {
  return getRemoteCredentials() !== null;
}

function getDbClient(): SupabaseClient | null {
  const creds = getRemoteCredentials();
  if (!creds) {
    return null;
  }
  const fingerprint = crypto
    .createHash("sha256")
    .update(`${creds.url}|${creds.serviceKey}`)
    .digest("hex")
    .slice(0, 16);

  if (!cachedClient || cachedKeyFingerprint !== fingerprint) {
    if (realtimeChannel && cachedClient) {
      void cachedClient.removeChannel(realtimeChannel);
      realtimeChannel = null;
      realtimeSubscribedFingerprint = "";
    }
    cachedClient = createClient(creds.url, creds.serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (input, init) =>
          fetch(input, { ...init, cache: "no-store" }),
      },
    });
    cachedKeyFingerprint = fingerprint;
  }
  return cachedClient;
}

function ensureRealtimeBridge(): void {
  const db = getDbClient();
  if (!db || realtimeSubscribedFingerprint === cachedKeyFingerprint) {
    return;
  }
  realtimeSubscribedFingerprint = cachedKeyFingerprint;

  const mapTableToScope = (table: string): LiveChangeEvent["scope"] => {
    if (table === "accounts" || table === "account_tracks" || table === "exam_tracks") {
      return "accounts";
    }
    if (table === "topics") return "topics";
    if (table === "question_banks") return "question_banks";
    if (table === "questions") return "questions";
    if (table === "syllabi") return "syllabi";
    return "all";
  };

  const tables = [
    "exam_tracks",
    "accounts",
    "account_tracks",
    "topics",
    "question_banks",
    "questions",
    "syllabi",
  ];

  let channel = db.channel("smritix-live-sync");
  for (const tbl of tables) {
    channel = channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: tbl },
      (payload) => {
        notifyStorageChanged(mapTableToScope(tbl), payload.eventType || "CHANGE");
      },
    );
  }
  realtimeChannel = channel.subscribe();
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code || "").toUpperCase();
  const msg = (error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("does not exist") ||
    msg.includes("could not find the table")
  );
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null,
  columnName: string,
): boolean {
  if (!error) return false;
  const code = (error.code || "").toUpperCase();
  const msg = (error.message || "").toLowerCase();
  const col = columnName.toLowerCase();
  return (
    (code === "42703" || code === "PGRST204") &&
    (msg.includes(col) || code === "42703")
  ) || (msg.includes(col) && (msg.includes("column") || msg.includes("schema cache")));
}

const SAFE_ACCOUNT_COLUMNS =
  "id, student_code, name, email, role, batch_code, batch_name, exam_track_label";

const TRACK_REGISTRATION_META: Record<string, { batchName: string; examTrackLabel: string }> = {
  MADHYAMIK: { batchName: "Madhyamik 2027 · Batch A", examTrackLabel: "Madhyamik" },
  HS: { batchName: "HS (Class 12)", examTrackLabel: "HS (12th)" },
  WBJEE: { batchName: "WBJEE Track", examTrackLabel: "WBJEE" },
  JEE: { batchName: "JEE Track", examTrackLabel: "JEE" },
  NEET: { batchName: "NEET Track", examTrackLabel: "NEET" },
};

export async function getStorageStatus(): Promise<StorageStatus> {
  const db = getDbClient();
  if (!db) {
    return {
      configured: false,
      connected: false,
      mode: "unconfigured",
      notice:
        "Shared storage is not connected yet. Question banks can be previewed, and saving will turn on after setup.",
    };
  }
  try {
    const [tracksRes, accountsRes, accountTracksRes, topicsRes, questionsRes, banksRes] =
      await Promise.all([
        db.from("exam_tracks").select("code", { count: "exact", head: true }),
        db.from("accounts").select("id", { count: "exact", head: true }),
        db.from("account_tracks").select("account_id", { count: "exact", head: true }),
        db.from("topics").select("id", { count: "exact", head: true }),
        db.from("questions").select("id", { count: "exact", head: true }),
        db.from("question_banks").select("id", { count: "exact", head: true }),
      ]);

    const firstErr =
      tracksRes.error ||
      accountsRes.error ||
      accountTracksRes.error ||
      topicsRes.error ||
      questionsRes.error ||
      banksRes.error;

    if (firstErr) {
      let effectiveErr = firstErr;
      if (!effectiveErr.code && !effectiveErr.message) {
        const probe = await db.from("exam_tracks").select("code").limit(1);
        if (probe.error) {
          effectiveErr = probe.error;
        }
      }
      if (isMissingTableError(effectiveErr)) {
        return {
          configured: true,
          connected: false,
          mode: "schema_missing",
          errorCode: effectiveErr.code || "SCHEMA_MISSING",
          notice:
            "Shared storage is connected, but the required tables are not created yet. Run the migration SQL once, then refresh.",
        };
      }
      const rawMsg = (effectiveErr.message || "").toLowerCase();
      let sanitizedCode = effectiveErr.code || "";
      if (!sanitizedCode) {
        if (rawMsg.includes("invalid api key") || rawMsg.includes("jwt") || rawMsg.includes("unauthorized") || rawMsg.includes("401")) {
          sanitizedCode = "AUTH_KEY_INVALID";
        } else if (rawMsg.includes("invalid url") || rawMsg.includes("failed to parse url")) {
          sanitizedCode = "INVALID_URL";
        } else if (rawMsg.includes("fetch failed") || rawMsg.includes("enotfound") || rawMsg.includes("econnrefused") || rawMsg.includes("timeout")) {
          sanitizedCode = "NETWORK_UNREACHABLE";
        } else if (rawMsg.includes("permission denied") || rawMsg.includes("row-level security") || rawMsg.includes("403")) {
          sanitizedCode = "PERMISSION_DENIED";
        } else if (rawMsg.includes("schema cache") || rawMsg.includes("relation")) {
          sanitizedCode = "SCHEMA_MISSING";
        } else {
          sanitizedCode = "QUERY_FAILED";
        }
      }
      return {
        configured: true,
        connected: false,
        mode: sanitizedCode === "SCHEMA_MISSING" ? "schema_missing" : "error",
        errorCode: sanitizedCode,
        notice:
          sanitizedCode === "AUTH_KEY_INVALID"
            ? "Shared storage rejected the server key. Check the configured connection key."
            : sanitizedCode === "INVALID_URL"
              ? "Shared storage address looks invalid. Verify it starts with https://."
              : sanitizedCode === "NETWORK_UNREACHABLE"
                ? "Could not reach shared storage over the network. Verify the project address and status."
                : sanitizedCode === "PERMISSION_DENIED"
                  ? "Shared storage blocked access. Verify the server key has access permissions."
                  : sanitizedCode === "SCHEMA_MISSING"
                    ? "Shared storage is connected, but the required tables are not created yet. Run the migration SQL once, then refresh."
                    : "Shared storage could not be queried right now. Verify connection settings and permissions.",
      };
    }

    const counts = {
      examTracks: tracksRes.count ?? 0,
      accounts: accountsRes.count ?? 0,
      accountTracks: accountTracksRes.count ?? 0,
      topics: topicsRes.count ?? 0,
      questions: questionsRes.count ?? 0,
      questionBanks: banksRes.count ?? 0,
    };

    if (counts.examTracks === 0 || counts.accounts === 0 || counts.topics === 0) {
      return {
        configured: true,
        connected: false,
        mode: "empty",
        counts,
        notice:
          "Tables are ready, and initial demo data has not been copied yet. Click 'Migrate data' to populate safely without overwriting existing records.",
      };
    }

    ensureRealtimeBridge();

    return {
      configured: true,
      connected: true,
      mode: "connected",
      counts,
      notice: null,
    };
  } catch {
    return {
      configured: true,
      connected: false,
      mode: "error",
      notice: "Could not reach shared storage right now. Check the connection and try again.",
    };
  }
}

export async function seedRelationalDatabase(): Promise<SeedResult> {
  const db = requireDbClient();

  const trackRows = EXAM_TRACKS.map((t) => ({
    code: t.code,
    label_en: t.labelEn,
    label_bn: t.labelBn,
    is_shared: t.isShared,
  }));
  const { error: trackErr } = await db
    .from("exam_tracks")
    .upsert(trackRows, { onConflict: "code", ignoreDuplicates: true });
  if (trackErr) {
    throw new StorageError(
      isMissingTableError(trackErr)
        ? "Run the migration SQL first to create the tables."
        : "Could not copy exam tracks right now.",
      isMissingTableError(trackErr) ? 409 : 500,
      trackErr.code || "SEED_TRACKS_FAILED",
    );
  }

  const accountRows = DEMO_ACCOUNTS.map((a) => ({
    id: a.id,
    student_code: a.studentCode || null,
    name: a.name,
    email: a.email,
    role: a.role,
    batch_code: a.batchCode,
    batch_name: a.batchName,
    exam_track_label: a.examTrack,
  }));
  const { error: accErr } = await db
    .from("accounts")
    .upsert(accountRows, { onConflict: "id", ignoreDuplicates: true });
  if (accErr) {
    throw new StorageError("Could not copy accounts right now.", 500, "SEED_ACCOUNTS_FAILED");
  }

  const accountTrackRows = DEMO_ACCOUNTS.flatMap((a) =>
    a.authorizedTracks.map((trackCode) => ({
      account_id: a.id,
      track_code: trackCode,
    })),
  );
  const { error: atErr } = await db
    .from("account_tracks")
    .upsert(accountTrackRows, {
      onConflict: "account_id,track_code",
      ignoreDuplicates: true,
    });
  if (atErr) {
    throw new StorageError(
      "Could not copy account track mappings right now.",
      500,
      "SEED_ACCOUNT_TRACKS_FAILED",
    );
  }

  const topicRows = TOPICS_CATALOG.map((t) => ({
    id: t.id,
    subject: t.subject,
    subject_bn: t.subjectBn,
    topic_en: t.topicEn,
    topic_bn: t.topicBn,
    exam_tag: t.examTag,
    accent_key: t.accentKey,
  }));
  const { error: topErr } = await db
    .from("topics")
    .upsert(topicRows, { onConflict: "id", ignoreDuplicates: true });
  if (topErr) {
    throw new StorageError("Could not copy topics right now.", 500, "SEED_TOPICS_FAILED");
  }

  const questionRows = SEED_QUESTIONS.map((q) => ({
    id: q.id,
    bank_id: null,
    track_code: "BASE",
    topic_id: q.topic,
    subject: q.subject,
    subject_bn: q.subjectBn,
    topic: q.topic,
    topic_bn: q.topicBn,
    exam_tag: q.examTag,
    target_misconception_id: q.targetMisconceptionId,
    misconception_label_en: q.misconceptionLabelEn,
    misconception_label_bn: q.misconceptionLabelBn,
    prompt_en: q.promptEn,
    prompt_bn: q.promptBn,
    options_json: q.options,
    correct_option_id: q.correctOptionId,
    correct_answer_text: q.correctAnswerText,
    explanation_en: q.explanationEn,
    explanation_bn: q.explanationBn,
    is_syllabus_fresh: Boolean(q.isSyllabusFresh),
    status: "published",
    review_flags_json: [],
  }));
  const { error: qErr } = await db
    .from("questions")
    .upsert(questionRows, { onConflict: "id", ignoreDuplicates: true });
  if (qErr) {
    throw new StorageError(
      "Could not copy shared foundation questions right now.",
      500,
      "SEED_QUESTIONS_FAILED",
    );
  }

  notifyStorageChanged("all", "SEED");

  return {
    examTracks: trackRows.length,
    accounts: accountRows.length,
    accountTracks: accountTrackRows.length,
    topics: topicRows.length,
    questions: questionRows.length,
  };
}

export function requireDbClient(): SupabaseClient {
  const db = getDbClient();
  if (!db) {
    throw new StorageError(
      "Shared storage is not connected yet. Finish setup to save or publish question banks.",
      503,
      "STORAGE_NOT_CONFIGURED",
    );
  }
  return db;
}

const DEFAULT_TOPICS: TopicRecord[] = TOPICS_CATALOG.map((t) => ({
  id: t.id,
  subject: t.subject,
  subjectBn: t.subjectBn,
  topicEn: t.topicEn,
  topicBn: t.topicBn,
  examTag: t.examTag,
  accentKey: t.accentKey,
}));

export function getDefaultTrackLabel(code: string): string {
  const match = EXAM_TRACKS.find((t) => t.code === code.toUpperCase());
  return match ? match.labelEn : code;
}

function mapAccountRow(
  row: {
    id: string;
    student_code: string | null;
    name: string;
    email: string;
    role: "student" | "teacher";
    batch_code: string;
    batch_name: string;
    exam_track_label: string;
  },
  trackCodes: string[],
): DemoAccount {
  return {
    id: row.id,
    studentCode: row.student_code || undefined,
    name: row.name,
    email: row.email,
    role: row.role,
    batchCode: row.batch_code,
    batchName: row.batch_name,
    examTrack: row.exam_track_label,
    authorizedTracks: trackCodes,
  };
}

function mapQuestionRowToSeed(row: {
  id: string;
  track_code: string;
  topic_id: string;
  subject: string;
  subject_bn: string;
  topic: string;
  topic_bn: string;
  exam_tag: string;
  target_misconception_id: string;
  misconception_label_en: string;
  misconception_label_bn: string;
  prompt_en: string;
  prompt_bn: string;
  options_json: unknown;
  correct_option_id: string;
  correct_answer_text: string;
  explanation_en: string;
  explanation_bn: string;
  is_syllabus_fresh: boolean;
}): SeedQuestion {
  const rawOptions: unknown[] = Array.isArray(row.options_json) ? row.options_json : [];
  const options: QuestionOption[] = rawOptions
    .filter((o: unknown): o is Record<string, unknown> => Boolean(o && typeof o === "object"))
    .map((o: Record<string, unknown>, idx: number) => ({
      id: typeof o.id === "string" && o.id.trim() ? o.id.trim() : String.fromCharCode(97 + idx),
      textEn: typeof o.textEn === "string" ? o.textEn : typeof o.text === "string" ? o.text : "",
      textBn: typeof o.textBn === "string" ? o.textBn : typeof o.text === "string" ? o.text : "",
      likelyMisconceptionId:
        typeof o.likelyMisconceptionId === "string" ? o.likelyMisconceptionId : undefined,
    }));

  return {
    id: row.id,
    question_id: row.id,
    subject: row.subject,
    subjectBn: row.subject_bn,
    topic: row.topic,
    topicBn: row.topic_bn,
    examTag: row.exam_tag,
    targetMisconceptionId: row.target_misconception_id,
    targets_misconception_id: row.target_misconception_id,
    misconceptionLabelEn: row.misconception_label_en,
    misconceptionLabelBn: row.misconception_label_bn,
    promptEn: row.prompt_en,
    promptBn: row.prompt_bn,
    options,
    correctOptionId: row.correct_option_id,
    correctAnswerText: row.correct_answer_text,
    explanationEn: row.explanation_en,
    explanationBn: row.explanation_bn,
    isSyllabusFresh: row.is_syllabus_fresh,
  };
}

function mapBankRow(row: {
  id: string;
  title: string;
  track_code: string;
  topic_id: string;
  uploaded_by: string;
  source_type: BankSourceType;
  source_filename: string | null;
  status: BankStatus;
  question_count: number;
  created_at: string;
  published_at: string | null;
}): QuestionBankRecord {
  return {
    id: row.id,
    title: row.title,
    trackCode: row.track_code,
    topicId: row.topic_id,
    uploadedBy: row.uploaded_by,
    sourceType: row.source_type,
    sourceFilename: row.source_filename,
    status: row.status,
    questionCount: row.question_count,
    createdAt: row.created_at,
    publishedAt: row.published_at,
  };
}

export async function getAccounts(): Promise<DemoAccount[]> {
  const db = getDbClient();
  if (!db) {
    return DEMO_ACCOUNTS;
  }
  try {
    const [{ data: accountRows, error: accErr }, { data: trackRows, error: trErr }] =
      await Promise.all([
        db.from("accounts").select(SAFE_ACCOUNT_COLUMNS).order("id", { ascending: true }),
        db.from("account_tracks").select("account_id, track_code"),
      ]);
    if (accErr || trErr || !accountRows || accountRows.length === 0) {
      return DEMO_ACCOUNTS;
    }
    const tracksByAccount = new Map<string, string[]>();
    for (const tr of trackRows || []) {
      const list = tracksByAccount.get(tr.account_id) || [];
      list.push(tr.track_code);
      tracksByAccount.set(tr.account_id, list);
    }
    const mapped = accountRows.map((row) =>
      mapAccountRow(row, tracksByAccount.get(row.id) || []),
    );
    return mapped.sort((a, b) => {
      if (a.role !== b.role) return a.role === "student" ? -1 : 1;
      if (a.studentCode && b.studentCode) return a.studentCode.localeCompare(b.studentCode);
      return a.id.localeCompare(b.id);
    });
  } catch {
    return DEMO_ACCOUNTS;
  }
}

export async function getAccountByIdFromStore(id: string): Promise<DemoAccount | null> {
  const cleanId = id.trim();
  if (!cleanId) return null;

  const db = getDbClient();
  if (!db) {
    return DEMO_ACCOUNTS.find((a) => a.id === cleanId) || null;
  }
  try {
    const [{ data: row, error: accErr }, { data: trackRows, error: trErr }] =
      await Promise.all([
        db
          .from("accounts")
          .select(SAFE_ACCOUNT_COLUMNS)
          .eq("id", cleanId)
          .maybeSingle(),
        db.from("account_tracks").select("track_code").eq("account_id", cleanId),
      ]);
    if (accErr || trErr || !row) {
      return DEMO_ACCOUNTS.find((a) => a.id === cleanId) || null;
    }
    const tracks = (trackRows || []).map((t) => t.track_code);
    return mapAccountRow(row, tracks);
  } catch {
    return DEMO_ACCOUNTS.find((a) => a.id === cleanId) || null;
  }
}

export async function createRegisteredAccount(params: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  trackCode: string;
  securityQuestion: string;
  securityAnswer: string;
}): Promise<DemoAccount> {
  const db = requireDbClient();
  const cleanName = params.name.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanTrack = params.trackCode.trim().toUpperCase();
  const cleanQuestion = params.securityQuestion.trim();
  const cleanAnswerNormalized = params.securityAnswer.trim().toLowerCase();
  const trackMeta = TRACK_REGISTRATION_META[cleanTrack];

  if (!trackMeta) {
    throw new StorageError("Please choose a valid exam track.", 400, "INVALID_TRACK");
  }

  // Case-insensitive duplicate check before inserting
  const { data: existing, error: checkErr } = await db
    .from("accounts")
    .select("id")
    .ilike("email", cleanEmail)
    .maybeSingle();

  if (checkErr) {
    if (isMissingTableError(checkErr)) {
      throw new StorageError(
        "Account setup is not finished yet. Please try again shortly.",
        503,
        "SCHEMA_MISSING",
      );
    }
    throw new StorageError(
      "Could not check account details right now. Please try again.",
      500,
      "EMAIL_CHECK_FAILED",
    );
  }

  if (existing) {
    throw new StorageError(
      "An account with this email already exists. Please sign in instead.",
      409,
      "EMAIL_EXISTS",
    );
  }

  const accountId = `${params.role}_${crypto.randomBytes(8).toString("hex")}`;
  const studentCode =
    params.role === "student"
      ? `STU-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
      : null;
  const passwordHash = hashPassword(params.password);
  const securityAnswerHash = hashPassword(cleanAnswerNormalized);

  const { error: insertErr } = await db.from("accounts").insert({
    id: accountId,
    student_code: studentCode,
    name: cleanName,
    email: cleanEmail,
    role: params.role,
    batch_code: DEFAULT_BATCH_CODE,
    batch_name: trackMeta.batchName,
    exam_track_label: trackMeta.examTrackLabel,
    password_hash: passwordHash,
    security_question: cleanQuestion,
    security_answer_hash: securityAnswerHash,
  });

  if (insertErr) {
    if (
      isMissingColumnError(insertErr, "password_hash") ||
      isMissingColumnError(insertErr, "security_question") ||
      isMissingColumnError(insertErr, "security_answer_hash")
    ) {
      throw new StorageError(
        "Account sign-up needs one quick database update first. Please try again shortly.",
        503,
        "SCHEMA_UPDATE_REQUIRED",
      );
    }
    if (insertErr.code === "23505") {
      throw new StorageError(
        "An account with this email already exists. Please sign in instead.",
        409,
        "EMAIL_EXISTS",
      );
    }
    throw new StorageError(
      "Could not create your account right now. Please try again.",
      500,
      "SIGNUP_FAILED",
    );
  }

  const { error: trackErr } = await db.from("account_tracks").insert({
    account_id: accountId,
    track_code: cleanTrack,
  });

  if (trackErr) {
    // Clean up orphaned account row so email isn't locked out
    await db.from("accounts").delete().eq("id", accountId);
    throw new StorageError(
      "Could not assign your exam track right now. Please try again.",
      500,
      "TRACK_ASSIGN_FAILED",
    );
  }

  notifyStorageChanged("accounts", "INSERT");

  return {
    id: accountId,
    studentCode: studentCode || undefined,
    name: cleanName,
    email: cleanEmail,
    role: params.role,
    batchCode: DEFAULT_BATCH_CODE,
    batchName: trackMeta.batchName,
    examTrack: trackMeta.examTrackLabel,
    authorizedTracks: [cleanTrack],
  };
}

export async function authenticateAccountByPassword(params: {
  email: string;
  password: string;
}): Promise<DemoAccount> {
  const db = requireDbClient();
  const cleanEmail = params.email.trim().toLowerCase();

  const { data: row, error } = await db
    .from("accounts")
    .select(`${SAFE_ACCOUNT_COLUMNS}, password_hash`)
    .ilike("email", cleanEmail)
    .maybeSingle();

  if (error) {
    if (isMissingColumnError(error, "password_hash")) {
      throw new StorageError(
        "Account sign-in needs one quick database update first. Please try again shortly.",
        503,
        "SCHEMA_UPDATE_REQUIRED",
      );
    }
    if (isMissingTableError(error)) {
      throw new StorageError(
        "Account setup is not finished yet. Please try again shortly.",
        503,
        "SCHEMA_MISSING",
      );
    }
    throw new StorageError(
      "Could not sign in right now. Please try again.",
      500,
      "LOGIN_FAILED",
    );
  }

  if (!row) {
    throw new StorageError(
      "No account with this email exists. Please create an account.",
      404,
      "ACCOUNT_NOT_FOUND",
    );
  }

  if (!verifyPassword(params.password, row.password_hash)) {
    throw new StorageError(
      "Incorrect password. Try again or use Forgot password below.",
      401,
      "INVALID_PASSWORD",
    );
  }

  const { data: trackRows } = await db
    .from("account_tracks")
    .select("track_code")
    .eq("account_id", row.id);

  const tracks = (trackRows || []).map((t) => t.track_code);
  return mapAccountRow(row, tracks);
}

export async function verifySecurityAnswerForReset(params: {
  email: string;
  securityQuestion: string;
  securityAnswer: string;
}): Promise<{ accountId: string; email: string }> {
  const db = requireDbClient();
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanQuestion = params.securityQuestion.trim();
  const cleanAnswerNormalized = params.securityAnswer.trim().toLowerCase();

  const { data: row, error } = await db
    .from("accounts")
    .select("id, email, security_question, security_answer_hash")
    .ilike("email", cleanEmail)
    .maybeSingle();

  if (error) {
    if (
      isMissingColumnError(error, "security_question") ||
      isMissingColumnError(error, "security_answer_hash")
    ) {
      throw new StorageError(
        "Password reset needs one quick database update first. Please try again shortly.",
        503,
        "SCHEMA_UPDATE_REQUIRED",
      );
    }
    throw new StorageError(
      "Could not check your security answer right now. Please try again.",
      500,
      "RESET_VERIFY_FAILED",
    );
  }

  if (!row) {
    throw new StorageError(
      "No account with this email exists. Please create an account.",
      404,
      "ACCOUNT_NOT_FOUND",
    );
  }

  if (!row.security_question || !row.security_answer_hash) {
    throw new StorageError(
      "No security question is saved for this account yet. Ask your teacher for help.",
      400,
      "SECURITY_QUESTION_MISSING",
    );
  }

  const questionMatches = row.security_question === cleanQuestion;
  const answerMatches = verifyPassword(cleanAnswerNormalized, row.security_answer_hash);
  if (!questionMatches || !answerMatches) {
    throw new StorageError(
      "Security question or answer does not match. Please try again.",
      401,
      "SECURITY_ANSWER_INVALID",
    );
  }

  return {
    accountId: row.id,
    email: row.email.trim().toLowerCase(),
  };
}

export async function updateAccountPasswordById(params: {
  accountId: string;
  email: string;
  newPassword: string;
}): Promise<void> {
  const db = requireDbClient();
  const newHash = hashPassword(params.newPassword);
  const { data, error } = await db
    .from("accounts")
    .update({ password_hash: newHash })
    .eq("id", params.accountId)
    .ilike("email", params.email.trim().toLowerCase())
    .select("id")
    .maybeSingle();

  if (error) {
    if (isMissingColumnError(error, "password_hash")) {
      throw new StorageError(
        "Password reset needs one quick database update first. Please try again shortly.",
        503,
        "SCHEMA_UPDATE_REQUIRED",
      );
    }
    throw new StorageError(
      "Could not update your password right now. Please try again.",
      500,
      "PASSWORD_UPDATE_FAILED",
    );
  }

  if (!data) {
    throw new StorageError(
      "No account with this email exists. Please create an account.",
      404,
      "ACCOUNT_NOT_FOUND",
    );
  }
}

export async function getTopics(): Promise<TopicRecord[]> {
  const db = getDbClient();
  if (!db) {
    return DEFAULT_TOPICS;
  }
  try {
    const { data, error } = await db
      .from("topics")
      .select("*")
      .order("id", { ascending: true });
    if (error || !data || data.length === 0) {
      return DEFAULT_TOPICS;
    }
    return data.map((row) => ({
      id: row.id,
      subject: row.subject,
      subjectBn: row.subject_bn,
      topicEn: row.topic_en,
      topicBn: row.topic_bn,
      examTag: row.exam_tag,
      accentKey: row.accent_key as "maths" | "physics" | "chemistry",
    }));
  } catch {
    return DEFAULT_TOPICS;
  }
}

export function normalizeAllowedTracks(trackCodes: string[]): string[] {
  const set = new Set<string>(["BASE"]);
  for (const code of trackCodes) {
    const clean = code.trim().toUpperCase();
    if (clean) {
      set.add(clean);
    }
  }
  return Array.from(set);
}

export async function getPublishedQuestionsForTracks(
  trackCodes: string[],
  topic?: string,
): Promise<SeedQuestion[]> {
  const allowedTracks = normalizeAllowedTracks(trackCodes);
  const fallbackPool = topic
    ? SEED_QUESTIONS.filter((q) => q.topic === topic)
    : SEED_QUESTIONS;

  const db = getDbClient();
  if (!db) {
    return fallbackPool;
  }

  try {
    let query = db
      .from("questions")
      .select("*")
      .eq("status", "published")
      .in("track_code", allowedTracks);

    if (topic) {
      query = query.eq("topic", topic);
    }

    const { data, error } = await query.order("created_at", { ascending: true });
    if (error || !data || data.length === 0) {
      return fallbackPool;
    }
    return data.map(mapQuestionRowToSeed);
  } catch {
    return fallbackPool;
  }
}

export async function getQuestionByIdForTracks(
  questionId: string,
  trackCodes: string[],
): Promise<SeedQuestion | null> {
  const cleanId = questionId.trim();
  if (!cleanId) return null;

  const allowedTracks = normalizeAllowedTracks(trackCodes);
  const db = getDbClient();
  if (db) {
    try {
      const { data, error } = await db
        .from("questions")
        .select("*")
        .eq("id", cleanId)
        .eq("status", "published")
        .in("track_code", allowedTracks)
        .maybeSingle();

      if (!error && data) {
        return mapQuestionRowToSeed(data);
      }
    } catch {
      // Fall through to base catalog lookup
    }
  }

  return SEED_QUESTIONS.find((q) => q.id === cleanId) || null;
}

export async function getTeacherQuestionBanks(
  trackCode: string,
): Promise<QuestionBankRecord[]> {
  const db = getDbClient();
  if (!db) {
    return [];
  }
  const { data, error } = await db
    .from("question_banks")
    .select("*")
    .eq("track_code", trackCode.toUpperCase())
    .neq("status", "archived")
    .order("created_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error)) {
      return [];
    }
    throw new StorageError(
      "Could not load your question banks right now. Please try again.",
      500,
      "LIST_BANKS_FAILED",
    );
  }
  return (data || []).map(mapBankRow);
}

export async function getQuestionBankWithQuestions(
  bankId: string,
  authorizedTrack: string,
): Promise<{ bank: QuestionBankRecord; questions: StoredBankQuestion[] }> {
  const db = requireDbClient();
  const { data: bankRow, error: bankErr } = await db
    .from("question_banks")
    .select("*")
    .eq("id", bankId)
    .maybeSingle();

  if (bankErr || !bankRow) {
    throw new StorageError("Question bank not found.", 404, "BANK_NOT_FOUND");
  }
  if (bankRow.track_code !== authorizedTrack.toUpperCase()) {
    throw new StorageError(
      "You can only manage question banks for your own exam track.",
      403,
      "TRACK_FORBIDDEN",
    );
  }

  const { data: qRows, error: qErr } = await db
    .from("questions")
    .select("*")
    .eq("bank_id", bankId)
    .order("created_at", { ascending: true });

  if (qErr) {
    throw new StorageError(
      "Could not load questions in this bank. Please try again.",
      500,
      "LOAD_BANK_QUESTIONS_FAILED",
    );
  }

  const questions: StoredBankQuestion[] = (qRows || []).map((row) => {
    const rawOpts: unknown[] = Array.isArray(row.options_json) ? row.options_json : [];
    const options = rawOpts
      .filter((o: unknown): o is Record<string, unknown> => Boolean(o && typeof o === "object"))
      .map((o: Record<string, unknown>, idx: number) => ({
        id: typeof o.id === "string" ? o.id : String.fromCharCode(97 + idx),
        text: typeof o.textEn === "string" ? o.textEn : typeof o.text === "string" ? o.text : "",
      }));
    const { flags, meta } = decodeReviewFlagsAndMeta(row.review_flags_json);
    return {
      id: row.id,
      bankId: row.bank_id,
      trackCode: row.track_code,
      topicId: row.topic_id,
      prompt: row.prompt_en,
      options,
      correctOptionId: row.correct_option_id,
      explanation: row.explanation_en,
      status: row.status as BankStatus,
      reviewFlags: flags,
      ...meta,
    };
  });

  return { bank: mapBankRow(bankRow), questions };
}

function buildQuestionRows(params: {
  bankId: string;
  trackCode: string;
  topic: TopicRecord;
  questions: DraftQuestionInput[];
  status: BankStatus;
}) {
  const trackLabel = getDefaultTrackLabel(params.trackCode);
  return params.questions.map((q, index) => {
    const cleanId =
      q.id && /^q_bank_[a-zA-Z0-9_-]+$/.test(q.id)
        ? q.id
        : `q_bank_${params.bankId.replace(/^bank_/, "")}_${Date.now().toString(36)}_${index + 1}`;
    const opts = q.options.map((opt, oIdx) => {
      const optId = opt.id.trim() || String.fromCharCode(97 + oIdx);
      const optText = opt.text.trim();
      return {
        id: optId,
        textEn: optText,
        textBn: optText,
      };
    });
    const correctOpt = opts.find((o) => o.id === q.correctOptionId);
    const explanation = (q.explanation || "").trim();
    const fallbackExp = correctOpt
      ? `Correct answer: ${correctOpt.textEn}.`
      : "Review the solution steps carefully.";

    let promptText = q.prompt.trim();
    // When publishing a diagram-based question, embed verified diagram description into the prompt
    // so students always see full diagram details without needing extra storage buckets or schema changes.
    if (
      params.status === "published" &&
      q.hasDiagram &&
      q.diagramDescription &&
      q.diagramDescription.trim() &&
      !promptText.includes("[Diagram:")
    ) {
      promptText = `${promptText}\n\n[Diagram: ${q.diagramDescription.trim()}]`;
    }

    const encodedFlags = encodeReviewFlagsWithMeta(
      Array.isArray(q.reviewFlags) ? q.reviewFlags : [],
      {
        sourceNumber: q.sourceNumber || String(index + 1),
        pageNumber: q.pageNumber || 1,
        hasDiagram: Boolean(q.hasDiagram),
        diagramDescription: q.diagramDescription || "",
        diagramVerified: Boolean(q.diagramVerified),
        confidence: q.confidence || "medium",
        notes: q.notes || "",
      },
    );

    return {
      id: cleanId,
      bank_id: params.bankId,
      track_code: params.trackCode,
      topic_id: params.topic.id,
      subject: params.topic.subject,
      subject_bn: params.topic.subjectBn,
      topic: params.topic.topicEn,
      topic_bn: params.topic.topicBn,
      exam_tag: trackLabel,
      target_misconception_id: `track_${params.trackCode.toLowerCase()}_concept`,
      misconception_label_en: `${trackLabel} · ${params.topic.topicEn}`,
      misconception_label_bn: `${trackLabel} · ${params.topic.topicBn}`,
      prompt_en: promptText,
      prompt_bn: promptText,
      options_json: opts,
      correct_option_id: q.correctOptionId.trim(),
      correct_answer_text: correctOpt ? correctOpt.textEn : "",
      explanation_en: explanation || fallbackExp,
      explanation_bn: explanation || fallbackExp,
      is_syllabus_fresh: true,
      status: params.status,
      review_flags_json: encodedFlags,
    };
  });
}

export async function createDraftQuestionBank(params: {
  title: string;
  trackCode: string;
  topicId: string;
  uploadedBy: string;
  sourceType: BankSourceType;
  sourceFilename: string | null;
  questions: DraftQuestionInput[];
}): Promise<{ bank: QuestionBankRecord; questions: StoredBankQuestion[] }> {
  const db = requireDbClient();
  const trackCode = params.trackCode.trim().toUpperCase();
  const topics = await getTopics();
  const topic = topics.find((t) => t.id === params.topicId) || topics[0];
  if (!topic) {
    throw new StorageError("Please choose a valid topic.", 400, "INVALID_TOPIC");
  }

  const bankId = `bank_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
  const { data: bankRow, error: bankErr } = await db
    .from("question_banks")
    .insert({
      id: bankId,
      title: params.title.trim(),
      track_code: trackCode,
      topic_id: topic.id,
      uploaded_by: params.uploadedBy,
      source_type: params.sourceType,
      source_filename: params.sourceFilename,
      status: "draft",
      question_count: params.questions.length,
    })
    .select("*")
    .single();

  if (bankErr || !bankRow) {
    throw new StorageError(
      isMissingTableError(bankErr)
        ? "Run the migration SQL first to create the database tables."
        : "Could not save the draft question bank. Check that the database tables and accounts are migrated.",
      isMissingTableError(bankErr) ? 409 : 500,
      "CREATE_BANK_FAILED",
    );
  }

  if (params.questions.length > 0) {
    const qRows = buildQuestionRows({
      bankId,
      trackCode,
      topic,
      questions: params.questions,
      status: "draft",
    });
    const { error: qErr } = await db.from("questions").insert(qRows);
    if (qErr) {
      await db.from("question_banks").delete().eq("id", bankId);
      throw new StorageError(
        "Could not save the extracted draft questions. Please try again.",
        500,
        "SAVE_DRAFT_QUESTIONS_FAILED",
      );
    }
  }

  notifyStorageChanged("question_banks", "INSERT");
  return getQuestionBankWithQuestions(bankId, trackCode);
}

export async function replaceDraftBankQuestions(params: {
  bankId: string;
  authorizedTrack: string;
  title?: string;
  topicId?: string;
  questions: DraftQuestionInput[];
}): Promise<{ bank: QuestionBankRecord; questions: StoredBankQuestion[] }> {
  const db = requireDbClient();
  const existing = await getQuestionBankWithQuestions(
    params.bankId,
    params.authorizedTrack,
  );
  const topics = await getTopics();
  const targetTopicId = params.topicId || existing.bank.topicId;
  const topic = topics.find((t) => t.id === targetTopicId) || topics[0];

  const nextTitle = (params.title || existing.bank.title).trim();
  if (nextTitle.length < 3) {
    throw new StorageError(
      "Bank title must be at least 3 characters.",
      400,
      "INVALID_TITLE",
    );
  }

  const nextStatus: BankStatus = existing.bank.status;
  const { error: delErr } = await db
    .from("questions")
    .delete()
    .eq("bank_id", params.bankId);
  if (delErr) {
    throw new StorageError(
      "Could not update questions in this bank. Please try again.",
      500,
      "UPDATE_QUESTIONS_FAILED",
    );
  }

  if (params.questions.length > 0) {
    const qRows = buildQuestionRows({
      bankId: params.bankId,
      trackCode: existing.bank.trackCode,
      topic,
      questions: params.questions,
      status: nextStatus,
    });
    const { error: insErr } = await db.from("questions").insert(qRows);
    if (insErr) {
      throw new StorageError(
        "Could not save edited questions. Check each option and try again.",
        500,
        "INSERT_UPDATED_QUESTIONS_FAILED",
      );
    }
  }

  const { error: updErr } = await db
    .from("question_banks")
    .update({
      title: nextTitle,
      topic_id: topic.id,
      question_count: params.questions.length,
    })
    .eq("id", params.bankId)
    .eq("track_code", existing.bank.trackCode);

  if (updErr) {
    throw new StorageError(
      "Could not update question bank details. Please try again.",
      500,
      "UPDATE_BANK_FAILED",
    );
  }

  notifyStorageChanged("question_banks", "UPDATE");
  notifyStorageChanged("questions", "UPDATE");
  return getQuestionBankWithQuestions(params.bankId, params.authorizedTrack);
}

export async function publishQuestionBank(params: {
  bankId: string;
  authorizedTrack: string;
}): Promise<{ bank: QuestionBankRecord; publishedCount: number }> {
  const db = requireDbClient();
  const { bank, questions } = await getQuestionBankWithQuestions(
    params.bankId,
    params.authorizedTrack,
  );

  if (questions.length === 0) {
    throw new StorageError(
      "Add at least one valid question before publishing.",
      400,
      "EMPTY_BANK",
    );
  }

  // Re-save questions as published so verified diagram descriptions are embedded cleanly
  const topics = await getTopics();
  const topic = topics.find((t) => t.id === bank.topicId) || topics[0];
  const updatedRows = buildQuestionRows({
    bankId: bank.id,
    trackCode: bank.trackCode,
    topic,
    status: "published",
    questions: questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
      correctOptionId: q.correctOptionId,
      explanation: q.explanation,
      sourceNumber: q.sourceNumber,
      pageNumber: q.pageNumber,
      hasDiagram: q.hasDiagram,
      diagramDescription: q.diagramDescription,
      diagramVerified: q.diagramVerified,
      confidence: q.confidence,
      notes: q.notes,
      reviewFlags: [],
    })),
  });

  const { error: upsertErr } = await db
    .from("questions")
    .upsert(updatedRows, { onConflict: "id" });

  if (upsertErr) {
    throw new StorageError(
      "Could not publish questions. Please try again.",
      500,
      "PUBLISH_QUESTIONS_FAILED",
    );
  }

  const nowIso = new Date().toISOString();
  const { data: updatedBank, error: bErr } = await db
    .from("question_banks")
    .update({
      status: "published",
      question_count: questions.length,
      published_at: nowIso,
    })
    .eq("id", bank.id)
    .eq("track_code", bank.trackCode)
    .select("*")
    .single();

  if (bErr || !updatedBank) {
    throw new StorageError(
      "Could not finish publishing this question bank. Please try again.",
      500,
      "PUBLISH_BANK_FAILED",
    );
  }

  notifyStorageChanged("question_banks", "PUBLISH");
  notifyStorageChanged("questions", "PUBLISH");
  return { bank: mapBankRow(updatedBank), publishedCount: questions.length };
}

export async function deleteQuestionBank(params: {
  bankId: string;
  authorizedTrack: string;
}): Promise<void> {
  const db = requireDbClient();
  const existing = await getQuestionBankWithQuestions(
    params.bankId,
    params.authorizedTrack,
  );

  const { error } = await db
    .from("question_banks")
    .delete()
    .eq("id", existing.bank.id)
    .eq("track_code", existing.bank.trackCode);

  if (error) {
    throw new StorageError(
      "Could not delete this question bank. Please try again.",
      500,
      "DELETE_BANK_FAILED",
    );
  }
  notifyStorageChanged("question_banks", "DELETE");
  notifyStorageChanged("questions", "DELETE");
}

export async function saveSyllabusRecord(params: {
  batchCode: string;
  trackCode: string;
  filename: string;
  content: string;
  uploadedBy: string;
}): Promise<boolean> {
  const db = getDbClient();
  if (!db) {
    return false;
  }
  try {
    const id = `syl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString("hex")}`;
    const excerpt = params.content.trim().slice(0, 600);
    const { error } = await db.from("syllabi").insert({
      id,
      batch_code: params.batchCode,
      track_code: params.trackCode.toUpperCase(),
      filename: params.filename,
      content_excerpt: excerpt,
      uploaded_by: params.uploadedBy,
    });
    if (!error) {
      notifyStorageChanged("syllabi", "INSERT");
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export interface SyllabusRecord {
  id: string;
  batchCode: string;
  trackCode: string;
  filename: string;
  contentExcerpt: string;
  uploadedBy: string | null;
  createdAt: string;
}

export async function getStudentsForTrack(trackCode: string): Promise<DemoAccount[]> {
  const cleanTrack = trackCode.trim().toUpperCase();
  if (!cleanTrack) {
    return [];
  }
  const allAccounts = await getAccounts();
  return allAccounts.filter(
    (acc) =>
      acc.role === "student" &&
      acc.authorizedTracks.some((code) => code.trim().toUpperCase() === cleanTrack),
  );
}

export async function getSyllabiForTrack(
  batchCode: string,
  trackCode: string,
): Promise<SyllabusRecord[]> {
  const cleanTrack = trackCode.trim().toUpperCase();
  const db = getDbClient();
  if (!db || !cleanTrack) {
    return [];
  }
  try {
    const { data, error } = await db
      .from("syllabi")
      .select("id, batch_code, track_code, filename, content_excerpt, uploaded_by, created_at")
      .eq("batch_code", batchCode)
      .eq("track_code", cleanTrack)
      .order("created_at", { ascending: false })
      .limit(10);
    if (error || !data) {
      return [];
    }
    return data.map((row) => ({
      id: row.id,
      batchCode: row.batch_code,
      trackCode: row.track_code,
      filename: row.filename,
      contentExcerpt: row.content_excerpt,
      uploadedBy: row.uploaded_by,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}
