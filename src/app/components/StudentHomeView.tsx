import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp, Flame, Sparkles } from "lucide-react";
import {
  api,
  type DemoAccountSummary,
  type StudentOverviewDto,
} from "../api";
import { formatMemorySummaryLines } from "../formatMemory";
import { UI_TEXT, type Lang } from "../i18n";
import { StatusChip, getSubjectAccent } from "./StatusChip";
import { useLiveSync } from "../hooks/useLiveSync";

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

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (displayed / 100) * circumference;

  return (
    <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          className="text-[#E8EEEC] dark:text-[#1C2830]"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${accentClass} transition-[stroke-dashoffset] duration-500 ease-out`}
        />
      </svg>
      <span className="absolute text-sm font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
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

  useLiveSync(["topics", "questions", "question_banks"], () => {
    api
      .getStudentOverview(lang)
      .then((data) => setOverview(data))
      .catch(() => {
        // Keep current view on background refresh error
      });
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-2/3 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
        <div className="h-36 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
        <div className="grid sm:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer"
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
        className="p-5 rounded-[20px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] flex flex-wrap items-center justify-between gap-3"
      >
        <p className="text-base font-medium text-[#BE123C] dark:text-[#FDA4AF]">
          {errorMsg}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="min-h-[44px] px-5 py-2 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#FECDD3] dark:border-[#881337] text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF]"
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
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
            {t.home.greetingPrefix} {user.name.replace(" (Demo)", "")}
          </h1>
          <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1 max-w-2xl">
            {t.home.subtitle}
          </p>
        </div>

        <div className="px-4 py-3 rounded-[16px] bg-[#FFFBEB] dark:bg-[#332106] border border-[#FDE68A] dark:border-[#92400E] flex items-center gap-3 shadow-xs">
          <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-[#F59E0B] to-[#EA580C] text-white flex items-center justify-center shadow-xs">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#B45309] dark:text-[#FCD34D]">
              {t.home.streakLabel}
            </p>
            <p className="text-xl font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] leading-tight">
              {overview?.currentStreak ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Continue where you left off */}
      <div className="bg-gradient-to-br from-[#FFFFFF] via-[#F7FAF8] to-[#ECFDF5] dark:from-[#11191E] dark:via-[#11191E] dark:to-[#063729]/50 border border-[#A7F3D0] dark:border-[#065F46] rounded-[20px] p-4 sm:p-7 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#005C55] dark:text-[#5EEAD4]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t.home.continueTitle}</span>
              </span>
              {overview?.nextTarget && (
                <StatusChip status={overview.nextTarget.status} lang={lang} />
              )}
            </div>

            {overview?.nextFocusSummary ? (
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                {overview.nextFocusSummary}
              </h2>
            ) : (
              <p className="text-base font-medium text-[#334155] dark:text-[#CBD5E1]">
                {t.home.emptyContinue}
              </p>
            )}

            {overview?.hasMemory && (
              <button
                type="button"
                onClick={() => setShowWhy((prev) => !prev)}
                className="min-h-[40px] text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4] hover:underline inline-flex items-center gap-1"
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
            className="w-full sm:w-auto min-h-[48px] px-7 py-3 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] shadow-sm text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <span>{t.home.startPractice}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {showWhy && overview?.hasMemory && (() => {
          const lines = formatMemorySummaryLines(overview.briefing, lang);
          return (
            <div className="p-4 rounded-[14px] bg-[#FFFFFF] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed animate-fade-up">
              {lines.length > 0 ? (
                <ul className="space-y-1.5 list-disc pl-5">
                  {lines.slice(0, 5).map((line, idx) => (
                    <li key={`${idx}_${line.slice(0, 24)}`}>{line}</li>
                  ))}
                </ul>
              ) : (
                <p>{t.remember.emptySummary}</p>
              )}
            </div>
          );
        })()}
      </div>

      {/* Topic mastery rings with top subject accent strips */}
      <div>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {t.home.masteryHeading}
          </h2>
          <span className="px-3 py-1 rounded-full bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
            {t.home.subjectsCountBadge}
          </span>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          {overview?.topicSummaries.map((topic) => {
            const accent = getSubjectAccent(topic.accentKey || topic.topicEn);
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => onStartPractice(topic.topicEn)}
                className={`relative overflow-hidden text-left rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] ${accent.borderHover} shadow-sm hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985] flex flex-col`}
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${accent.bar}`} />
                <div className="p-5 flex items-center gap-5 w-full">
                  <MasteryRing
                    percent={topic.masteryPercent}
                    accentClass={accent.ring}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${accent.badge}`}
                      >
                        {lang === "bn" ? topic.subjectBn : topic.subject}
                      </span>
                      <span className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1]">
                        {topic.examTag}
                      </span>
                    </div>
                    <p className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-2">
                      {lang === "bn" ? topic.topicBn : topic.topicEn}
                    </p>
                    <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-1 tabular-nums">
                      {t.status.open}: {topic.openCount} · {t.status.improving}:{" "}
                      {topic.improvingCount} · {t.status.mastered}:{" "}
                      {topic.masteredCount}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
