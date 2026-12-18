import { useEffect, useState } from "react";
import { api, type StudentOverviewDto } from "../api";
import { UI_TEXT, formatIstDateTime, type Lang } from "../i18n";
import { StatusChip, getSubjectAccent } from "./StatusChip";

interface MasteryMapViewProps {
  lang: Lang;
}

function getTimelineNodeBorder(status: "open" | "improving" | "mastered"): string {
  if (status === "mastered") {
    return "border-[#047857] dark:border-[#6EE7B7]";
  }
  if (status === "improving") {
    return "border-[#0369A1] dark:border-[#7DD3FC]";
  }
  return "border-[#BE123C] dark:border-[#FDA4AF]";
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
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer"
            />
          ))}
        </div>
        <div className="h-56 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div
        role="alert"
        className="p-4 rounded-[20px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-base font-medium text-[#BE123C] dark:text-[#FDA4AF]"
      >
        {errorMsg}
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
          {t.mastery.heading}
        </h1>
        <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1">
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
              className="relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm flex flex-col"
            >
              <div className={`h-1.5 w-full bg-gradient-to-r ${accent.bar}`} />
              <div className="p-5 space-y-2.5">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${accent.badge}`}
                >
                  {lang === "bn" ? topic.subjectBn : topic.subject}
                </span>
                <p className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {lang === "bn" ? topic.topicBn : topic.topicEn}
                </p>
                <p className={`text-3xl font-extrabold tabular-nums ${accent.ring}`}>
                  {topic.masteryPercent}%
                </p>
                <div className="w-full h-2 rounded-full bg-[#E8EEEC] dark:bg-[#1C2830] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${accent.progressFill} transition-[width] duration-500 ease-out`}
                    style={{ width: `${topic.masteryPercent}%` }}
                  />
                </div>
                <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] tabular-nums pt-0.5">
                  {t.status.open} {topic.openCount} · {t.status.improving}{" "}
                  {topic.improvingCount} · {t.status.mastered} {topic.masteredCount}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Misconceptions + Connected Timeline Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tracked Misconceptions */}
        <div className="lg:col-span-5 bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 sm:p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {t.mastery.misconceptionsHeading}
          </h2>

          {!data || data.misconceptions.length === 0 ? (
            <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
              {t.mastery.emptyTimeline}
            </p>
          ) : (
            <div className="space-y-3.5">
              {data.misconceptions.map((item) => (
                <div
                  key={item.misconceptionId}
                  className="p-4 rounded-[16px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/80 dark:border-[#2D3D47] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] tabular-nums">
                      {item.topic} · {item.attempts} {t.mastery.attemptsUnit}
                    </p>
                    <StatusChip status={item.status} lang={lang} />
                  </div>
                  <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                    {item.misconceptionLabel}
                  </p>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] tabular-nums pt-0.5">
                    <span>{t.practice.streakProgress}:</span>
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span
                        className={`w-2.5 h-2.5 rounded-full border ${
                          item.streak >= 1
                            ? "bg-[#005C55] border-[#005C55] dark:bg-[#5EEAD4] dark:border-[#5EEAD4]"
                            : "bg-[#FFFFFF] dark:bg-[#11191E] border-[#94A3B8]"
                        }`}
                      />
                      <span
                        className={`w-2.5 h-2.5 rounded-full border ${
                          item.streak >= 2
                            ? "bg-[#005C55] border-[#005C55] dark:bg-[#5EEAD4] dark:border-[#5EEAD4]"
                            : "bg-[#FFFFFF] dark:bg-[#11191E] border-[#94A3B8]"
                        }`}
                      />
                    </span>
                    <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {item.streak}/2
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Connected Practice Timeline */}
        <div className="lg:col-span-7 bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 sm:p-6 shadow-sm space-y-5">
          <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {t.mastery.timelineHeading}
          </h2>

          {!data || data.timeline.length === 0 ? (
            <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
              {t.mastery.emptyTimeline}
            </p>
          ) : (
            <div className="relative pl-7 space-y-6">
              <div
                aria-hidden="true"
                className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-[#CBD5E1] dark:bg-[#2D3D47]"
              />
              {data.timeline.map((ev) => (
                <div key={ev.evtId} className="relative space-y-2">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-7 top-1 w-5 h-5 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border-2 ${getTimelineNodeBorder(ev.status)}`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#334155] dark:text-[#CBD5E1] tabular-nums">
                    <span>
                      {ev.topic} · {formatIstDateTime(ev.timestamp)}
                    </span>
                    <StatusChip status={ev.status} lang={lang} />
                  </div>
                  <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug">
                    {ev.questionPrompt}
                  </p>
                  <p className="px-3.5 py-2.5 rounded-[12px] bg-[#F1F5F4] dark:bg-[#162026] text-sm text-[#334155] dark:text-[#CBD5E1]">
                    {ev.answer} — “{ev.reasoning}”
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
