import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Lock,
  Plus,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ApiError,
  api,
  type BankDraftQuestionDto,
  type CoverageReportDto,
  type QuestionBankSummaryDto,
  type StorageStatusDto,
  type TopicOptionDto,
} from "../api";
import { useLiveSync } from "../hooks/useLiveSync";
import { UI_TEXT, type Lang } from "../i18n";

interface QuestionBankManagerProps {
  lang: Lang;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
  });
}

function computeClientFlags(q: BankDraftQuestionDto): string[] {
  const flags: string[] = [];
  if (q.prompt.trim().length < 5) {
    flags.push("Question text is too short.");
  }
  const nonEmptyOpts = q.options.filter((o) => o.text.trim().length > 0);
  if (nonEmptyOpts.length < 2) {
    flags.push("Needs at least 2 answer choices.");
  } else if (nonEmptyOpts.length > 4) {
    flags.push("Keep at most 4 answer choices.");
  }
  const seen = new Set<string>();
  for (const o of nonEmptyOpts) {
    const key = o.text.trim().toLowerCase();
    if (seen.has(key)) {
      flags.push("Duplicate answer choices found.");
      break;
    }
    seen.add(key);
  }
  if (!q.correctOptionId.trim()) {
    flags.push("Missing correct answer.");
  } else if (!nonEmptyOpts.some((o) => o.id === q.correctOptionId)) {
    flags.push("Correct answer must match one of the choices.");
  }
  if (q.hasDiagram) {
    if (!q.diagramDescription || q.diagramDescription.trim().length < 8) {
      flags.push("Add a short diagram description.");
    } else if (!q.diagramVerified) {
      flags.push("Confirm diagram description.");
    }
  }
  return flags;
}

function parseLeadingInt(raw: string): number | null {
  const match = raw.trim().match(/^(?:Q(?:uestion)?\.?\s*)?(\d+)/i);
  if (!match) return null;
  const val = Number.parseInt(match[1], 10);
  return Number.isFinite(val) && val > 0 ? val : null;
}

function computeLiveCoverage(
  questions: BankDraftQuestionDto[],
  expectedTotalInput: number | null,
  serverCoverage: CoverageReportDto | null,
): CoverageReportDto {
  const counts = new Map<number, number>();
  const detectedNumbers: string[] = [];
  for (const q of questions) {
    const src = (q.sourceNumber || "").trim();
    if (src) detectedNumbers.push(src);
    const n = parseLeadingInt(src);
    if (n !== null) {
      counts.set(n, (counts.get(n) || 0) + 1);
    }
  }
  const present = Array.from(counts.keys()).sort((a, b) => a - b);
  const maxPresent = present.length > 0 ? present[present.length - 1] : 0;
  const expectedTotal =
    expectedTotalInput && expectedTotalInput > 0
      ? expectedTotalInput
      : serverCoverage?.expectedTotal && serverCoverage.expectedTotal >= maxPresent
        ? serverCoverage.expectedTotal
        : Math.max(maxPresent, questions.length) || null;

  const missingNumbers: number[] = [];
  const lower = present.length > 0 && present[0] > 1 && present[0] <= 3 ? 1 : present[0] || 1;
  const upper = Math.min(expectedTotal || maxPresent || 0, 200);
  for (let n = lower; n <= upper; n++) {
    if (!counts.has(n)) missingNumbers.push(n);
  }
  const duplicateNumbers = Array.from(counts.entries())
    .filter(([, c]) => c > 1)
    .map(([n]) => n)
    .sort((a, b) => a - b);

  const diagramCount = questions.filter((q) => Boolean(q.hasDiagram)).length;
  const unverifiedDiagramCount = questions.filter(
    (q) => Boolean(q.hasDiagram) && !q.diagramVerified,
  ).length;
  const lowConfidenceCount = questions.filter((q) => q.confidence === "low").length;

  const byPage = new Map<number, { pageNumber: number; foundCount: number; questionNumbers: string[]; hasDiagrams: boolean }>();
  for (const q of questions) {
    const p = q.pageNumber && q.pageNumber >= 1 ? q.pageNumber : 1;
    const cur = byPage.get(p) || { pageNumber: p, foundCount: 0, questionNumbers: [], hasDiagrams: false };
    cur.foundCount += 1;
    if (q.sourceNumber) cur.questionNumbers.push(q.sourceNumber);
    if (q.hasDiagram) cur.hasDiagrams = true;
    byPage.set(p, cur);
  }
  const pageSummaries = Array.from(byPage.values()).sort((a, b) => a.pageNumber - b.pageNumber);

  return {
    extractedCount: questions.length,
    expectedTotal,
    detectedNumbers,
    missingNumbers,
    duplicateNumbers,
    diagramCount,
    unverifiedDiagramCount,
    lowConfidenceCount,
    pageSummaries,
    warnings: [],
  };
}

function padOptions(raw: Array<{ id: string; text: string }>) {
  const padded = [...raw];
  for (const letter of ["a", "b", "c", "d"]) {
    if (padded.length >= 4) break;
    if (!padded.some((o) => o.id === letter)) {
      padded.push({ id: letter, text: "" });
    }
  }
  return padded.sort((a, b) => a.id.localeCompare(b.id));
}

function makeEmptyQuestion(
  bankId: string,
  trackCode: string,
  topicId: string,
  sourceNumber?: string,
): BankDraftQuestionDto {
  return {
    id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    bankId,
    trackCode,
    topicId,
    prompt: "",
    options: [
      { id: "a", text: "" },
      { id: "b", text: "" },
      { id: "c", text: "" },
      { id: "d", text: "" },
    ],
    correctOptionId: "",
    explanation: "",
    status: "draft",
    sourceNumber: sourceNumber || "",
    pageNumber: 1,
    hasDiagram: false,
    diagramDescription: "",
    diagramVerified: false,
    confidence: "high",
    notes: "",
    reviewFlags: ["Question text is too short.", "Needs at least 2 answer choices.", "Missing correct answer."],
  };
}

type UploadStatus = "idle" | "uploading" | "uploaded" | "error";

function UploadProgressRing({
  status,
  progress,
  uploadingLabel,
  uploadedLabel,
  failedLabel,
}: {
  status: UploadStatus;
  progress: number;
  uploadingLabel: string;
  uploadedLabel: string;
  failedLabel: string;
}) {
  if (status === "idle") return null;

  const clamped = Math.min(100, Math.max(0, Math.round(progress)));
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  if (status === "uploaded") {
    return (
      <span
        role="status"
        aria-label={uploadedLabel}
        title={uploadedLabel}
        className="w-7 h-7 rounded-full bg-[#ECFDF5] dark:bg-[#063729] border border-[#047857]/40 dark:border-[#6EE7B7]/40 text-[#047857] dark:text-[#6EE7B7] inline-flex items-center justify-center shrink-0 animate-pop-in"
      >
        <Check className="w-4 h-4 stroke-[2.75]" />
      </span>
    );
  }

  if (status === "error") {
    return (
      <span
        role="status"
        aria-label={failedLabel}
        title={failedLabel}
        className="w-7 h-7 rounded-full bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-[#BE123C] dark:text-[#FDA4AF] inline-flex items-center justify-center shrink-0"
      >
        <AlertCircle className="w-4 h-4" />
      </span>
    );
  }

  return (
    <span
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${uploadingLabel} ${clamped}%`}
      className="inline-flex items-center gap-1.5 shrink-0"
    >
      <span className="text-xs font-bold tabular-nums text-[#005C55] dark:text-[#5EEAD4]">
        {clamped}%
      </span>
      <svg className="w-7 h-7 -rotate-90" viewBox="0 0 28 28" aria-hidden="true">
        <circle
          cx="14"
          cy="14"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          className="text-[#CBD5E1] dark:text-[#2D3D47]"
        />
        <circle
          cx="14"
          cy="14"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="text-[#047857] dark:text-[#5EEAD4] transition-[stroke-dashoffset] duration-150 ease-out"
        />
      </svg>
    </span>
  );
}

export function QuestionBankManager({ lang }: QuestionBankManagerProps) {
  const t = UI_TEXT[lang];
  const qb = t.questionBank;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const appendInputRef = useRef<HTMLInputElement | null>(null);
  const uploadSeqRef = useRef(0);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const stagedUploadIdsRef = useRef<string[]>([]);

  function releaseStagedUploads(ids: string[]) {
    for (const id of ids) {
      void api.deleteStagedQuestionBankUpload(id).catch(() => {
        // Best-effort cleanup; server also expires unused uploads automatically.
      });
    }
  }

  useEffect(() => {
    return () => {
      uploadSeqRef.current += 1;
      uploadAbortRef.current?.abort();
      uploadAbortRef.current = null;
      if (stagedUploadIdsRef.current.length > 0) {
        releaseStagedUploads(stagedUploadIdsRef.current);
        stagedUploadIdsRef.current = [];
      }
    };
  }, []);

  const [loadingList, setLoadingList] = useState(true);
  const [trackCode, setTrackCode] = useState<string>("");
  const [trackLabel, setTrackLabel] = useState<string>("");
  const [storageStatus, setStorageStatus] = useState<StorageStatusDto | null>(null);
  const [banks, setBanks] = useState<QuestionBankSummaryDto[]>([]);
  const [topics, setTopics] = useState<TopicOptionDto[]>([]);

  const [title, setTitle] = useState("");
  const [topicId, setTopicId] = useState("Fractions");
  const [scanMode, setScanMode] = useState<"auto" | "vision" | "text">("auto");
  const [expectedTotalStr, setExpectedTotalStr] = useState("");
  const [pageRangeHint, setPageRangeHint] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [stagedUploadIds, setStagedUploadIds] = useState<string[]>([]);
  const [pastedText, setPastedText] = useState("");
  const [showFormatGuide, setShowFormatGuide] = useState(false);

  const [migrating, setMigrating] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [appending, setAppending] = useState(false);
  const [appendUploadStatus, setAppendUploadStatus] = useState<UploadStatus>("idle");
  const [appendUploadProgress, setAppendUploadProgress] = useState(0);
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [skippedConfirmed, setSkippedConfirmed] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [extractMeta, setExtractMeta] = useState<{
    chars: number;
    method: "text" | "vision" | "hybrid-vision";
    warnings: string[];
  } | null>(null);

  const [activeBank, setActiveBank] = useState<QuestionBankSummaryDto | null>(null);
  const [activePersisted, setActivePersisted] = useState(false);
  const [draftQuestions, setDraftQuestions] = useState<BankDraftQuestionDto[]>([]);
  const [serverCoverage, setServerCoverage] = useState<CoverageReportDto | null>(null);

  async function loadBanks(silent = false) {
    if (!silent) setLoadingList(true);
    try {
      const res = await api.getQuestionBanks();
      setTrackCode(res.trackCode);
      setTrackLabel(res.trackLabel);
      setStorageStatus(res.storageStatus);
      setBanks(res.banks);
      setTopics(res.topics);
      if (res.topics.length > 0 && !res.topics.some((item) => item.id === topicId)) {
        setTopicId(res.topics[0].id);
      }
    } catch (err) {
      if (!silent) {
        setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
      }
    } finally {
      if (!silent) setLoadingList(false);
    }
  }

  useEffect(() => {
    void loadBanks(false);
  }, []);

  useLiveSync(["question_banks", "questions", "topics"], () => {
    void loadBanks(true);
  });

  const expectedTotalParsed = useMemo(() => {
    const val = Number.parseInt(expectedTotalStr, 10);
    return Number.isFinite(val) && val > 0 ? val : null;
  }, [expectedTotalStr]);

  const liveCoverage = useMemo(
    () => computeLiveCoverage(draftQuestions, expectedTotalParsed, serverCoverage),
    [draftQuestions, expectedTotalParsed, serverCoverage],
  );

  async function handleMigrateData() {
    setMigrating(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.seedStorage();
      setStorageStatus(res.storageStatus);
      setSuccessMsg(qb.migrateSuccess);
      await loadBanks(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setMigrating(false);
    }
  }

  function hydrateQuestions(list: BankDraftQuestionDto[]): BankDraftQuestionDto[] {
    return list.map((q, idx) => {
      const nextQ: BankDraftQuestionDto = {
        ...q,
        sourceNumber: q.sourceNumber || String(idx + 1),
        pageNumber: q.pageNumber || 1,
        hasDiagram: Boolean(q.hasDiagram),
        diagramDescription: q.diagramDescription || "",
        diagramVerified: Boolean(q.diagramVerified),
        confidence: q.confidence || "medium",
        notes: q.notes || "",
        options: padOptions(q.options),
      };
      return { ...nextQ, reviewFlags: computeClientFlags(nextQ) };
    });
  }

  function handleFilesSelected(fileList: FileList | null) {
    uploadSeqRef.current += 1;
    const seq = uploadSeqRef.current;
    uploadAbortRef.current?.abort();
    uploadAbortRef.current = null;

    if (stagedUploadIdsRef.current.length > 0) {
      releaseStagedUploads(stagedUploadIdsRef.current);
      stagedUploadIdsRef.current = [];
      setStagedUploadIds([]);
    }

    const files = fileList ? Array.from(fileList) : [];
    setSelectedFiles(files);
    setErrorMsg(null);

    if (files.length === 0) {
      setUploadStatus("idle");
      setUploadProgress(0);
      return;
    }

    const maxFiles = 8;
    const maxBytes = 10 * 1024 * 1024;
    if (files.length > maxFiles) {
      setUploadStatus("error");
      setUploadProgress(0);
      setErrorMsg(qb.tooManyFilesError);
      return;
    }
    if (files.some((f) => f.size > maxBytes)) {
      setUploadStatus("error");
      setUploadProgress(0);
      setErrorMsg(qb.fileTooLargeError);
      return;
    }

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadStatus("uploading");
    setUploadProgress(0);

    void api
      .uploadQuestionBankFiles(
        files,
        (pct) => {
          if (seq !== uploadSeqRef.current) return;
          setUploadProgress(pct);
        },
        controller.signal,
      )
      .then((res) => {
        if (seq !== uploadSeqRef.current) {
          releaseStagedUploads(res.uploads.map((u) => u.uploadId));
          return;
        }
        uploadAbortRef.current = null;
        const ids = res.uploads.map((u) => u.uploadId);
        stagedUploadIdsRef.current = ids;
        setStagedUploadIds(ids);
        setUploadProgress(100);
        setUploadStatus("uploaded");
      })
      .catch((err) => {
        if (seq !== uploadSeqRef.current) return;
        if (err instanceof ApiError && err.code === "ABORTED") return;
        uploadAbortRef.current = null;
        setUploadStatus("error");
        setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
      });
  }

  async function handleExtract(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setConfirmDiscard(false);
    setSkippedConfirmed(false);

    if (uploadStatus === "uploading") {
      setErrorMsg(qb.waitForUploadError);
      return;
    }
    if (title.trim().length < 3) {
      setErrorMsg(qb.titleError);
      return;
    }
    if (selectedFiles.length === 0 && pastedText.trim().length < 20) {
      setErrorMsg(qb.inputError);
      return;
    }

    const useStaged = stagedUploadIds.length > 0;
    const hasFiles = selectedFiles.length > 0;
    setExtracting(true);
    if (hasFiles && !useStaged) {
      setUploadStatus("uploading");
      setUploadProgress(0);
    }
    try {
      const res = await api.extractQuestionBank(
        {
          title: title.trim(),
          topicId,
          text: pastedText.trim() || undefined,
          uploadIds: useStaged ? stagedUploadIds : undefined,
          files: hasFiles && !useStaged ? selectedFiles : undefined,
          scanMode,
          expectedTotal: expectedTotalParsed,
          pageRangeHint: pageRangeHint.trim() || undefined,
        },
        hasFiles && !useStaged
          ? (pct) => {
              setUploadProgress(pct);
              if (pct >= 100) {
                setUploadStatus("uploaded");
              }
            }
          : undefined,
      );
      if (hasFiles) {
        setUploadProgress(100);
        setUploadStatus("uploaded");
      }
      stagedUploadIdsRef.current = [];
      setStagedUploadIds([]);
      setStorageStatus(res.storageStatus);
      setActiveBank(res.bank);
      setActivePersisted(res.persisted);
      setDraftQuestions(hydrateQuestions(res.questions));
      setServerCoverage(res.coverage || null);
      setExtractMeta({
        chars: res.extractedChars,
        method: res.extractionMethod || "text",
        warnings: res.warnings || [],
      });
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (res.persisted) {
        setSuccessMsg(qb.savedDraftNotice);
        await loadBanks(true);
      }
    } catch (err) {
      if (hasFiles && !useStaged) {
        setUploadStatus("error");
      }
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setExtracting(false);
    }
  }

  async function handleAppendPages(files: FileList | null) {
    if (!files || files.length === 0 || !activeBank) return;
    setAppending(true);
    setAppendUploadStatus("uploading");
    setAppendUploadProgress(0);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await api.extractQuestionBank(
        {
          title: activeBank.title,
          topicId: activeBank.topicId,
          files: Array.from(files),
          scanMode: "vision",
          expectedTotal: expectedTotalParsed,
          appendToBankId: activePersisted ? activeBank.id : undefined,
        },
        (pct) => {
          setAppendUploadProgress(pct);
          if (pct >= 100) {
            setAppendUploadStatus("uploaded");
          }
        },
      );
      setAppendUploadProgress(100);
      setAppendUploadStatus("uploaded");
      if (activePersisted && res.persisted) {
        setActiveBank(res.bank);
        setDraftQuestions(hydrateQuestions(res.questions));
        setServerCoverage(res.coverage || null);
      } else {
        setDraftQuestions((prev) => [...prev, ...hydrateQuestions(res.questions)]);
      }
      setSkippedConfirmed(false);
      setSuccessMsg(qb.savedDraftNotice);
      if (appendInputRef.current) appendInputRef.current.value = "";
    } catch (err) {
      setAppendUploadStatus("error");
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setAppending(false);
    }
  }

  async function handleOpenBank(bankId: string) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setConfirmDiscard(false);
    setSkippedConfirmed(false);
    try {
      const res = await api.getQuestionBankDetail(bankId);
      setActiveBank(res.bank);
      setActivePersisted(true);
      setExtractMeta(null);
      setDraftQuestions(hydrateQuestions(res.questions));
      setServerCoverage(res.coverage || null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    }
  }

  function updateQuestion(index: number, patch: Partial<BankDraftQuestionDto>) {
    setDraftQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== index) return q;
        const merged = { ...q, ...patch };
        return { ...merged, reviewFlags: computeClientFlags(merged) };
      }),
    );
  }

  function updateOptionText(qIndex: number, optId: string, text: string) {
    setDraftQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIndex) return q;
        const nextOpts = q.options.map((o) => (o.id === optId ? { ...o, text } : o));
        const merged = { ...q, options: nextOpts };
        return { ...merged, reviewFlags: computeClientFlags(merged) };
      }),
    );
  }

  function removeQuestion(index: number) {
    setDraftQuestions((prev) => prev.filter((_, idx) => idx !== index));
  }

  function addQuestionWithNumber(sourceNumber?: string) {
    if (!activeBank) return;
    const newQ = makeEmptyQuestion(
      activeBank.id,
      activeBank.trackCode,
      activeBank.topicId,
      sourceNumber,
    );
    setDraftQuestions((prev) => {
      const next = [...prev, newQ];
      return next.sort((a, b) => {
        const na = parseLeadingInt(a.sourceNumber || "") ?? 9999;
        const nb = parseLeadingInt(b.sourceNumber || "") ?? 9999;
        return na - nb;
      });
    });
  }

  async function saveActiveDraft(): Promise<boolean> {
    if (!activeBank || !activePersisted) return false;
    setSavingDraft(true);
    setErrorMsg(null);
    try {
      const cleaned = draftQuestions.map((q, idx) => ({
        id: q.id.startsWith("q_bank_") ? q.id : undefined,
        prompt: q.prompt.trim(),
        options: q.options
          .filter((o) => o.text.trim().length > 0)
          .map((o) => ({ id: o.id, text: o.text.trim() })),
        correctOptionId: q.correctOptionId,
        explanation: q.explanation.trim(),
        sourceNumber: q.sourceNumber || String(idx + 1),
        pageNumber: q.pageNumber || 1,
        hasDiagram: Boolean(q.hasDiagram),
        diagramDescription: (q.diagramDescription || "").trim(),
        diagramVerified: Boolean(q.diagramVerified),
        confidence: q.confidence || "medium",
        notes: (q.notes || "").trim(),
      }));
      const res = await api.updateQuestionBank(activeBank.id, {
        title: activeBank.title,
        topicId: activeBank.topicId,
        questions: cleaned,
      });
      setActiveBank(res.bank);
      setServerCoverage(res.coverage || null);
      setSuccessMsg(qb.savedDraftNotice);
      await loadBanks(true);
      return true;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
      return false;
    } finally {
      setSavingDraft(false);
    }
  }

  async function handlePublish() {
    if (!activeBank || !activePersisted) return;
    const anyInvalid = draftQuestions.some((q) => computeClientFlags(q).length > 0);
    if (draftQuestions.length === 0 || anyInvalid) {
      setErrorMsg(qb.fixBeforePublish);
      return;
    }
    if (liveCoverage.missingNumbers.length > 0 && !skippedConfirmed) {
      setErrorMsg(qb.fixBeforePublish);
      return;
    }

    setPublishing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const savedOk = await saveActiveDraft();
      if (!savedOk) return;
      const res = await api.publishQuestionBank(activeBank.id);
      setSuccessMsg(
        `${qb.publishedPrefix} ${res.publishedCount} ${qb.publishedMiddle} ${res.trackLabel} ${qb.publishedSuffix}`,
      );
      setActiveBank(null);
      setDraftQuestions([]);
      setServerCoverage(null);
      setExtractMeta(null);
      setTitle("");
      setPastedText("");
      setExpectedTotalStr("");
      setPageRangeHint("");
      await loadBanks(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setPublishing(false);
    }
  }

  async function handleDeleteBank(bankId: string) {
    setDeletingId(bankId);
    setErrorMsg(null);
    try {
      await api.deleteQuestionBank(bankId);
      setConfirmDeleteId(null);
      if (activeBank?.id === bankId) {
        setActiveBank(null);
        setDraftQuestions([]);
        setServerCoverage(null);
      }
      await loadBanks(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDiscardActive() {
    if (activeBank && activePersisted && activeBank.status === "draft") {
      await handleDeleteBank(activeBank.id);
    } else {
      setActiveBank(null);
      setDraftQuestions([]);
      setServerCoverage(null);
      setExtractMeta(null);
    }
    setConfirmDiscard(false);
  }

  const flaggedCount = draftQuestions.filter((q) => computeClientFlags(q).length > 0).length;
  const hasUnconfirmedMissing = liveCoverage.missingNumbers.length > 0 && !skippedConfirmed;
  const canPublish =
    activePersisted &&
    Boolean(storageStatus?.connected) &&
    draftQuestions.length > 0 &&
    flaggedCount === 0 &&
    !hasUnconfirmedMissing;

  const methodLabel =
    extractMeta?.method === "vision"
      ? qb.visionMethodLabel
      : extractMeta?.method === "hybrid-vision"
        ? qb.hybridMethodLabel
        : qb.textMethodLabel;

  return (
    <section className="relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#0F766E] via-[#4338CA] to-[#047857]" />
      <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
        {/* Header + Locked Track Badge */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <span className="w-11 h-11 rounded-[14px] bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {qb.heading}
              </h2>
              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                {qb.sub}
              </p>
            </div>
          </div>

          {trackLabel && (
            <span className="inline-flex max-w-full items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E0E7FF] dark:bg-[#312E81] text-[#3730A3] dark:text-[#A5B4FC] text-xs font-bold whitespace-normal sm:whitespace-nowrap">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {qb.lockedTrackLabel}: {trackLabel}
              </span>
            </span>
          )}
        </div>

        {/* Storage Status Banner + One-Click Migration when tables are empty */}
        {storageStatus && !storageStatus.connected && (
          <div className="p-4 rounded-[14px] bg-[#FFFBEB] dark:bg-[#332106] border border-[#FDE68A] dark:border-[#92400E] flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-[#92400E] dark:text-[#FCD34D]">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <Database className="w-5 h-5 shrink-0 mt-0.5" />
              <p>
                {storageStatus.mode === "schema_missing"
                  ? qb.schemaMissingNotice
                  : storageStatus.mode === "empty"
                    ? qb.emptyStorageNotice
                    : qb.previewOnlyNotice}
              </p>
            </div>
            {storageStatus.mode === "empty" && (
              <button
                type="button"
                disabled={migrating}
                onClick={() => void handleMigrateData()}
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#0F766E] hover:bg-[#005C55] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
              >
                {migrating && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{migrating ? qb.migratingBtn : qb.migrateBtn}</span>
              </button>
            )}
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-4 rounded-[14px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-base font-medium text-[#BE123C] dark:text-[#FDA4AF]"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-4 rounded-[14px] bg-[#ECFDF5] dark:bg-[#063729] border border-[#A7F3D0] dark:border-[#047857] text-base font-medium text-[#047857] dark:text-[#6EE7B7] flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Upload / Extract Form */}
        {!activeBank && (
          <form onSubmit={handleExtract} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="qb-title"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                >
                  {qb.titleLabel}
                </label>
                <input
                  id="qb-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={qb.titlePlaceholder}
                  className="w-full min-h-[48px] px-4 py-2 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>

              <div>
                <label
                  htmlFor="qb-topic"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                >
                  {qb.topicLabel}
                </label>
                <select
                  id="qb-topic"
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                  className="w-full min-h-[48px] px-4 py-2 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {topics.map((item) => (
                    <option key={item.id} value={item.id}>
                      {lang === "bn" ? item.topicBn : item.topicEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="qb-scan-mode"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                >
                  {qb.scanModeLabel}
                </label>
                <select
                  id="qb-scan-mode"
                  value={scanMode}
                  onChange={(e) => setScanMode(e.target.value as "auto" | "vision" | "text")}
                  className="w-full min-h-[48px] px-4 py-2 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  <option value="auto">{qb.scanAuto}</option>
                  <option value="vision">{qb.scanVision}</option>
                  <option value="text">{qb.scanText}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="qb-expected"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                >
                  {qb.expectedTotalLabel}
                </label>
                <input
                  id="qb-expected"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={300}
                  value={expectedTotalStr}
                  onChange={(e) => setExpectedTotalStr(e.target.value)}
                  placeholder={qb.expectedPlaceholder}
                  className="w-full min-h-[48px] px-4 py-2 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>

              <div>
                <label
                  htmlFor="qb-pages"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                >
                  {qb.pageRangeLabel}
                </label>
                <input
                  id="qb-pages"
                  type="text"
                  value={pageRangeHint}
                  onChange={(e) => setPageRangeHint(e.target.value)}
                  placeholder={qb.pageRangePlaceholder}
                  className="w-full min-h-[48px] px-4 py-2 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="qb-file"
                className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
              >
                {qb.fileLabel}
              </label>
              <div className="flex items-center gap-2 min-h-[48px] pl-3 pr-3 py-1.5 rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] focus-within:ring-2 focus-within:ring-[#005C55]/25 focus-within:border-[#005C55] dark:focus-within:border-[#5EEAD4]">
                <input
                  ref={fileInputRef}
                  id="qb-file"
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,application/pdf,image/png,image/jpeg,image/webp,text/plain"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="flex-1 min-w-0 bg-transparent border-0 p-0 text-base text-[#0F172A] dark:text-[#F1F5F9] file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:bg-[#CCFBF1] file:text-[#005C55] file:font-semibold file:text-sm cursor-pointer focus:outline-none"
                />
                <UploadProgressRing
                  status={uploadStatus}
                  progress={uploadProgress}
                  uploadingLabel={qb.uploadingLabel}
                  uploadedLabel={qb.uploadedLabel}
                  failedLabel={qb.uploadFailedLabel}
                />
              </div>
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mt-1.5">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} ${qb.selectedFilesUnit}: ${selectedFiles.map((f) => f.name).join(", ")}`
                  : qb.fileHelper}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="qb-paste"
                  className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {qb.pasteLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setShowFormatGuide((prev) => !prev)}
                  className="min-h-[36px] px-2.5 text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4] inline-flex items-center gap-1"
                >
                  <span>{qb.detailsLabel}</span>
                  {showFormatGuide ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {showFormatGuide && (
                <p className="mb-2 p-3 rounded-[12px] bg-[#F1F5F4] dark:bg-[#162026] text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  {qb.formatHint}
                </p>
              )}
              <textarea
                id="qb-paste"
                rows={4}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={qb.pastePlaceholder}
                className="w-full px-4 py-3 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>

            <button
              type="submit"
              disabled={extracting || uploadStatus === "uploading"}
              className="min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 transition-colors"
            >
              {extracting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{extracting ? qb.extractingBtn : qb.extractBtn}</span>
            </button>
          </form>
        )}

        {/* Mandatory Coverage Tracker + Review Panel */}
        {activeBank && (
          <div className="space-y-5 pt-2 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {qb.reviewHeading}: {activeBank.title}
                </h3>
                <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                  {qb.reviewSub}
                </p>
                {extractMeta && (
                  <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mt-1">
                    {methodLabel} · {qb.discardedFileNote}
                  </p>
                )}
              </div>

              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  flaggedCount === 0 && !hasUnconfirmedMissing
                    ? "bg-[#ECFDF5] dark:bg-[#063729] border-[#A7F3D0] dark:border-[#047857] text-[#047857] dark:text-[#6EE7B7]"
                    : "bg-[#FFFBEB] dark:bg-[#332106] border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]"
                }`}
              >
                {draftQuestions.length - flaggedCount}/{draftQuestions.length}{" "}
                {qb.readyLabel}
              </span>
            </div>

            {/* Coverage Tracker Card */}
            <div className="p-4 rounded-[16px] bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {qb.coverageHeading}:{" "}
                  <span className="tabular-nums text-[#005C55] dark:text-[#5EEAD4]">
                    {liveCoverage.extractedCount}
                    {liveCoverage.expectedTotal ? ` / ${liveCoverage.expectedTotal}` : ""}
                  </span>
                </span>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="px-2.5 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] text-[#334155] dark:text-[#CBD5E1]">
                    {qb.diagramsLabel}: {liveCoverage.diagramCount}
                  </span>
                  {liveCoverage.lowConfidenceCount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-[#FFFBEB] dark:bg-[#332106] border border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]">
                      {qb.lowClarityLabel}: {liveCoverage.lowConfidenceCount}
                    </span>
                  )}
                  {liveCoverage.duplicateNumbers.length > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-[#BE123C] dark:text-[#FDA4AF]">
                      {qb.duplicateLabel}:{" "}
                      {liveCoverage.duplicateNumbers.map((n) => `Q${n}`).join(", ")}
                    </span>
                  )}
                </div>
              </div>

              {liveCoverage.pageSummaries.length > 0 && (
                <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                  {qb.pageBreakdownLabel}:{" "}
                  {liveCoverage.pageSummaries
                    .map(
                      (p) =>
                        `${qb.pageShort}${p.pageNumber} (${p.foundCount}${p.hasDiagrams ? " · diagram" : ""})`,
                    )
                    .join(" · ")}
                </p>
              )}

              {liveCoverage.missingNumbers.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#BE123C] dark:text-[#FDA4AF] inline-flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {qb.missingLabel}:
                    </span>
                    {liveCoverage.missingNumbers.slice(0, 12).map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => addQuestionWithNumber(String(num))}
                        className="min-h-[36px] px-3 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#FECDD3] dark:border-[#881337] text-xs font-bold text-[#BE123C] dark:text-[#FDA4AF] hover:bg-[#FFF1F2]"
                      >
                        + {qb.addMissingBtn} Q{num}
                      </button>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skippedConfirmed}
                      onChange={(e) => setSkippedConfirmed(e.target.checked)}
                      className="w-4 h-4 accent-[#0F766E]"
                    />
                    <span>{qb.confirmSkippedLabel}</span>
                  </label>
                </div>
              )}

              {/* Append More Pages (for accurate small-batch scanning of big papers) */}
              <div className="pt-1 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47] flex flex-wrap items-center justify-between gap-3">
                <input
                  ref={appendInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => void handleAppendPages(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={appending}
                  onClick={() => appendInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5"
                >
                  {appending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FilePlus2 className="w-3.5 h-3.5" />
                  )}
                  <span>{appending ? qb.appendingPagesBtn : qb.appendPagesBtn}</span>
                </button>
                <UploadProgressRing
                  status={appendUploadStatus}
                  progress={appendUploadProgress}
                  uploadingLabel={qb.uploadingLabel}
                  uploadedLabel={qb.uploadedLabel}
                  failedLabel={qb.uploadFailedLabel}
                />
              </div>
            </div>

            <div className="space-y-4">
              {draftQuestions.map((q, idx) => {
                const flags = computeClientFlags(q);
                const isReady = flags.length === 0;
                const confLabel =
                  q.confidence === "high"
                    ? qb.confidenceHigh
                    : q.confidence === "low"
                      ? qb.confidenceLow
                      : qb.confidenceMedium;
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-[16px] border space-y-3 ${
                      isReady
                        ? "bg-[#F7FAF8] dark:bg-[#162026] border-[#CBD5E1] dark:border-[#2D3D47]"
                        : "bg-[#FFFBEB]/60 dark:bg-[#332106]/40 border-[#FDE68A] dark:border-[#92400E]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          <span>{qb.sourceNumberLabel}</span>
                          <input
                            type="text"
                            value={q.sourceNumber || ""}
                            onChange={(e) =>
                              updateQuestion(idx, { sourceNumber: e.target.value })
                            }
                            className="w-14 min-h-[34px] px-2 py-0.5 text-xs font-bold rounded-lg border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#0B1114]"
                          />
                        </label>
                        <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          {qb.pageShort}{q.pageNumber || 1}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                            isReady
                              ? "bg-[#ECFDF5] dark:bg-[#063729] border-[#A7F3D0] dark:border-[#047857] text-[#047857] dark:text-[#6EE7B7]"
                              : "bg-[#FFF1F2] dark:bg-[#3B121D] border-[#FECDD3] dark:border-[#881337] text-[#BE123C] dark:text-[#FDA4AF]"
                          }`}
                        >
                          {isReady ? qb.readyLabel : qb.needsFixLabel}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            q.confidence === "low"
                              ? "bg-[#FFFBEB] dark:bg-[#332106] border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]"
                              : "bg-[#FFFFFF] dark:bg-[#11191E] border-[#CBD5E1] dark:border-[#2D3D47] text-[#334155] dark:text-[#CBD5E1]"
                          }`}
                        >
                          {confLabel}
                        </span>
                        {q.hasDiagram && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E0E7FF] dark:bg-[#312E81] text-[#3730A3] dark:text-[#A5B4FC] inline-flex items-center gap-1">
                            <ImageIcon className="w-3 h-3" />
                            {qb.diagramBadge}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => removeQuestion(idx)}
                        className="min-h-[40px] px-3 rounded-full text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF] hover:bg-[#FFF1F2] dark:hover:bg-[#3B121D] inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{qb.removeBtn}</span>
                      </button>
                    </div>

                    {flags.length > 0 && (
                      <p className="text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF]">
                        {flags.join(" ")}
                      </p>
                    )}

                    {q.notes && (
                      <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                        {q.notes}
                      </p>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
                        {qb.promptLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={q.prompt}
                        onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-base rounded-[12px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                      />
                    </div>

                    {/* Diagram toggle & description */}
                    <div className="space-y-2 p-3 rounded-[12px] bg-[#EEF2FF]/60 dark:bg-[#1E1B4B]/40 border border-[#C7D2FE] dark:border-[#3730A3]/60">
                      <label className="flex items-center gap-2 text-xs font-bold text-[#3730A3] dark:text-[#A5B4FC] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(q.hasDiagram)}
                          onChange={(e) =>
                            updateQuestion(idx, {
                              hasDiagram: e.target.checked,
                              diagramVerified: e.target.checked ? Boolean(q.diagramVerified) : false,
                            })
                          }
                          className="w-4 h-4 accent-[#4338CA]"
                        />
                        <span>{qb.diagramToggleLabel}</span>
                      </label>

                      {q.hasDiagram && (
                        <div className="space-y-2 pt-1">
                          <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                            {qb.diagramDescLabel}
                          </label>
                          <textarea
                            rows={2}
                            value={q.diagramDescription || ""}
                            placeholder={qb.diagramDescPlaceholder}
                            onChange={(e) =>
                              updateQuestion(idx, {
                                diagramDescription: e.target.value,
                                diagramVerified: false,
                              })
                            }
                            className="w-full px-3 py-2 text-sm rounded-[10px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                          />
                          <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(q.diagramVerified)}
                              onChange={(e) =>
                                updateQuestion(idx, { diagramVerified: e.target.checked })
                              }
                              className="w-4 h-4 accent-[#0F766E]"
                            />
                            <span>{qb.diagramVerifiedLabel}</span>
                          </label>
                        </div>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt) => (
                        <div key={opt.id} className="flex items-center gap-2">
                          <span className="w-7 text-xs font-bold uppercase text-[#334155] dark:text-[#CBD5E1] shrink-0">
                            {opt.id})
                          </span>
                          <input
                            type="text"
                            value={opt.text}
                            aria-label={`${qb.optionsLabel} ${opt.id.toUpperCase()}`}
                            onChange={(e) => updateOptionText(idx, opt.id, e.target.value)}
                            className="w-full min-h-[44px] px-3 py-1.5 text-base rounded-[12px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
                          {qb.correctLabel}
                        </label>
                        <select
                          value={q.correctOptionId}
                          onChange={(e) =>
                            updateQuestion(idx, { correctOptionId: e.target.value })
                          }
                          className="w-full min-h-[44px] px-3 py-1.5 text-base rounded-[12px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          <option value="">{qb.selectAnswer}</option>
                          {q.options
                            .filter((o) => o.text.trim().length > 0)
                            .map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.id.toUpperCase()}) {o.text.slice(0, 48)}
                              </option>
                            ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
                          {qb.explanationLabel}
                        </label>
                        <input
                          type="text"
                          value={q.explanation}
                          onChange={(e) =>
                            updateQuestion(idx, { explanation: e.target.value })
                          }
                          className="w-full min-h-[44px] px-3 py-1.5 text-base rounded-[12px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => addQuestionWithNumber(String(draftQuestions.length + 1))}
                className="min-h-[48px] px-5 py-2.5 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#162026] hover:bg-[#F1F5F4] dark:hover:bg-[#1C2830] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{qb.addQuestionBtn}</span>
              </button>

              {activePersisted && storageStatus?.connected && (
                <button
                  type="button"
                  disabled={savingDraft || publishing}
                  onClick={() => void saveActiveDraft()}
                  className="min-h-[48px] px-5 py-2.5 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F1F5F4] dark:bg-[#162026] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-2"
                >
                  {savingDraft && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{savingDraft ? qb.savingDraftBtn : qb.saveDraftBtn}</span>
                </button>
              )}

              <button
                type="button"
                disabled={!canPublish || publishing || savingDraft}
                onClick={() => void handlePublish()}
                className="min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-50 text-white font-semibold text-base inline-flex items-center gap-2"
              >
                {publishing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{publishing ? qb.publishingBtn : qb.publishBtn}</span>
              </button>

              {confirmDiscard ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF]">
                    {qb.confirmDiscard}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDiscardActive()}
                    className="min-h-[44px] px-4 rounded-full bg-[#BE123C] text-white text-sm font-semibold"
                  >
                    {qb.confirmBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDiscard(false)}
                    className="min-h-[44px] px-4 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                  >
                    {qb.cancelBtn}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDiscard(true)}
                  className="min-h-[48px] px-4 py-2 text-sm font-semibold text-[#64748B] dark:text-[#94A3B8] hover:text-[#BE123C]"
                >
                  {qb.discardBtn}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Existing Saved Banks for This Track */}
        <div className="pt-4 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47] space-y-3">
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {qb.existingHeading} {trackCode ? `(${trackLabel || trackCode})` : ""}
          </h3>

          {loadingList ? (
            <div className="h-16 rounded-[14px] bg-[#F1F5F4] dark:bg-[#162026] skeleton-shimmer" />
          ) : banks.length === 0 ? (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              {qb.emptyBanks}
            </p>
          ) : (
            <div className="space-y-2.5">
              {banks.map((bank) => (
                <div
                  key={bank.id}
                  className="p-4 rounded-[14px] bg-[#F1F5F4]/70 dark:bg-[#162026] border border-[#CBD5E1]/80 dark:border-[#2D3D47] flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {bank.title}
                      </p>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          bank.status === "published"
                            ? "bg-[#ECFDF5] dark:bg-[#063729] border-[#A7F3D0] dark:border-[#047857] text-[#047857] dark:text-[#6EE7B7]"
                            : "bg-[#FFFBEB] dark:bg-[#332106] border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]"
                        }`}
                      >
                        {bank.status === "published"
                          ? qb.publishedStatus
                          : qb.draftStatus}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-0.5 tabular-nums">
                      {bank.topicId} · {bank.questionCount}{" "}
                      {bank.questionCount === 1 ? qb.questionSingle : qb.questionsUnit} ·{" "}
                      {formatShortDate(bank.publishedAt || bank.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleOpenBank(bank.id)}
                      className="min-h-[44px] px-4 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                    >
                      {qb.reviewBtn}
                    </button>

                    {confirmDeleteId === bank.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === bank.id}
                          onClick={() => void handleDeleteBank(bank.id)}
                          className="min-h-[44px] px-3.5 rounded-full bg-[#BE123C] text-white text-xs font-semibold"
                        >
                          {qb.confirmBtn}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] px-3.5 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          {qb.cancelBtn}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(bank.id)}
                        className="min-h-[44px] px-3.5 rounded-full text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF] hover:bg-[#FFF1F2] dark:hover:bg-[#3B121D]"
                      >
                        {qb.deleteBtn}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
