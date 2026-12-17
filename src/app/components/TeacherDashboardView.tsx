import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, Calendar, Loader2, RefreshCw, Upload, Users } from "lucide-react";
import {
  api,
  type ClassPlanDto,
  type TeacherDashboardDto,
} from "../api";
import { UI_TEXT, formatEventCount, type Lang } from "../i18n";
import { StatusChip } from "./StatusChip";

interface TeacherDashboardViewProps {
  lang: Lang;
}

function getRankBarGradient(rank: number): string {
  if (rank === 0) return "from-rose-600 to-amber-500";
  if (rank === 1) return "from-amber-500 to-orange-500";
  if (rank === 2) return "from-indigo-600 to-sky-500";
  return "from-teal-600 to-emerald-500";
}

export function TeacherDashboardView({ lang }: TeacherDashboardViewProps) {
  const t = UI_TEXT[lang];
  const [data, setData] = useState<TeacherDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [plan, setPlan] = useState<ClassPlanDto | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const [filename, setFilename] = useState("madhyamik_fractions_notes.txt");
  const [syllabusContent, setSyllabusContent] = useState(
    "Fractions unit: Emphasize finding LCM for unlike denominators before adding. Contrast 1/2 + 1/3 = 5/6 vs the common slip 2/5.",
  );
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getTeacherDashboard(lang);
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, [lang]);

  async function handleGeneratePlan() {
    setGeneratingPlan(true);
    setErrorMsg(null);
    try {
      const res = await api.generateTeacherPlan(lang);
      setPlan(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setGeneratingPlan(false);
    }
  }

  async function handleUploadSyllabus(event: FormEvent) {
    event.preventDefault();
    if (syllabusContent.trim().length < 10) return;
    setUploading(true);
    setUploadNotice(null);
    setErrorMsg(null);
    try {
      await api.uploadSyllabus({
        filename: filename.trim() || "syllabus.txt",
        content: syllabusContent.trim(),
      });
      setUploadNotice(t.teacher.uploadSuccess);
      await loadDashboard();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setUploading(false);
    }
  }

  const maxEvents = Math.max(
    1,
    ...(data?.clusters.map((c) => c.totalEvents) || [1]),
  );

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
            {t.teacher.heading}
          </h1>
          {data && (
            <p className="text-base text-slate-700 dark:text-slate-200 mt-1 tabular-nums">
              {data.batchName} · {t.teacher.batchMetaPrefix}: {data.batchSize} ·{" "}
              {data.activeDemoStudents} {t.teacher.activeDemoLabel} ·{" "}
              {formatEventCount(data.totalEvents, lang)}
            </p>
          )}
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
            {t.teacher.privacyNote}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.985] whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{t.remember.refreshBtn}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-base font-medium text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
          <div className="h-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
        </div>
      ) : (
        <>
          {/* Ranked Most Common Mistakes + Student Clusters */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
              {t.teacher.mistakesHeading}
            </h2>

            {!data || data.clusters.length === 0 ? (
              <div className="py-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                <svg
                  viewBox="0 0 64 64"
                  className="w-16 h-16 text-teal-600 dark:text-teal-400 shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="10"
                    y="14"
                    width="44"
                    height="36"
                    rx="8"
                    stroke="currentColor"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M20 38v-8m12 8V24m12 14v-5"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
                <p className="text-base text-slate-600 dark:text-slate-300">
                  {t.teacher.emptyMistakes}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {data.clusters.map((cluster, idx) => {
                  const barWidth = Math.max(
                    12,
                    Math.round((cluster.totalEvents / maxEvents) * 100),
                  );
                  return (
                    <div
                      key={cluster.misconceptionId}
                      className="pb-5 border-b last:border-b-0 border-slate-200 dark:border-slate-800 space-y-3"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-base font-bold text-slate-900 dark:text-slate-50">
                          {idx + 1}. {cluster.label}
                        </p>
                        <p className="text-sm font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                          {cluster.topic} ·{" "}
                          {formatEventCount(cluster.totalEvents, lang)} ·{" "}
                          {t.status.open}: {cluster.openCount} ·{" "}
                          {t.status.improving}: {cluster.improvingCount} ·{" "}
                          {t.status.mastered}: {cluster.masteredCount}
                        </p>
                      </div>

                      {/* Ranked Colored Horizontal Bar */}
                      <div className="w-full h-3.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${getRankBarGradient(idx)} rounded-full transition-[width] duration-500 ease-out`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      {/* Students grouped by shared mistake (clean name + StatusChip) */}
                      <div className="text-sm text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200 mr-1">
                          <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                          <span>{t.teacher.studentsInCluster}:</span>
                        </span>
                        {cluster.students.map((st) => (
                          <span
                            key={st.studentCode}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70"
                          >
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {st.studentName.replace(" (Demo)", "")}
                            </span>
                            <StatusChip status={st.status} lang={lang} />
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Plan tomorrow's class + Syllabus upload */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                  <span>{t.teacher.planHeading}</span>
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {t.teacher.planSub}
                </p>
              </div>

              <button
                type="button"
                disabled={generatingPlan}
                onClick={() => void handleGeneratePlan()}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98]"
              >
                {generatingPlan && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {generatingPlan
                    ? t.teacher.generatingPlan
                    : t.teacher.generatePlanBtn}
                </span>
              </button>

              {plan && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 animate-fade-up">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {plan.summary}
                    </p>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                        plan.usedFallback
                          ? "bg-amber-100 dark:bg-amber-900/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-100"
                          : "bg-teal-100 dark:bg-teal-900/50 border-teal-300 dark:border-teal-700 text-teal-900 dark:text-teal-100"
                      }`}
                    >
                      {plan.usedFallback
                        ? t.practice.offlineMode
                        : t.practice.aiAssisted}
                    </span>
                  </div>
                  <div className="space-y-3">
                    {plan.activities.map((act, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
                          <span>{act.title}</span>
                          <span className="tabular-nums text-teal-700 dark:text-teal-300 shrink-0">
                            {act.durationMinutes} {t.teacher.minutesUnit}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {act.targetGroup}
                        </p>
                        <p className="text-sm text-slate-700 dark:text-slate-200 pt-1">
                          {act.steps}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={handleUploadSyllabus}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-teal-700 dark:text-teal-400" />
                  <span>{t.teacher.syllabusHeading}</span>
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {t.teacher.syllabusSub}
                </p>
              </div>

              <div>
                <label
                  htmlFor="syllabus-filename"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1"
                >
                  {t.teacher.filenameLabel}
                </label>
                <input
                  id="syllabus-filename"
                  type="text"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50"
                />
              </div>

              <div>
                <label
                  htmlFor="syllabus-content"
                  className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1"
                >
                  {t.teacher.contentLabel}
                </label>
                <textarea
                  id="syllabus-content"
                  rows={4}
                  value={syllabusContent}
                  onChange={(e) => setSyllabusContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50"
                />
              </div>

              {uploadNotice && (
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 animate-pop-in">
                  {uploadNotice}
                </p>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-semibold text-base inline-flex items-center gap-2 transition-colors"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>
                  {uploading ? t.teacher.uploadingBtn : t.teacher.uploadBtn}
                </span>
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
