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
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Map,
  RotateCcw,
  XCircle,
} from "lucide-react";
import { TOPICS_CATALOG } from "../../../data/questionBank";
import {
  api,
  type PracticeStartDto,
  type PracticeSubmitDto,
} from "../api";
import { UI_TEXT, type Lang } from "../i18n";
import { StatusChip, getSubjectAccent } from "./StatusChip";

const MasteryConfetti = lazy(() => import("./MasteryConfetti"));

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
  const [showBriefing, setShowBriefing] = useState(false);

  const requestSeqRef = useRef(0);

  async function loadQuestion(
    targetTopic: string,
    excluded: string[] = [],
    resetRotation = false,
  ) {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setErrorMsg(null);
    setResult(null);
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!session || !session.question || submitting || result) return;

    if (!selectedOption) {
      setFormError(t.practice.optionError);
      return;
    }
    if (reasoning.trim().length < 4) {
      setFormError(t.practice.reasoningError);
      return;
    }

    setFormError(null);
    setSubmitting(true);
    const activeQuestionId = session.question.id;
    try {
      const res = await api.submitPractice({
        questionId: activeQuestionId,
        selectedOptionId: selectedOption,
        reasoning: reasoning.trim(),
        lang,
      });
      setResult(res);
      setExcludeByTopic((prev) => {
        const cur = prev[topic] || [];
        if (cur.includes(activeQuestionId)) return prev;
        return { ...prev, [topic]: [...cur, activeQuestionId] };
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  const currentExcluded = excludeByTopic[topic] || [];
  const topicMeta =
    TOPICS_CATALOG.find((item) => item.topicEn === topic) || TOPICS_CATALOG[0];
  const accent = getSubjectAccent(topicMeta.accentKey);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
          {t.practice.heading}
        </h1>
        <div
          role="tablist"
          aria-label={t.practice.topicLabel}
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl mt-4 w-fit"
        >
          {TOPICS_CATALOG.map((item) => {
            const active = topic === item.topicEn;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                disabled={submitting}
                aria-selected={active}
                onClick={() => handleTopicChange(item.topicEn)}
                className={`min-h-[42px] px-4 py-1.5 text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap ${
                  active
                    ? "bg-gradient-to-r from-teal-700 to-emerald-600 text-white shadow-xs"
                    : "text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800"
                }`}
              >
                {lang === "bn" ? item.topicBn : item.topicEn}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-base font-medium text-rose-800 dark:text-rose-200">
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={() => void loadQuestion(topic, currentExcluded)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 text-sm font-semibold text-rose-900 dark:text-rose-100"
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t.practice.loadingQuestion}</span>
          </div>
          <div className="h-7 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-lg skeleton-shimmer" />
          <div className="grid sm:grid-cols-2 gap-3 pt-1">
            <div className="h-14 bg-slate-100 dark:bg-slate-800/80 rounded-xl skeleton-shimmer" />
            <div className="h-14 bg-slate-100 dark:bg-slate-800/80 rounded-xl skeleton-shimmer" />
            <div className="h-14 bg-slate-100 dark:bg-slate-800/80 rounded-xl skeleton-shimmer" />
            <div className="h-14 bg-slate-100 dark:bg-slate-800/80 rounded-xl skeleton-shimmer" />
          </div>
          <div className="h-16 w-full bg-slate-100 dark:bg-slate-800/80 rounded-xl skeleton-shimmer" />
        </div>
      ) : session?.exhausted || !session?.question ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 animate-pop-in">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                {t.practice.exhaustedTitle}
              </h2>
              <p className="text-base text-slate-600 dark:text-slate-300">
                {t.practice.exhaustedSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => void handlePracticeAgain()}
              className="min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 text-white font-semibold text-base inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.practice.practiceAgainBtn}</span>
            </button>

            {onOpenMastery && (
              <button
                type="button"
                onClick={onOpenMastery}
                className="min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-50 font-semibold text-base inline-flex items-center gap-2 transition-colors"
              >
                <Map className="w-4 h-4" />
                <span>{t.practice.viewMasteryBtn}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4 animate-fade-up">
          {/* Unobtrusive memory chip + expandable Why am I seeing this? */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-800 dark:text-slate-100">
                <Brain className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                <span className="font-bold">{t.practice.memoryChip}:</span>
                <span className="text-slate-700 dark:text-slate-200">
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
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-semibold text-teal-800 dark:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>{t.practice.briefingToggle}</span>
                {showBriefing ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>

            {showBriefing && (
              <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-200 space-y-2 animate-fade-up">
                <p className="whitespace-pre-wrap leading-relaxed">
                  {session.briefingUsed}
                </p>
                {session.syllabusExcerpt && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                    <span className="font-bold">{t.practice.syllabusLabel}:</span>{" "}
                    {session.syllabusExcerpt}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Single Question Card */}
          <form
            onSubmit={handleSubmit}
            className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5 ${
              result && !result.correct ? "animate-shake" : ""
            }`}
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-semibold ${accent.badge}`}
                  >
                    {lang === "bn"
                      ? session.question.subjectBn
                      : session.question.subject}{" "}
                    ·{" "}
                    {lang === "bn"
                      ? session.question.topicBn
                      : session.question.topic}
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {session.question.examTag}
                  </span>
                </div>
                <span className="text-xs font-bold tabular-nums text-slate-600 dark:text-slate-300">
                  {t.practice.questionCounter} {session.servedCount} /{" "}
                  {session.totalInTopic}
                </span>
              </div>

              <p className="text-sm font-medium text-teal-800 dark:text-teal-300 mb-3">
                {session.tutorOpener}
              </p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 leading-snug">
                {lang === "bn"
                  ? session.question.promptBn
                  : session.question.promptEn}
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {session.question.options.map((opt) => {
                const isSelected = selectedOption === opt.id;
                const isCorrectOpt =
                  result && opt.id === result.correctOptionId;
                const isWrongSelected =
                  result && isSelected && !result.correct;

                let borderStyle =
                  "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 hover:border-teal-600 dark:hover:border-teal-400";
                if (isCorrectOpt) {
                  borderStyle =
                    "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50";
                } else if (isWrongSelected) {
                  borderStyle =
                    "border-rose-600 bg-rose-50 dark:bg-rose-950/50";
                } else if (isSelected) {
                  borderStyle =
                    "border-teal-700 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/50 ring-1 ring-teal-600/30";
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
                    className={`min-h-[54px] text-left p-4 rounded-xl border text-base font-medium text-slate-900 dark:text-slate-50 transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-2 ${borderStyle}`}
                  >
                    <span>{lang === "bn" ? opt.textBn : opt.textEn}</span>
                    {isCorrectOpt && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 animate-pop-in" />
                    )}
                    {isWrongSelected && (
                      <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 animate-pop-in" />
                    )}
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="reasoning-input"
                className="block text-sm font-bold text-slate-800 dark:text-slate-100 mb-1.5"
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
                className="w-full min-h-[56px] px-4 py-3 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 placeholder:text-slate-500 dark:placeholder:text-slate-400"
              />
            </div>

            {formError && (
              <p
                className="text-sm font-semibold text-rose-700 dark:text-rose-300 animate-shake"
                role="alert"
              >
                {formError}
              </p>
            )}

            {submitting && (
              <div className="flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300 animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.practice.savingState}</span>
              </div>
            )}

            {!result ? (
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {submitting
                    ? t.practice.submittingBtn
                    : t.practice.submitBtn}
                </span>
              </button>
            ) : (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4 animate-pop-in">
                {result.masteredNow && (
                  <Suspense fallback={null}>
                    <MasteryConfetti />
                  </Suspense>
                )}

                <div
                  className={`p-4 rounded-xl border ${
                    result.correct
                      ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100"
                      : "bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-bold text-base">
                      {result.correct ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-5 h-5 text-amber-700 dark:text-amber-400" />
                      )}
                      <span>
                        {result.correct
                          ? t.practice.correctBanner
                          : t.practice.incorrectBanner}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                          result.usedFallback
                            ? "bg-amber-100 dark:bg-amber-900/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100"
                            : "bg-teal-100 dark:bg-teal-900/50 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-100"
                        }`}
                      >
                        {result.usedFallback
                          ? t.practice.offlineMode
                          : t.practice.aiAssisted}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        <Check className="w-3.5 h-3.5" />
                        <span>{t.practice.savedState}</span>
                      </span>
                    </div>
                  </div>

                  <p className="text-base mt-2 leading-relaxed">
                    {result.feedbackText}
                  </p>

                  <div className="mt-3 pt-3 border-t border-black/10 dark:border-white/15 text-sm space-y-2 tabular-nums">
                    <p>
                      <span className="font-bold">
                        {t.practice.diagnosisLabel}:
                      </span>{" "}
                      {result.misconceptionLabel}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">
                        {t.practice.streakProgress}:
                      </span>
                      <span>{result.state.streak} / 2</span>
                      <StatusChip status={result.state.status} lang={lang} />
                    </div>
                    {result.masteredNow && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <p className="font-bold text-emerald-800 dark:text-emerald-200">
                          {t.practice.masteredBanner}
                        </p>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                            result.previousMemoryCorrected
                              ? "bg-emerald-100 dark:bg-emerald-900/60 border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100"
                              : "bg-amber-100 dark:bg-amber-900/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100"
                          }`}
                        >
                          {result.previousMemoryCorrected
                            ? t.practice.memoryUpdated
                            : t.practice.memoryUpdatePending}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void loadQuestion(topic, currentExcluded)}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap"
                >
                  <span>{t.practice.nextQuestion}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
