import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  BookOpen,
  Calendar,
  GraduationCap,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import {
  api,
  type ClassPlanDto,
  type TeacherDashboardDto,
} from "../api";
import { UI_TEXT, formatEventCount, type Lang } from "../i18n";
import { StatusChip } from "./StatusChip";
import { QuestionBankManager } from "./QuestionBankManager";
import { useLiveSync } from "../hooks/useLiveSync";

interface TeacherDashboardViewProps {
  lang: Lang;
}

function getRankBarGradient(rank: number): string {
  if (rank === 0) return "from-[#BE123C] to-[#F59E0B]";
  if (rank === 1) return "from-[#F59E0B] to-[#EA580C]";
  if (rank === 2) return "from-[#4338CA] to-[#0369A1]";
  return "from-[#0F766E] to-[#047857]";
}

export function TeacherDashboardView({ lang }: TeacherDashboardViewProps) {
  const t = UI_TEXT[lang];
  const [data, setData] = useState<TeacherDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [plan, setPlan] = useState<ClassPlanDto | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const [filename, setFilename] = useState("syllabus_notes.txt");
  const [syllabusContent, setSyllabusContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [initializedDept, setInitializedDept] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getTeacherDashboard(lang);
      setData(res);
      if (initializedDept !== res.departmentCode) {
        setInitializedDept(res.departmentCode);
        setFilename(`${res.departmentCode.toLowerCase()}_syllabus_notes.txt`);
        setPlan(null);
        setUploadNotice(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, [lang]);

  useLiveSync(["syllabi", "accounts", "question_banks", "questions"], () => {
    api
      .getTeacherDashboard(lang)
      .then((res) => setData(res))
      .catch(() => {
        // Keep current dashboard on background refresh error
      });
  });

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
        <div className="space-y-1.5">
          {data && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#CCFBF1] text-xs font-semibold">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>
                {data.departmentName} {t.teacher.departmentBadgeSuffix}
              </span>
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight break-words">
            {data ? `${data.departmentName} · ${t.teacher.heading}` : t.teacher.heading}
          </h1>
          {data && (
            <p className="text-base text-[#334155] dark:text-[#CBD5E1] tabular-nums">
              {t.teacher.batchMetaPrefix}: {data.batchSize} ·{" "}
              {data.activeDemoStudents} {t.teacher.activeDemoLabel} ·{" "}
              {formatEventCount(data.totalEvents, lang)}
            </p>
          )}
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {t.teacher.privacyNote}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDashboard()}
          disabled={loading}
          className="min-h-[44px] px-5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] hover:bg-[#F1F5F4] dark:hover:bg-[#162026] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.985] whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{t.remember.refreshBtn}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-[16px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-base font-medium text-[#BE123C] dark:text-[#FDA4AF]"
        >
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="space-y-5">
          <div className="grid sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer"
              />
            ))}
          </div>
          <div className="h-56 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
          <div className="h-44 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
        </div>
      ) : (
        <>
          {/* 3-Card KPI Strip */}
          {data && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    {t.teacher.batchSizeCardTitle}
                  </p>
                  <p className="text-3xl font-extrabold tabular-nums text-[#005C55] dark:text-[#5EEAD4] mt-1">
                    {data.batchSize}
                  </p>
                </div>
                <span className="w-11 h-11 rounded-full bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </span>
              </div>

              <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    {t.teacher.activeStudentsCardTitle}
                  </p>
                  <p className="text-3xl font-extrabold tabular-nums text-[#4338CA] dark:text-[#A5B4FC] mt-1">
                    {data.activeDemoStudents}
                  </p>
                </div>
                <span className="w-11 h-11 rounded-full bg-[#E0E7FF] dark:bg-[#312E81] text-[#3730A3] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </span>
              </div>

              <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 shadow-sm flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                    {t.teacher.eventsCardTitle}
                  </p>
                  <p className="text-3xl font-extrabold tabular-nums text-[#6D28D9] dark:text-[#C4B5FD] mt-1">
                    {data.totalEvents}
                  </p>
                </div>
                <span className="w-11 h-11 rounded-full bg-[#EDE9FE] dark:bg-[#4C1D95] text-[#5B21B6] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                  <Activity className="w-5 h-5" />
                </span>
              </div>
            </div>
          )}

          {/* Department Student Roster */}
          {data && (
            <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.teacher.departmentRosterHeading}
                </h2>
                <span className="px-3 py-1 rounded-full bg-[#CCFBF1] dark:bg-[#115E59] text-xs font-semibold tabular-nums text-[#005C55] dark:text-[#CCFBF1]">
                  {data.departmentName} · {data.departmentStudents.length}
                </span>
              </div>
              {data.departmentStudents.length === 0 ? (
                <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
                  {t.teacher.departmentRosterEmpty}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {data.departmentStudents.map((st) => (
                    <div
                      key={st.id}
                      className="p-3.5 rounded-[14px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/80 dark:border-[#2D3D47] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {st.name}
                        </p>
                        <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                          {st.studentCode} · {st.examTrack}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-semibold tabular-nums text-[#334155] dark:text-[#CBD5E1] shrink-0">
                        {formatEventCount(st.activeEvents, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Ranked Most Common Mistakes + Student Clusters */}
          <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {t.teacher.mistakesHeading}
              </h2>
              {data && (
                <span className="px-3 py-1 rounded-full bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-semibold tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                  {data.clusters.length}{" "}
                  {data.clusters.length === 1
                    ? t.teacher.clusterSingle
                    : t.teacher.clustersUnit}
                </span>
              )}
            </div>

            {!data || data.clusters.length === 0 ? (
              <div className="py-6 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                <svg
                  viewBox="0 0 64 64"
                  className="w-16 h-16 text-[#005C55] dark:text-[#5EEAD4] shrink-0"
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
                <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
                  {t.teacher.emptyMistakes}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {data.clusters.map((cluster, idx) => {
                  const barWidth = Math.max(
                    12,
                    Math.round((cluster.totalEvents / maxEvents) * 100),
                  );
                  return (
                    <div
                      key={cluster.misconceptionId}
                      className="p-4 sm:p-5 rounded-[16px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/80 dark:border-[#2D3D47] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {cluster.label}
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-semibold tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                          {cluster.topic} ·{" "}
                          {formatEventCount(cluster.totalEvents, lang)} ·{" "}
                          {t.status.open}: {cluster.openCount} ·{" "}
                          {t.status.improving}: {cluster.improvingCount} ·{" "}
                          {t.status.mastered}: {cluster.masteredCount}
                        </span>
                      </div>

                      {/* Ranked Colored Horizontal Bar */}
                      <div className="w-full h-3 bg-[#FFFFFF] dark:bg-[#11191E] rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${getRankBarGradient(idx)} rounded-full transition-[width] duration-500 ease-out`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>

                      {/* Students grouped by shared mistake */}
                      <div className="text-sm text-[#334155] dark:text-[#CBD5E1] flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#334155] dark:text-[#CBD5E1] mr-1">
                          <Users className="w-4 h-4 text-[#005C55] dark:text-[#5EEAD4]" />
                          <span>{t.teacher.studentsInCluster}:</span>
                        </span>
                        {cluster.students.map((st) => (
                          <span
                            key={st.studentCode}
                            className="inline-flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E]"
                          >
                            <span className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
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
          <div className="grid lg:grid-cols-2 gap-6 items-start">
            <div className="relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm">
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0F766E] to-[#047857]" />
              <div className="p-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <span className="w-11 h-11 rounded-[14px] bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {t.teacher.planHeading}
                    </h2>
                    <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                      {t.teacher.planSub}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={generatingPlan}
                  onClick={() => void handleGeneratePlan()}
                  className="min-h-[48px] px-6 py-2.5 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.98]"
                >
                  {generatingPlan ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4" />
                  )}
                  <span>
                    {generatingPlan
                      ? t.teacher.generatingPlan
                      : t.teacher.generatePlanBtn}
                  </span>
                </button>

                {plan && (
                  <div className="pt-4 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47] space-y-3 animate-fade-up">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {plan.summary}
                      </p>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
                          plan.usedFallback
                            ? "bg-[#FFFBEB] dark:bg-[#332106] border-[#FDE68A] dark:border-[#92400E] text-[#B45309] dark:text-[#FCD34D]"
                            : "bg-[#CCFBF1] dark:bg-[#115E59] border-[#99F6E4] dark:border-[#0F766E] text-[#005C55] dark:text-[#CCFBF1]"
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
                          className="p-4 rounded-[14px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/70 dark:border-[#2D3D47] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            <span>{act.title}</span>
                            <span className="tabular-nums text-[#005C55] dark:text-[#5EEAD4] shrink-0">
                              {act.durationMinutes} {t.teacher.minutesUnit}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                            {act.targetGroup}
                          </p>
                          <p className="text-sm text-[#334155] dark:text-[#CBD5E1] pt-1">
                            {act.steps}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={handleUploadSyllabus}
              className="relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm"
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#4338CA] to-[#6366F1]" />
              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3.5">
                  <span className="w-11 h-11 rounded-[14px] bg-[#E0E7FF] dark:bg-[#312E81] text-[#3730A3] dark:text-[#A5B4FC] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {t.teacher.syllabusHeading}
                    </h2>
                    <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                      {t.teacher.syllabusSub}
                    </p>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="syllabus-filename"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    {t.teacher.filenameLabel}
                  </label>
                  <input
                    id="syllabus-filename"
                    type="text"
                    value={filename}
                    onChange={(e) => setFilename(e.target.value)}
                    className="w-full min-h-[44px] px-4 py-2 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="syllabus-content"
                    className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1.5"
                  >
                    {t.teacher.contentLabel}
                  </label>
                  <textarea
                    id="syllabus-content"
                    rows={4}
                    value={syllabusContent}
                    onChange={(e) => setSyllabusContent(e.target.value)}
                    className="w-full px-4 py-3 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>

                {uploadNotice && (
                  <p className="text-sm font-semibold text-[#047857] dark:text-[#6EE7B7] animate-pop-in">
                    {uploadNotice}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={uploading}
                  className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#0F172A] dark:bg-[#1C2830] hover:bg-[#1E293B] dark:hover:bg-[#24333D] text-white font-semibold text-base inline-flex items-center gap-2 transition-colors"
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

                {data && data.syllabi.length > 0 && (
                  <div className="pt-4 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47] space-y-2.5">
                    <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                      {t.teacher.departmentSavedSyllabiHeading} ({data.departmentName})
                    </p>
                    {data.syllabi.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-[12px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/70 dark:border-[#2D3D47] space-y-1"
                      >
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {item.filename}
                        </p>
                        <p className="text-xs text-[#334155] dark:text-[#CBD5E1] line-clamp-2">
                          {item.contentExcerpt}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </form>
          </div>

          <QuestionBankManager lang={lang} />
        </>
      )}
    </div>
  );
}
