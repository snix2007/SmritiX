import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, Flame, Sparkles } from "lucide-react";
import {
  api,
  type DemoAccountSummary,
  type StudentOverviewDto,
} from "../api";
import { UI_TEXT, type Lang } from "../i18n";
import { StatusChip, getSubjectAccent } from "./StatusChip";

interface StudentHomeViewProps {
  user: DemoAccountSummary;
  lang: Lang;
  onStartPractice: (topic: string) => void;
}

function MasteryRing({
  percent,
  accentClass,
}: {
  percent: number;
  accentClass: string;
}) {
  const [displayed, setDisplayed] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setDisplayed(percent));
    return () => cancelAnimationFrame(id);
  }, [percent]);

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayed / 100) * circumference;

  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx="28"
          cy="28"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${accentClass} transition-[stroke-dashoffset] duration-500 ease-out`}
        />
      </svg>
      <span className="absolute text-xs font-bold tabular-nums text-slate-900 dark:text-slate-50">
        {percent}%
      </span>
    </div>
  );
}

export function StudentHomeView({
  user,
  lang,
  onStartPractice,
}: StudentHomeViewProps) {
  const t = UI_TEXT[lang];
  const [overview, setOverview] = useState<StudentOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showWhy, setShowWhy] = useState(false);

  async function load() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.getStudentOverview(lang);
      setOverview(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [user.id, lang]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-2/3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
        <div className="h-36 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer"
            />
          ))}
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div
        role="alert"
        className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-base font-medium text-rose-800 dark:text-rose-200">
          {errorMsg}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-700 text-sm font-semibold text-rose-900 dark:text-rose-100"
        >
          {t.common.retry}
        </button>
      </div>
    );
  }

  const nextTopic = overview?.nextTarget?.topic || "Fractions";

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Greeting & Streak */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
            {t.home.greetingPrefix} {user.name.replace(" (Demo)", "")}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 mt-1 max-w-2xl">
            {t.home.subtitle}
          </p>
        </div>

        <div className="px-4 py-3 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/60 dark:to-orange-950/40 border border-amber-300 dark:border-amber-700 flex items-center gap-3 shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-xs">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
              {t.home.streakLabel}
            </p>
            <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-slate-50 leading-tight">
              {overview?.currentStreak ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Continue where you left off (clean readable focus summary + expandable Why) */}
      <div className="bg-gradient-to-br from-teal-50/90 via-white to-emerald-50/70 dark:from-teal-950/40 dark:via-slate-900 dark:to-emerald-950/30 border border-teal-200 dark:border-teal-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-teal-800 dark:text-teal-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.home.continueTitle}</span>
              </span>
              {overview?.nextTarget && (
                <StatusChip status={overview.nextTarget.status} lang={lang} />
              )}
            </div>

            {overview?.nextFocusSummary ? (
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50 leading-snug">
                {overview.nextFocusSummary}
              </h2>
            ) : (
              <p className="text-base font-medium text-slate-700 dark:text-slate-200">
                {t.home.emptyContinue}
              </p>
            )}

            {overview?.hasMemory && (
              <button
                type="button"
                onClick={() => setShowWhy((prev) => !prev)}
                className="min-h-[36px] text-sm font-semibold text-teal-800 dark:text-teal-300 hover:text-teal-950 dark:hover:text-teal-100 inline-flex items-center gap-1"
              >
                <span>{t.home.whySeeingThis}</span>
                {showWhy ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onStartPractice(nextTopic)}
            className="min-h-[48px] px-6 py-3 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 shadow-sm text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <span>{t.home.startPractice}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {showWhy && overview?.hasMemory && (
          <div className="pt-3 border-t border-teal-200/80 dark:border-teal-800/80 text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed animate-fade-up">
            {overview.briefing}
          </div>
        )}
      </div>

      {/* Topic mastery rings with distinct subject accents */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4">
          {t.home.masteryHeading}
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {overview?.topicSummaries.map((topic) => {
            const accent = getSubjectAccent(topic.accentKey || topic.topicEn);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onStartPractice(topic.topicEn)}
                className={`text-left p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 ${accent.borderHover} shadow-xs hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985] flex items-center gap-4`}
              >
                <MasteryRing
                  percent={topic.masteryPercent}
                  accentClass={accent.ring}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-semibold ${accent.badge}`}
                    >
                      {lang === "bn" ? topic.subjectBn : topic.subject}
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {topic.examTag}
                    </span>
                  </div>
                  <p className="text-lg font-bold text-slate-900 dark:text-slate-50 mt-1.5">
                    {lang === "bn" ? topic.topicBn : topic.topicEn}
                  </p>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
                    {t.status.open}: {topic.openCount} · {t.status.improving}:{" "}
                    {topic.improvingCount} · {t.status.mastered}:{" "}
                    {topic.masteredCount}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
