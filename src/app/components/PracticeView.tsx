import {
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Award,
  Brain,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Gauge,
  Loader2,
  Map,
  RotateCcw,
  Sigma,
  XCircle,
} from "lucide-react";
import { TOPICS_CATALOG } from "../../../data/questionBank";
import {
  api,
  type PracticeStartDto,
  type PracticeSubmitDto,
} from "../api";
import { formatMemorySummaryLines } from "../formatMemory";
import { UI_TEXT, type Lang } from "../i18n";
import { StatusChip, getSubjectAccent } from "./StatusChip";

const MasteryConfetti = lazy(() => import("./MasteryConfetti"));

const SLOT_LETTERS = ["A", "B", "C", "D"] as const;

function getTopicIcon(topicId: string) {
  if (topicId === "algebra") return Sigma;
  if (topicId === "motion") return Gauge;
  if (topicId === "acids") return FlaskConical;
  return Calculator;
}

interface PracticeViewProps {
  initialTopic: string;
  lang: Lang;
  onOpenMastery?: () => void;
}

export function PracticeView({
  initialTopic,
  lang,
  onOpenMastery,
}: PracticeViewProps) {
  const t = UI_TEXT[lang];
  const [topic, setTopic] = useState(initialTopic || "Fractions");
  const [excludeByTopic, setExcludeByTopic] = useState<Record<string, string[]>>({});
  const [session, setSession] = useState<PracticeStartDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedOption, setSelectedOption] = useState<string>("");
  const [reasoning, setReasoning] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<PracticeSubmitDto | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showBriefing, setShowBriefing] = useState(false);

  const requestSeqRef = useRef(0);
  const saveSeqRef = useRef(0);
  const submittingRef = useRef(false);

  async function loadQuestion(
    targetTopic: string,
    excluded: string[] = [],
    resetRotation = false,
  ) {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    setSaveStatus("idle");
    setSaveError(null);
    setSelectedOption("");
    setReasoning("");
    setFormError(null);

    try {
      const data = await api.startPractice({
        topic: targetTopic,
        lang,
        excludeQuestionIds: excluded,
        resetRotation,
      });
      if (seq !== requestSeqRef.current) {
        return;
      }
      setSession(data);
      if (data.question) {
        const qId = data.question.id;
        setExcludeByTopic((prev) => {
          const cur = prev[targetTopic] || [];
          if (cur.includes(qId)) return prev;
          return { ...prev, [targetTopic]: [...cur, qId] };
        });
      }
    } catch (err) {
      if (seq !== requestSeqRef.current) {
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    const next = initialTopic || "Fractions";
    setTopic(next);
    setSession(null);
    void loadQuestion(next, excludeByTopic[next] || []);
  }, [initialTopic]);

  function handleTopicChange(nextTopic: string) {
    if (submitting) return;
    setTopic(nextTopic);
    setSession(null);
    void loadQuestion(nextTopic, excludeByTopic[nextTopic] || []);
  }

  async function handlePracticeAgain() {
    setExcludeByTopic((prev) => ({ ...prev, [topic]: [] }));
    await loadQuestion(topic, [], true);
  }

  async function runBackgroundSave(params: {
    questionId: string;
    selectedOptionId: string;
    reasoningText: string;
    feedback: PracticeSubmitDto;
  }) {
    const saveSeq = ++saveSeqRef.current;
    setSaveStatus("saving");
    setSaveError(null);
    try {
      const saved = await api.savePracticeAttempt({
        questionId: params.questionId,
        selectedOptionId: params.selectedOptionId,
        reasoning: params.reasoningText,
        lang,
        misconceptionId: params.feedback.misconceptionId,
        misconceptionLabel: params.feedback.misconceptionLabel,
      });
      if (saveSeq !== saveSeqRef.current) {
        return;
      }
      setResult((prev) =>
        prev
          ? {
              ...prev,
              deferredSave: false,
              attempt: saved.attempt,
              state: saved.state,
              masteredNow: saved.masteredNow,
              previousMemoryCorrected: saved.previousMemoryCorrected,
            }
          : prev,
      );
      setSaveStatus("saved");
    } catch (err) {
      if (saveSeq !== saveSeqRef.current) {
        return;
      }
      setSaveStatus("error");
      setSaveError(err instanceof Error ? err.message : t.common.genericError);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!session || !session.question || submittingRef.current || submitting || result) return;

    if (!selectedOption) {
      setFormError(t.practice.optionError);
      return;
    }
    if (reasoning.trim().length < 4) {
      setFormError(t.practice.reasoningError);
      return;
    }

    submittingRef.current = true;
    setFormError(null);
    setSubmitting(true);
    const activeQuestionId = session.question.id;
    const chosenOption = selectedOption;
    const trimmedReasoning = reasoning.trim();
    try {
      const res = await api.submitPractice({
        questionId: activeQuestionId,
        selectedOptionId: chosenOption,
        reasoning: trimmedReasoning,
        lang,
        deferSave: true,
      });
      setResult(res);
      setExcludeByTopic((prev) => {
        const cur = prev[topic] || [];
        if (cur.includes(activeQuestionId)) return prev;
        return { ...prev, [topic]: [...cur, activeQuestionId] };
      });
      setSubmitting(false);
      submittingRef.current = false;

      if (res.deferredSave) {
        void runBackgroundSave({
          questionId: activeQuestionId,
          selectedOptionId: chosenOption,
          reasoningText: trimmedReasoning,
          feedback: res,
        });
      } else {
        setSaveStatus("saved");
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.common.genericError);
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const currentExcluded = excludeByTopic[topic] || [];
  const topicMeta =
    TOPICS_CATALOG.find((item) => item.topicEn === topic) || TOPICS_CATALOG[0];
  const accent = getSubjectAccent(topicMeta.accentKey);
  const progressPercent = session
    ? Math.min(
        100,
        Math.round(
          (session.servedCount / Math.max(1, session.totalInTopic)) * 100,
        ),
      )
    : 0;

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
          {t.practice.heading}
        </h1>
        <div
          role="tablist"
          aria-label={t.practice.topicLabel}
          className="flex sm:inline-flex flex-wrap items-center gap-1 p-1.5 bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] sm:rounded-full shadow-xs mt-4 w-full sm:w-auto"
        >
          {TOPICS_CATALOG.map((item) => {
            const active = topic === item.topicEn;
            const TopicIcon = getTopicIcon(item.id);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                disabled={submitting}
                aria-selected={active}
                onClick={() => handleTopicChange(item.topicEn)}
                className={`min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-full inline-flex items-center gap-1.5 sm:gap-2 transition-all duration-150 whitespace-nowrap ${
                  active
                    ? "bg-gradient-to-r from-[#0F766E] to-[#047857] text-white shadow-sm"
                    : "text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F4] dark:hover:bg-[#162026]"
                }`}
              >
                <TopicIcon className="w-4 h-4 shrink-0" />
                <span>{lang === "bn" ? item.topicBn : item.topicEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-[20px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-base font-medium text-[#BE123C] dark:text-[#FDA4AF]">
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={() => void loadQuestion(topic, currentExcluded)}
            className="min-h-[44px] px-5 py-2 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#FECDD3] dark:border-[#881337] text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF]"
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.practice.loadingQuestion}</span>
          </div>
          <div className="h-7 w-3/4 bg-[#E8EEEC] dark:bg-[#1C2830] rounded-lg skeleton-shimmer" />
          <div className="grid sm:grid-cols-2 gap-3.5 pt-1">
            <div className="h-16 bg-[#F1F5F4] dark:bg-[#162026] rounded-[16px] skeleton-shimmer" />
            <div className="h-16 bg-[#F1F5F4] dark:bg-[#162026] rounded-[16px] skeleton-shimmer" />
            <div className="h-16 bg-[#F1F5F4] dark:bg-[#162026] rounded-[16px] skeleton-shimmer" />
            <div className="h-16 bg-[#F1F5F4] dark:bg-[#162026] rounded-[16px] skeleton-shimmer" />
          </div>
          <div className="h-16 w-full bg-[#F1F5F4] dark:bg-[#162026] rounded-[14px] skeleton-shimmer" />
        </div>
      ) : session?.exhausted || !session?.question ? (
        <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-8 sm:p-10 shadow-sm text-center max-w-2xl mx-auto space-y-5 animate-pop-in">
          <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#0F766E] to-[#047857] text-white flex items-center justify-center shadow-sm">
            <Award className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t.practice.exhaustedTitle}
            </h2>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
              {t.practice.exhaustedSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void handlePracticeAgain()}
              className="min-h-[48px] px-6 py-3 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] text-white font-semibold text-base inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.practice.practiceAgainBtn}</span>
            </button>

            {onOpenMastery && (
              <button
                type="button"
                onClick={onOpenMastery}
                className="min-h-[48px] px-6 py-3 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F1F5F4] dark:bg-[#162026] hover:bg-[#E8EEEC] dark:hover:bg-[#1C2830] text-[#0F172A] dark:text-[#F1F5F9] font-semibold text-base inline-flex items-center gap-2 transition-colors"
              >
                <Map className="w-4 h-4" />
                <span>{t.practice.viewMasteryBtn}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5 animate-fade-up">
          {/* Target Focus Banner */}
          <div className="bg-[#CCFBF1]/40 dark:bg-[#115E59]/25 border border-[#99F6E4] dark:border-[#0F766E] rounded-[20px] p-4 sm:px-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#0F172A] dark:text-[#F1F5F9]">
                <span className="w-9 h-9 rounded-full bg-[#005C55] dark:bg-[#5EEAD4] text-[#FFFFFF] dark:text-[#042F2E] flex items-center justify-center shrink-0">
                  <Brain className="w-4 h-4" />
                </span>
                <span className="font-bold">{t.practice.memoryChip}:</span>
                <span className="text-[#334155] dark:text-[#CBD5E1] font-medium">
                  {session.targetedMisconception
                    ? session.targetedMisconception.misconceptionLabel
                    : session.hasMemory
                      ? t.practice.priorHistory
                      : t.practice.diagnosticBaseline}
                </span>
                {session.targetedMisconception && (
                  <StatusChip
                    status={session.targetedMisconception.status}
                    lang={lang}
                  />
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowBriefing((prev) => !prev)}
                className="min-h-[40px] px-3 py-1.5 rounded-full text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4] hover:bg-[#FFFFFF]/70 dark:hover:bg-[#11191E]/60 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>{t.practice.briefingToggle}</span>
                {showBriefing ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {showBriefing && (() => {
              const target = session.targetedMisconception;
              const leadPrefix = target
                ? target.status === "mastered"
                  ? t.practice.whyMasteredPrefix
                  : target.status === "improving"
                    ? t.practice.whyImprovingPrefix
                    : t.practice.whyTargetPrefix
                : null;
              const briefingLines = formatMemorySummaryLines(session.briefingUsed, lang);
              return (
                <div className="mt-3 p-4 rounded-[14px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] text-sm text-[#334155] dark:text-[#CBD5E1] space-y-2.5 animate-fade-up">
                  {target ? (
                    <p className="leading-relaxed text-[#0F172A] dark:text-[#F1F5F9]">
                      <span className="font-semibold">{leadPrefix}</span>{" "}
                      {target.misconceptionLabel}
                    </p>
                  ) : briefingLines.length === 0 ? (
                    <p className="leading-relaxed">{t.practice.whyBaselineHint}</p>
                  ) : null}
                  {briefingLines.length > 0 && (
                    <ul className="space-y-1.5 list-disc pl-5 leading-relaxed">
                      {briefingLines.slice(0, 5).map((line, idx) => (
                        <li key={`${idx}_${line.slice(0, 24)}`}>{line}</li>
                      ))}
                    </ul>
                  )}
                  {session.syllabusExcerpt && (
                    <p className="text-xs text-[#334155] dark:text-[#CBD5E1] pt-1.5 border-t border-[#CBD5E1]/60 dark:border-[#2D3D47]">
                      <span className="font-bold">{t.practice.syllabusLabel}:</span>{" "}
                      {session.syllabusExcerpt}
                    </p>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Single Question Card */}
          <form
            onSubmit={handleSubmit}
            className={`relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-md ${
              result && !result.correct ? "animate-shake" : ""
            }`}
          >
            {/* Top Progress Strip */}
            <div className="w-full h-1.5 bg-[#E8EEEC] dark:bg-[#1C2830]">
              <div
                className={`h-full bg-gradient-to-r ${accent.bar} transition-[width] duration-300 ease-out`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="p-4 sm:p-8 space-y-5 sm:space-y-6">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-3 py-0.5 rounded-full border text-xs font-semibold ${accent.badge}`}
                    >
                      {lang === "bn"
                        ? session.question.subjectBn
                        : session.question.subject}{" "}
                      ·{" "}
                      {lang === "bn"
                        ? session.question.topicBn
                        : session.question.topic}
                    </span>
                    <span className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                      {session.question.examTag}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-bold tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                    {t.practice.questionCounter} {session.servedCount} /{" "}
                    {session.totalInTopic}
                  </span>
                </div>

                <p className="text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4] mb-2">
                  {session.tutorOpener}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                  {lang === "bn"
                    ? session.question.promptBn
                    : session.question.promptEn}
                </h2>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                {session.question.options.map((opt, idx) => {
                  const isSelected = selectedOption === opt.id;
                  const isCorrectOpt =
                    result && opt.id === result.correctOptionId;
                  const isWrongSelected =
                    result && isSelected && !result.correct;
                  const slotLetter = SLOT_LETTERS[idx] ?? String(idx + 1);

                  let borderStyle =
                    "border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#162026] hover:border-[#005C55] dark:hover:border-[#5EEAD4]";
                  let badgeStyle =
                    "border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] text-[#334155] dark:text-[#CBD5E1]";

                  if (isCorrectOpt) {
                    borderStyle =
                      "border-[#047857] dark:border-[#6EE7B7] bg-[#ECFDF5] dark:bg-[#063729]";
                    badgeStyle =
                      "border-[#047857] bg-[#047857] text-white";
                  } else if (isWrongSelected) {
                    borderStyle =
                      "border-[#BE123C] dark:border-[#FDA4AF] bg-[#FFF1F2] dark:bg-[#3B121D]";
                    badgeStyle =
                      "border-[#BE123C] bg-[#BE123C] text-white";
                  } else if (isSelected) {
                    borderStyle =
                      "border-[#005C55] dark:border-[#5EEAD4] bg-[#CCFBF1]/45 dark:bg-[#115E59]/45 ring-2 ring-[#005C55]/25 dark:ring-[#5EEAD4]/25";
                    badgeStyle =
                      "border-[#005C55] bg-[#005C55] dark:border-[#5EEAD4] dark:bg-[#5EEAD4] text-white dark:text-[#042F2E]";
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(result) || submitting}
                      onClick={() => {
                        setSelectedOption(opt.id);
                        if (formError) setFormError(null);
                      }}
                      className={`min-h-[58px] text-left p-4 rounded-[16px] border text-base font-medium text-[#0F172A] dark:text-[#F1F5F9] transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3 ${borderStyle}`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${badgeStyle}`}
                        >
                          {slotLetter}
                        </span>
                        <span className="break-words">
                          {lang === "bn" ? opt.textBn : opt.textEn}
                        </span>
                      </span>
                      {isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 text-[#047857] dark:text-[#6EE7B7] shrink-0 animate-pop-in" />
                      )}
                      {isWrongSelected && (
                        <XCircle className="w-5 h-5 text-[#BE123C] dark:text-[#FDA4AF] shrink-0 animate-pop-in" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="reasoning-input"
                  className="block text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-2"
                >
                  {t.practice.reasoningLabel}
                </label>
                <textarea
                  id="reasoning-input"
                  rows={2}
                  disabled={Boolean(result) || submitting}
                  value={reasoning}
                  onChange={(e) => {
                    setReasoning(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t.practice.reasoningPlaceholder}
                  className="w-full min-h-[60px] px-4 py-3 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8]"
                />
              </div>

              {formError && (
                <p
                  className="text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF] animate-shake"
                  role="alert"
                >
                  {formError}
                </p>
              )}

              {submitting && (
                <div className="flex items-center gap-2 text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4] animate-pulse">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t.practice.loadingQuestion}</span>
                </div>
              )}

              {!result ? (
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {submitting
                      ? t.practice.submittingBtn
                      : t.practice.submitBtn}
                  </span>
                </button>
              ) : (
                <div className="pt-5 border-t border-[#CBD5E1]/80 dark:border-[#2D3D47] space-y-5 animate-pop-in">
                  {result.masteredNow && (
                    <Suspense fallback={null}>
                      <MasteryConfetti />
                    </Suspense>
                  )}

                  <div
                    className={`p-5 rounded-[16px] border space-y-4 ${
                      result.correct
                        ? "bg-[#ECFDF5] dark:bg-[#063729]/60 border-[#A7F3D0] dark:border-[#065F46] text-[#0F172A] dark:text-[#F1F5F9]"
                        : "bg-[#FFF1F2] dark:bg-[#3B121D]/60 border-[#FECDD3] dark:border-[#881337] text-[#0F172A] dark:text-[#F1F5F9]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-bold text-base">
                        {result.correct ? (
                          <CheckCircle2 className="w-5 h-5 text-[#047857] dark:text-[#6EE7B7]" />
                        ) : (
                          <XCircle className="w-5 h-5 text-[#BE123C] dark:text-[#FDA4AF]" />
                        )}
                        <span
                          className={
                            result.correct
                              ? "text-[#047857] dark:text-[#6EE7B7]"
                              : "text-[#BE123C] dark:text-[#FDA4AF]"
                          }
                        >
                          {result.correct
                            ? t.practice.correctBanner
                            : t.practice.incorrectBanner}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                            result.usedFallback
                              ? "bg-[#FFFBEB] dark:bg-[#332106] border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]"
                              : "bg-[#CCFBF1] dark:bg-[#115E59] border-[#99F6E4] dark:border-[#0F766E] text-[#005C55] dark:text-[#CCFBF1]"
                          }`}
                        >
                          {result.usedFallback
                            ? t.practice.offlineMode
                            : t.practice.aiAssisted}
                        </span>
                        {saveStatus === "saving" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#99F6E4] dark:border-[#0F766E] text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4]">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{t.practice.savingState}</span>
                          </span>
                        ) : saveStatus === "error" ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (!session.question) return;
                              void runBackgroundSave({
                                questionId: session.question.id,
                                selectedOptionId: selectedOption,
                                reasoningText: reasoning.trim(),
                                feedback: result,
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF]"
                            title={saveError || undefined}
                          >
                            <span>{t.practice.saveFailed} · {t.practice.saveRetry}</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#A7F3D0] dark:border-[#065F46] text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.practice.savedState}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-base text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                      {result.feedbackText}
                    </p>

                    <div className="grid sm:grid-cols-2 gap-3 p-4 rounded-[12px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1]/70 dark:border-[#2D3D47] text-sm tabular-nums">
                      <div>
                        <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          {t.practice.diagnosisLabel}
                        </p>
                        <p className="font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                          {result.misconceptionLabel}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center sm:justify-end gap-2.5">
                        <span className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          {t.practice.streakProgress}:
                        </span>
                        {result.state ? (
                          <>
                            <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                              {result.state.streak} / 2
                            </span>
                            <StatusChip status={result.state.status} lang={lang} />
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4]">
                            {saveStatus === "error"
                              ? t.practice.saveFailed
                              : t.practice.savingState}
                          </span>
                        )}
                      </div>
                    </div>

                    {result.masteredNow && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-[#047857] dark:text-[#6EE7B7]">
                          {t.practice.masteredBanner}
                        </p>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                            result.previousMemoryCorrected
                              ? "bg-[#FFFFFF] dark:bg-[#11191E] border-[#A7F3D0] dark:border-[#065F46] text-[#047857] dark:text-[#6EE7B7]"
                              : "bg-[#FFFBEB] dark:bg-[#332106] border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]"
                          }`}
                        >
                          {result.previousMemoryCorrected
                            ? t.practice.memoryUpdated
                            : t.practice.memoryUpdatePending}
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void loadQuestion(topic, currentExcluded)}
                    className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] shadow-sm text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
                  >
                    <span>{t.practice.nextQuestion}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
