import crypto from "node:crypto";
import {
  APIConnectionError,
  AuthenticationError,
  BadRequestError,
  Geniffy,
  GeniffyError,
  NotFoundError,
  RateLimitError,
  UsageLimitError,
  type Memory,
  type Source,
} from "geniffy";
import type { SeedQuestion } from "../../data/questionBank.ts";

export const MASTERY_STREAK_THRESHOLD = 2;
export const EMPTY_MEMORY_FALLBACK = "Nothing is known about this user yet.";

export type MisconceptionStatus = "open" | "improving" | "mastered";

export interface StudentAttemptRecord {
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
  status: MisconceptionStatus;
  streak: number;
  memorySourceId?: string;
  memoryId?: number | null;
}

export interface MisconceptionState {
  misconceptionId: string;
  misconceptionLabel: string;
  topic: string;
  subject: string;
  status: MisconceptionStatus;
  streak: number;
  correctQuestionIds: string[];
  attempts: number;
  lastUpdated: string;
  memoryId?: number | null;
}

export interface BatchEventRecord {
  evtId: string;
  timestamp: string;
  misconceptionId: string;
  topic: string;
  status: MisconceptionStatus;
  studentCode: string;
  rawLine: string;
}

export class MemoryGatewayError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;

  constructor(
    message: string,
    opts: { status: number; code: string; requestId?: string },
  ) {
    super(message);
    this.status = opts.status;
    this.code = opts.code;
    this.requestId = opts.requestId;
  }
}

// One shared Geniffy client per process. Never call memory methods directly on it.
let sharedClient: Geniffy | null = null;

// In-memory cache rebuilt from Geniffy memories.list() and /attempts/, /served/, /variants/ files.
const studentCache = new Map<
  string,
  {
    states: Map<string, MisconceptionState>;
    attempts: StudentAttemptRecord[];
    servedByTopic: Map<string, Set<string>>;
    variantsById: Map<string, SeedQuestion>;
    hydratedAt: number;
  }
>();

function getSharedClient(): Geniffy {
  const apiKey = process.env.GENIFFY_API_KEY?.trim();
  if (!apiKey) {
    throw new MemoryGatewayError(
      "Memory service key is not configured on the server.",
      { status: 503, code: "GENIFFY_KEY_MISSING" },
    );
  }
  if (!sharedClient) {
    sharedClient = new Geniffy({ apiKey });
  }
  return sharedClient;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
  if (!cleaned) {
    throw new MemoryGatewayError("Invalid memory space identifier.", {
      status: 400,
      code: "INVALID_SPACE_ID",
    });
  }
  return cleaned;
}

function wrapError(operation: string, err: unknown): MemoryGatewayError {
  if (err instanceof MemoryGatewayError) {
    return err;
  }
  if (err instanceof GeniffyError) {
    // Log status, code, and X-Request-ID without logging PII or raw inputs.
    console.error(
      `[memory] ${operation} failed | status=${err.status ?? "?"} | code=${err.code ?? "?"} | X-Request-ID=${err.requestId ?? "none"}`,
    );
    if (err instanceof AuthenticationError) {
      return new MemoryGatewayError(
        "Memory service authentication failed. Check GENIFFY_API_KEY on the server.",
        { status: 503, code: "GENIFFY_AUTH_ERROR", requestId: err.requestId },
      );
    }
    if (err instanceof APIConnectionError) {
      return new MemoryGatewayError(
        "Could not reach memory service. Check your connection and try again.",
        { status: 503, code: "GENIFFY_NETWORK_ERROR", requestId: err.requestId },
      );
    }
    if (err instanceof RateLimitError || err instanceof UsageLimitError) {
      return new MemoryGatewayError(
        "Memory service rate limit reached. Please wait a moment and try again.",
        { status: 429, code: "GENIFFY_RATE_LIMIT", requestId: err.requestId },
      );
    }
    if (err instanceof NotFoundError) {
      return new MemoryGatewayError("Requested memory record was not found.", {
        status: 404,
        code: "GENIFFY_NOT_FOUND",
        requestId: err.requestId,
      });
    }
    if (err instanceof BadRequestError) {
      return new MemoryGatewayError(
        "Memory request could not be processed. Please review your input.",
        { status: 400, code: "GENIFFY_BAD_REQUEST", requestId: err.requestId },
      );
    }
    return new MemoryGatewayError(
      "Memory service returned an unexpected error. Please try again.",
      { status: 502, code: "GENIFFY_UPSTREAM_ERROR", requestId: err.requestId },
    );
  }

  console.error(`[memory] ${operation} unexpected error`);
  return new MemoryGatewayError(
    "Unexpected error communicating with memory service.",
    { status: 500, code: "MEMORY_INTERNAL_ERROR" },
  );
}

export function user_space_name(userId: string): string {
  return `user_${sanitizeId(userId)}`;
}

export function batch_space_name(batchCode: string): string {
  return `batch_${sanitizeId(batchCode)}`;
}

export function space_for(userId: string): Geniffy {
  return getSharedClient().space(user_space_name(userId));
}

export function batch_space(batchCode: string): Geniffy {
  return getSharedClient().space(batch_space_name(batchCode));
}

export async function recall(userId: string, cue: string): Promise<{
  briefing: string;
  hasMemory: boolean;
}> {
  try {
    const mem = space_for(userId);
    const raw = await mem.briefing({ cue });
    const trimmed = raw ? raw.trim() : "";
    if (!trimmed) {
      return { briefing: EMPTY_MEMORY_FALLBACK, hasMemory: false };
    }
    return { briefing: trimmed, hasMemory: true };
  } catch (err) {
    throw wrapError("recall.briefing", err);
  }
}

export async function context_for(
  userId: string,
  question: string,
): Promise<{
  context: string;
  memories: Memory[];
  empty: boolean;
}> {
  try {
    const mem = space_for(userId);
    const result = await mem.contextFull(question, { limit: 15 });
    return {
      context: result.context,
      memories: result.memories,
      empty: result.empty,
    };
  } catch (err) {
    throw wrapError("context_for", err);
  }
}

export async function list_memories(
  userId: string,
  limit = 100,
): Promise<{ memories: Memory[]; total: number }> {
  try {
    const mem = space_for(userId);
    const page = await mem.memories.list({ limit });
    return { memories: page.memories, total: page.total };
  } catch (err) {
    throw wrapError("list_memories", err);
  }
}

export async function remember(
  userId: string,
  params: {
    text: string;
    title?: string;
    labels?: Record<string, string>;
    saidAt?: string;
    waitForLearn?: boolean;
  },
): Promise<Source> {
  try {
    const mem = space_for(userId);
    const source = await mem.memories.add({
      text: params.text,
      title: params.title,
      labels: params.labels,
      saidAt: params.saidAt,
    });
    if (params.waitForLearn) {
      return await mem.sources.wait(source.id, {
        timeoutMs: 45000,
        intervalMs: 1200,
      });
    }
    return source;
  } catch (err) {
    throw wrapError("remember", err);
  }
}

export async function wait_for_source(
  spaceType: "user" | "batch",
  id: string,
  sourceId: string,
): Promise<Source> {
  try {
    const mem = spaceType === "user" ? space_for(id) : batch_space(id);
    return await mem.sources.wait(sourceId, {
      timeoutMs: 45000,
      intervalMs: 1200,
    });
  } catch (err) {
    throw wrapError("wait_for_source", err);
  }
}

export async function correct_memory(
  userId: string,
  memoryId: number,
  correctedText: string,
): Promise<{ id: number; corrected: boolean; source: Source }> {
  try {
    const mem = space_for(userId);
    const result = await mem.memories.correct(memoryId, correctedText);
    studentCache.delete(userId);
    return result;
  } catch (err) {
    throw wrapError("correct_memory", err);
  }
}

export async function mark_mastered(
  userId: string,
  memoryId: number,
  misconceptionLabel: string,
  topic: string,
  dateDisplay: string,
): Promise<{ id: number; corrected: boolean; source: Source }> {
  const masteredText = `Mastered on ${dateDisplay} after ${MASTERY_STREAK_THRESHOLD} correct answers: diagnosed misconception "${misconceptionLabel}" in ${topic} is resolved and must not be drilled as open.`;
  return correct_memory(userId, memoryId, masteredText);
}

export async function delete_memory(
  userId: string,
  memoryId: number,
): Promise<void> {
  try {
    const mem = space_for(userId);
    await mem.memories.delete(memoryId);
    studentCache.delete(userId);
  } catch (err) {
    throw wrapError("delete_memory", err);
  }
}

export async function add_syllabus(
  batchCode: string,
  content: Buffer | Uint8Array | string,
  filename: string,
  title?: string,
): Promise<Source> {
  try {
    const mem = batch_space(batchCode);
    const payload =
      typeof content === "string" ? Buffer.from(content, "utf8") : content;
    const blob = new Blob([new Uint8Array(payload)], { type: "text/plain" });
    const source = await mem.memories.addFile(blob, {
      filename,
      title: title || filename,
      labels: { kind: "syllabus", batch: batchCode },
    });
    return await mem.sources.wait(source.id, {
      timeoutMs: 45000,
      intervalMs: 1200,
    });
  } catch (err) {
    throw wrapError("add_syllabus", err);
  }
}

export async function search_batch(
  batchCode: string,
  query: string,
  limit = 6,
): Promise<{
  memories: Memory[];
  briefing: string;
}> {
  try {
    const mem = batch_space(batchCode);
    const [memories, rawBriefing] = await Promise.all([
      mem.search(query, { limit }),
      mem.briefing({ cue: query }),
    ]);
    return {
      memories,
      briefing: rawBriefing?.trim() || "",
    };
  } catch (err) {
    throw wrapError("search_batch", err);
  }
}

export function formatBatchEventLine(event: {
  evtId: string;
  timestamp: string;
  misconceptionId: string;
  topic: string;
  status: MisconceptionStatus;
  studentCode: string;
}): string {
  return `EVENT | ${event.evtId} | ${event.timestamp} | ${event.misconceptionId} | ${event.topic} | ${event.status} | ${event.studentCode}`;
}

export function parseBatchEventLine(line: string): BatchEventRecord | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("EVENT |")) {
    return null;
  }
  const parts = trimmed.split("|").map((p) => p.trim());
  if (parts.length < 7) {
    return null;
  }
  const [, evtId, timestamp, misconceptionId, topic, rawStatus, studentCode] =
    parts;
  if (!evtId || !timestamp || !misconceptionId || !topic || !studentCode) {
    return null;
  }
  const status: MisconceptionStatus =
    rawStatus === "mastered" || rawStatus === "improving" ? rawStatus : "open";
  return {
    evtId,
    timestamp,
    misconceptionId,
    topic,
    status,
    studentCode,
    rawLine: trimmed,
  };
}

export async function record_batch_event(
  batchCode: string,
  params: {
    misconceptionId: string;
    topic: string;
    status: MisconceptionStatus;
    studentCode: string;
  },
): Promise<BatchEventRecord> {
  try {
    const mem = batch_space(batchCode);
    const evtId = `evt_${crypto.randomBytes(6).toString("hex")}`;
    const timestamp = new Date().toISOString();
    const rawLine = formatBatchEventLine({
      evtId,
      timestamp,
      misconceptionId: params.misconceptionId,
      topic: params.topic,
      status: params.status,
      studentCode: params.studentCode,
    });

    // Store verbatim structured event file in Geniffy batch space.
    // Geniffy keeps file text verbatim AND learns from it for search/briefing.
    const filePath = `/events/${sanitizeId(params.studentCode)}/${evtId}.txt`;
    await mem.files.put(filePath, rawLine, {
      labels: {
        kind: "batch_event",
        student_code: params.studentCode,
        misconception_id: params.misconceptionId,
        topic: params.topic,
        status: params.status,
      },
    });

    return {
      evtId,
      timestamp,
      misconceptionId: params.misconceptionId,
      topic: params.topic,
      status: params.status,
      studentCode: params.studentCode,
      rawLine,
    };
  } catch (err) {
    throw wrapError("record_batch_event", err);
  }
}

export async function list_batch_events(
  batchCode: string,
): Promise<BatchEventRecord[]> {
  try {
    const mem = batch_space(batchCode);
    const events: BatchEventRecord[] = [];
    let cursor: number | undefined = undefined;

    do {
      const page = await mem.files.list({
        prefix: "/events/",
        limit: 200,
        cursor,
      });
      const files = await Promise.all(
        page.files.map((entry) => mem.files.get(entry.path)),
      );
      for (const file of files) {
        for (const line of file.text.split("\n")) {
          const parsed = parseBatchEventLine(line);
          if (parsed) {
            events.push(parsed);
          }
        }
      }
      cursor = page.next ?? undefined;
    } while (cursor !== undefined);

    events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    return events;
  } catch (err) {
    throw wrapError("list_batch_events", err);
  }
}

export async function remove_student_from_batch(
  batchCode: string,
  studentCode: string,
): Promise<number> {
  try {
    const mem = batch_space(batchCode);
    const prefix = `/events/${sanitizeId(studentCode)}/`;
    const deletedFiles = await mem.files.deletePrefix(prefix);
    let deletedSources = 0;
    try {
      deletedSources = await mem.sources.deleteLabelled({
        student_code: studentCode,
      });
    } catch {
      deletedSources = 0;
    }
    return deletedFiles + deletedSources;
  } catch (err) {
    throw wrapError("remove_student_from_batch", err);
  }
}

function findMatchingMemoryId(
  memories: Memory[],
  misconceptionId: string,
  misconceptionLabel: string,
): number | null {
  const needle = misconceptionLabel.toLowerCase().slice(0, 32);
  const idNeedle = misconceptionId.toLowerCase();
  for (const m of memories) {
    if (m.text.toLowerCase().startsWith("mastered on ")) {
      continue;
    }
    const lower = m.text.toLowerCase();
    if (lower.includes(idNeedle) || (needle && lower.includes(needle))) {
      return m.id;
    }
  }
  return null;
}

export function computeStudentMisconceptionStates(
  attempts: StudentAttemptRecord[],
  memories: Memory[] = [],
): Map<string, MisconceptionState> {
  const sorted = [...attempts].sort((a, b) =>
    a.timestamp.localeCompare(b.timestamp),
  );
  const stateMap = new Map<string, MisconceptionState>();

  for (const attempt of sorted) {
    const existing = stateMap.get(attempt.misconceptionId);
    const prevCorrectIds = existing ? [...existing.correctQuestionIds] : [];
    let nextCorrectIds = prevCorrectIds;
    let nextStreak = 0;
    let nextStatus: MisconceptionStatus = "open";

    if (attempt.correct) {
      if (attempt.questionId && !prevCorrectIds.includes(attempt.questionId)) {
        nextCorrectIds = [...prevCorrectIds, attempt.questionId];
      }
      nextStreak = nextCorrectIds.length;
      nextStatus =
        nextStreak >= MASTERY_STREAK_THRESHOLD ? "mastered" : "improving";
    } else {
      nextCorrectIds = [];
      nextStreak = 0;
      nextStatus = "open";
    }

    const matchedMemId =
      attempt.memoryId ??
      findMatchingMemoryId(
        memories,
        attempt.misconceptionId,
        attempt.misconceptionLabel,
      );

    stateMap.set(attempt.misconceptionId, {
      misconceptionId: attempt.misconceptionId,
      misconceptionLabel: attempt.misconceptionLabel,
      topic: attempt.topic,
      subject: attempt.subject,
      status: nextStatus,
      streak: nextStreak,
      correctQuestionIds: nextCorrectIds,
      attempts: (existing?.attempts ?? 0) + 1,
      lastUpdated: attempt.timestamp,
      memoryId: matchedMemId,
    });
  }

  return stateMap;
}

function addServedIdToMap(
  map: Map<string, Set<string>>,
  topic: string,
  questionId: string,
): void {
  if (!topic || !questionId) return;
  let set = map.get(topic);
  if (!set) {
    set = new Set<string>();
    map.set(topic, set);
  }
  set.add(questionId);
}

export async function hydrate_student_state(userId: string): Promise<{
  states: MisconceptionState[];
  attempts: StudentAttemptRecord[];
}> {
  const cached = studentCache.get(userId);
  if (cached) {
    return {
      states: Array.from(cached.states.values()),
      attempts: [...cached.attempts],
    };
  }

  try {
    const mem = space_for(userId);
    const [memoryPage, attemptPage, servedPage, variantPage] = await Promise.all([
      mem.memories.list({ limit: 100 }),
      mem.files.list({ prefix: "/attempts/", limit: 200 }),
      mem.files.list({ prefix: "/served/", limit: 50 }),
      mem.files.list({ prefix: "/variants/", limit: 100 }),
    ]);

    const attempts: StudentAttemptRecord[] = [];
    const [attemptFiles, servedFiles, variantFiles] = await Promise.all([
      Promise.all(attemptPage.files.map((entry) => mem.files.get(entry.path))),
      Promise.all(servedPage.files.map((entry) => mem.files.get(entry.path))),
      Promise.all(variantPage.files.map((entry) => mem.files.get(entry.path))),
    ]);

    for (const file of attemptFiles) {
      try {
        const parsed = JSON.parse(file.text) as StudentAttemptRecord;
        if (parsed && parsed.evtId && parsed.misconceptionId) {
          attempts.push(parsed);
        }
      } catch {
        // Skip malformed file entry
      }
    }

    attempts.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    const stateMap = computeStudentMisconceptionStates(
      attempts,
      memoryPage.memories,
    );

    const servedByTopic = new Map<string, Set<string>>();
    const resetAtByTopic = new Map<string, string>();

    for (const file of servedFiles) {
      try {
        const parsed = JSON.parse(file.text) as {
          topic?: string;
          questionIds?: string[];
          resetAt?: string;
        };
        if (parsed.topic) {
          if (parsed.resetAt) {
            resetAtByTopic.set(parsed.topic, parsed.resetAt);
          }
          if (Array.isArray(parsed.questionIds)) {
            for (const qid of parsed.questionIds) {
              if (typeof qid === "string") {
                addServedIdToMap(servedByTopic, parsed.topic, qid);
              }
            }
          }
        }
      } catch {
        // Skip malformed served file
      }
    }

    for (const attempt of attempts) {
      const resetAt = resetAtByTopic.get(attempt.topic);
      if (!resetAt || attempt.timestamp >= resetAt) {
        addServedIdToMap(servedByTopic, attempt.topic, attempt.questionId);
      }
    }

    // Rebuild any standalone diagnosed memories or [qid:...] notes from memories.list()
    for (const m of memoryPage.memories) {
      const qidMatch = m.text.match(/\[qid:([a-z0-9_-]+)\]/i);
      const memTopic = m.source?.labels?.topic;
      const memTime = m.said_at || m.learned_at || "";
      if (qidMatch?.[1] && memTopic) {
        const resetAt = resetAtByTopic.get(memTopic);
        if (!resetAt || !memTime || memTime >= resetAt) {
          addServedIdToMap(servedByTopic, memTopic, qidMatch[1]);
        }
      }

      const lower = m.text.toLowerCase();
      if (
        lower.includes("diagnosed misconception") &&
        !lower.startsWith("mastered on")
      ) {
        const keyMatch = m.text.match(
          /diagnosed misconception(?:\s+status)?\s+\[([a-z0-9_]+)\]/i,
        );
        const key = keyMatch?.[1] || `mem_${m.id}`;
        if (!stateMap.has(key)) {
          stateMap.set(key, {
            misconceptionId: key,
            misconceptionLabel: m.text.replace(/^diagnosed misconception:\s*/i, ""),
            topic: memTopic || "General",
            subject: m.source?.labels?.subject || "General",
            status: "open",
            streak: 0,
            correctQuestionIds: [],
            attempts: 1,
            lastUpdated: m.learned_at || m.said_at || new Date().toISOString(),
            memoryId: m.id,
          });
        }
      }
    }

    const variantsById = new Map<string, SeedQuestion>();
    for (const file of variantFiles) {
      try {
        const parsed = JSON.parse(file.text) as SeedQuestion;
        if (parsed && parsed.id && parsed.promptEn) {
          variantsById.set(parsed.id, parsed);
        }
      } catch {
        // Skip malformed variant entry
      }
    }

    studentCache.set(userId, {
      states: stateMap,
      attempts,
      servedByTopic,
      variantsById,
      hydratedAt: Date.now(),
    });

    return {
      states: Array.from(stateMap.values()),
      attempts,
    };
  } catch (err) {
    throw wrapError("hydrate_student_state", err);
  }
}

export async function get_served_question_ids(
  userId: string,
  topic: string,
): Promise<string[]> {
  await hydrate_student_state(userId);
  const cached = studentCache.get(userId);
  return Array.from(cached?.servedByTopic.get(topic) || []);
}

export async function record_served_question_id(
  userId: string,
  topic: string,
  questionId: string,
): Promise<void> {
  await hydrate_student_state(userId);
  const cached = studentCache.get(userId);
  if (!cached) return;
  addServedIdToMap(cached.servedByTopic, topic, questionId);
  const list = Array.from(cached.servedByTopic.get(topic) || []);

  try {
    const mem = space_for(userId);
    await mem.files.put(
      `/served/${sanitizeId(topic)}.json`,
      JSON.stringify({ topic, questionIds: list }, null, 2),
      { labels: { kind: "served_rotation", topic } },
    );
  } catch (err) {
    throw wrapError("record_served_question_id", err);
  }
}

export async function clear_served_question_ids(
  userId: string,
  topic: string,
): Promise<void> {
  await hydrate_student_state(userId);
  const cached = studentCache.get(userId);
  if (cached) {
    cached.servedByTopic.delete(topic);
  }
  try {
    const mem = space_for(userId);
    await mem.files.put(
      `/served/${sanitizeId(topic)}.json`,
      JSON.stringify(
        { topic, questionIds: [], resetAt: new Date().toISOString() },
        null,
        2,
      ),
      { labels: { kind: "served_rotation", topic } },
    );
  } catch (err) {
    throw wrapError("clear_served_question_ids", err);
  }
}

export async function save_generated_variant(
  userId: string,
  question: SeedQuestion,
): Promise<void> {
  await hydrate_student_state(userId);
  const cached = studentCache.get(userId);
  cached?.variantsById.set(question.id, question);

  try {
    const mem = space_for(userId);
    await mem.files.put(
      `/variants/${sanitizeId(question.id)}.json`,
      JSON.stringify(question, null, 2),
      { labels: { kind: "generated_variant", topic: question.topic } },
    );
  } catch (err) {
    throw wrapError("save_generated_variant", err);
  }
}

export async function get_generated_variants(
  userId: string,
  topic: string,
): Promise<SeedQuestion[]> {
  await hydrate_student_state(userId);
  const cached = studentCache.get(userId);
  if (!cached) return [];
  return Array.from(cached.variantsById.values()).filter(
    (q) => q.topic === topic,
  );
}

export async function find_generated_variant(
  userId: string,
  questionId: string,
): Promise<SeedQuestion | null> {
  await hydrate_student_state(userId);
  const cached = studentCache.get(userId);
  return cached?.variantsById.get(questionId) || null;
}

export async function record_student_attempt(
  userId: string,
  params: {
    subject: string;
    topic: string;
    questionId: string;
    questionPrompt: string;
    answer: string;
    reasoning: string;
    correct: boolean;
    misconceptionId: string;
    misconceptionLabel: string;
    batchCode?: string;
    studentCode?: string;
    waitForLearn?: boolean;
  },
): Promise<{
  attempt: StudentAttemptRecord;
  state: MisconceptionState;
  masteredNow: boolean;
  previousMemoryCorrected: boolean;
}> {
  const { states } = await hydrate_student_state(userId);
  const existing = states.find(
    (s) => s.misconceptionId === params.misconceptionId,
  );

  const evtId = `evt_${crypto.randomBytes(6).toString("hex")}`;
  const timestamp = new Date().toISOString();
  const dateDisplay = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(timestamp));

  const prevCorrectIds = existing ? [...existing.correctQuestionIds] : [];
  let nextCorrectIds = prevCorrectIds;
  let nextStreak = 0;
  let nextStatus: MisconceptionStatus = "open";

  if (params.correct) {
    if (params.questionId && !prevCorrectIds.includes(params.questionId)) {
      nextCorrectIds = [...prevCorrectIds, params.questionId];
    }
    nextStreak = nextCorrectIds.length;
    nextStatus =
      nextStreak >= MASTERY_STREAK_THRESHOLD ? "mastered" : "improving";
  } else {
    nextCorrectIds = [];
    nextStreak = 0;
    nextStatus = "open";
  }

  let memoryIdToUpdate = existing?.memoryId ?? null;
  let memorySource: Source | null = null;
  let previousMemoryCorrected = false;

  try {
    const mem = space_for(userId);

    // Save only student's own answer, reasoning, question_id, and diagnosed misconception label (never AI prose).
    const noteText = params.correct
      ? `ATTEMPT | ${evtId} | ${timestamp} | [qid:${params.questionId}] | Topic: ${params.topic} | Question: ${params.questionPrompt} | Student answered: "${params.answer}" | Student reasoning: "${params.reasoning}" | Outcome: Correct | Diagnosed misconception status [${params.misconceptionId}] (${params.misconceptionLabel}): ${nextStatus} (streak ${nextStreak}/${MASTERY_STREAK_THRESHOLD}).`
      : `ATTEMPT | ${evtId} | ${timestamp} | [qid:${params.questionId}] | Topic: ${params.topic} | Question: ${params.questionPrompt} | Student answered: "${params.answer}" | Student reasoning: "${params.reasoning}" | Outcome: Incorrect | Diagnosed misconception [${params.misconceptionId}]: ${params.misconceptionLabel}.`;

    memorySource = await mem.memories.add({
      text: noteText,
      title: `${params.topic} · ${params.correct ? "Correct check" : "Diagnosed misconception"}`,
      labels: {
        kind: "misconception_attempt",
        subject: params.subject,
        topic: params.topic,
        question_id: params.questionId,
        misconception_id: params.misconceptionId,
        status: nextStatus,
      },
      saidAt: timestamp,
    });

    if (params.waitForLearn) {
      await mem.sources.wait(memorySource.id, {
        timeoutMs: 45000,
        intervalMs: 1200,
      });
    }

    if (!memoryIdToUpdate) {
      const memPage = await mem.memories.list({ limit: 50 });
      memoryIdToUpdate = findMatchingMemoryId(
        memPage.memories,
        params.misconceptionId,
        params.misconceptionLabel,
      );
    }

    const masteredNow =
      params.correct &&
      nextStatus === "mastered" &&
      existing?.status !== "mastered";

    if (masteredNow && memoryIdToUpdate) {
      await mark_mastered(
        userId,
        memoryIdToUpdate,
        params.misconceptionLabel,
        params.topic,
        dateDisplay,
      );
      previousMemoryCorrected = true;
    }

    const attempt: StudentAttemptRecord = {
      evtId,
      timestamp,
      subject: params.subject,
      topic: params.topic,
      questionId: params.questionId,
      questionPrompt: params.questionPrompt,
      answer: params.answer,
      reasoning: params.reasoning,
      correct: params.correct,
      misconceptionId: params.misconceptionId,
      misconceptionLabel: params.misconceptionLabel,
      status: nextStatus,
      streak: nextStreak,
      memorySourceId: memorySource.id,
      memoryId: memoryIdToUpdate,
    };

    // Persist structured attempt record inside Geniffy files for deterministic cold-start rebuilds
    await mem.files.put(
      `/attempts/${evtId}.json`,
      JSON.stringify(attempt, null, 2),
      {
        labels: {
          kind: "attempt_record",
          topic: params.topic,
          question_id: params.questionId,
          misconception_id: params.misconceptionId,
          status: nextStatus,
        },
      },
    );

    // Update volatile server cache
    const cacheEntry = studentCache.get(userId);
    const updatedState: MisconceptionState = {
      misconceptionId: params.misconceptionId,
      misconceptionLabel: params.misconceptionLabel,
      topic: params.topic,
      subject: params.subject,
      status: nextStatus,
      streak: nextStreak,
      correctQuestionIds: nextCorrectIds,
      attempts: (existing?.attempts ?? 0) + 1,
      lastUpdated: timestamp,
      memoryId: memoryIdToUpdate,
    };

    if (cacheEntry) {
      cacheEntry.states.set(params.misconceptionId, updatedState);
      cacheEntry.attempts.push(attempt);
      addServedIdToMap(cacheEntry.servedByTopic, params.topic, params.questionId);
    } else {
      studentCache.delete(userId);
    }

    // Record anonymized structured event in shared batch space (no reasoning text!)
    if (params.batchCode && params.studentCode) {
      await record_batch_event(params.batchCode, {
        misconceptionId: params.misconceptionId,
        topic: params.topic,
        status: nextStatus,
        studentCode: params.studentCode,
      });
    }

    return {
      attempt,
      state: updatedState,
      masteredNow,
      previousMemoryCorrected,
    };
  } catch (err) {
    throw wrapError("record_student_attempt", err);
  }
}

export async function forget(
  userId: string,
  options?: { batchCode?: string; studentCode?: string },
): Promise<{ removedBatchEvents: number }> {
  try {
    const client = getSharedClient();
    try {
      await client.forgetSpace(user_space_name(userId));
    } catch (err) {
      if (!(err instanceof NotFoundError)) {
        throw err;
      }
    }
    studentCache.delete(userId);

    let removedBatchEvents = 0;
    if (options?.batchCode && options?.studentCode) {
      removedBatchEvents = await remove_student_from_batch(
        options.batchCode,
        options.studentCode,
      );
    }

    return { removedBatchEvents };
  } catch (err) {
    throw wrapError("forget", err);
  }
}

export async function forget_batch_space(batchCode: string): Promise<void> {
  try {
    const client = getSharedClient();
    try {
      await client.forgetSpace(batch_space_name(batchCode));
    } catch (err) {
      if (!(err instanceof NotFoundError)) {
        throw err;
      }
    }
  } catch (err) {
    throw wrapError("forget_batch_space", err);
  }
}

export function clearServerStreakCache(userId?: string): void {
  if (userId) {
    studentCache.delete(userId);
  } else {
    studentCache.clear();
  }
}
