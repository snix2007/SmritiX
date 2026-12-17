import { useEffect, useState } from "react";
import { api, type StudentOverviewDto } from "../api";
import { UI_TEXT, formatIstDateTime, type Lang } from "../i18n";
import { StatusChip, getSubjectAccent } from "./StatusChip";

interface MasteryMapViewProps {
  lang: Lang;
}

export function MasteryMapView({ lang }: MasteryMapViewProps) {
  const t = UI_TEXT[lang];
  const [data, setData] = useState<StudentOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getStudentOverview(lang)
      .then((res) => setData(res))
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : t.common.genericError),
      )
      .finally(() => setLoading(false));
  }, [lang, t.common.genericError]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
        <div className="h-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div
        role="alert"
        className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-base font-medium text-rose-800 dark:text-rose-200"
      >
        {errorMsg}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
          {t.mastery.heading}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
          {t.mastery.subtitle}
        </p>
      </div>

      {/* Topic Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data?.topicSummaries.map((topic) => {
          const accent = getSubjectAccent(topic.accentKey || topic.topicEn);
          return (
            <div
              key={topic.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-2"
            >
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-semibold ${accent.badge}`}
              >
                {lang === "bn" ? topic.subjectBn : topic.subject}
              </span>
              <p className="text-lg font-bold text-slate-900 dark:text-slate-50">
                {lang === "bn" ? topic.topicBn : topic.topicEn}
              </p>
              <p className={`text-2xl font-bold tabular-nums ${accent.ring}`}>
                {topic.masteryPercent}%
              </p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                {t.status.open} {topic.openCount} · {t.status.improving}{" "}
                {topic.improvingCount} · {t.status.mastered} {topic.masteredCount}
              </p>
            </div>
          );
        })}
      </div>

      {/* Misconception States */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {t.mastery.misconceptionsHeading}
          </h2>
        </div>

        {!data || data.misconceptions.length === 0 ? (
          <p className="p-5 text-base text-slate-600 dark:text-slate-300">
            {t.mastery.emptyTimeline}
          </p>
        ) : (
          data.misconceptions.map((item) => (
            <div
              key={item.misconceptionId}
              className="p-5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                  {item.topic} · {item.attempts} {t.mastery.attemptsUnit} ·{" "}
                  {t.practice.streakProgress}: {item.streak}/2
                </p>
                <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {item.misconceptionLabel}
                </p>
              </div>
              <StatusChip status={item.status} lang={lang} />
            </div>
          ))
        )}
      </div>

      {/* Timeline */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-5">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {t.mastery.timelineHeading}
          </h2>
        </div>
        {!data || data.timeline.length === 0 ? (
          <p className="p-5 text-base text-slate-600 dark:text-slate-300">
            {t.mastery.emptyTimeline}
          </p>
        ) : (
          data.timeline.map((ev) => (
            <div key={ev.evtId} className="p-5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                <span>
                  {ev.topic} · {formatIstDateTime(ev.timestamp)}
                </span>
                <StatusChip status={ev.status} lang={lang} />
              </div>
              <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {ev.questionPrompt}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {ev.answer} — “{ev.reasoning}”
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
