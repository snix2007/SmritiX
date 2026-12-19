import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Database,
  FlaskConical,
  Loader2,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { api, type DemoJobDto } from "../api";
import { UI_TEXT, type Lang } from "../i18n";

interface DemoHelperViewProps {
  lang: Lang;
  userRole: "student" | "teacher";
  demoMode?: boolean;
}

export function DemoHelperView({
  lang,
  userRole,
  demoMode = true,
}: DemoHelperViewProps) {
  const t = UI_TEXT[lang];
  const [job, setJob] = useState<DemoJobDto | null>(null);
  const [pendingAction, setPendingAction] = useState<
    "seed" | "reset" | "resetAarav" | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resettingAarav, setResettingAarav] = useState(false);

  const isTeacher = userRole === "teacher";
  const isRunning = job?.status === "running" || submitting;

  useEffect(() => {
    if (!isTeacher) return;
    let active = true;
    api
      .getDemoStatus()
      .then((res) => {
        if (!active) return;
        setJob(res.job);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isTeacher]);

  useEffect(() => {
    if (!isTeacher || job?.status !== "running") return;
    const timer = window.setInterval(() => {
      api
        .getDemoStatus()
        .then((res) => {
          setJob(res.job);
          if (res.job.status === "done") {
            setNotice(res.job.message);
          } else if (res.job.status === "error") {
            setErrorMsg(res.job.error || res.job.message || t.common.genericError);
          }
        })
        .catch(() => undefined);
    }, 700);
    return () => window.clearInterval(timer);
  }, [isTeacher, job?.status, t.common.genericError]);

  async function confirmRunAction(action: "seed" | "reset" | "resetAarav") {
    setPendingAction(null);
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      if (action === "resetAarav") {
        setResettingAarav(true);
        await api.resetAarav();
        setNotice(t.demo.resetAaravSuccess);
        return;
      }
      const res =
        action === "seed" ? await api.seedDemo() : await api.resetDemo();
      setJob(res.job);
      if (res.job.status === "done") {
        setNotice(res.job.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setResettingAarav(false);
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-start gap-3.5">
        <div className="w-12 h-12 rounded-[16px] bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
          <FlaskConical className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
            {t.demo.heading}
          </h1>
          <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1">
            {t.demo.subtitle}
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="p-4 rounded-[16px] bg-[#ECFDF5] dark:bg-[#063729] border border-[#A7F3D0] dark:border-[#065F46] text-base font-medium text-[#047857] dark:text-[#6EE7B7] animate-pop-in"
        >
          {notice}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-[16px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-base font-medium text-[#BE123C] dark:text-[#FDA4AF]"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Workspace Controls */}
        <div className="lg:col-span-5 relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0F766E] to-[#047857]" />
          <div className="p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t.demo.controlsTitle}
            </h2>

            {!isTeacher ? (
              <div className="p-4 rounded-[14px] bg-[#FFFBEB] dark:bg-[#332106] border border-[#FDE68A] dark:border-[#92400E] flex items-start gap-3 text-sm font-medium text-[#B45309] dark:text-[#FCD34D]">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{t.demo.teacherOnlyNote}</span>
              </div>
            ) : (
              <div className="space-y-4">
                {!demoMode && (
                  <p className="text-sm font-semibold text-[#B45309] dark:text-[#FCD34D]">
                    {t.demo.disabledInProd}
                  </p>
                )}

                <div className="space-y-3">
                  <button
                    type="button"
                    disabled={!demoMode || isRunning}
                    onClick={() => setPendingAction("seed")}
                    className="w-full min-h-[48px] px-5 py-3 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center justify-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985]"
                  >
                    {job?.status === "running" && job.action === "seed" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Database className="w-4 h-4" />
                    )}
                    <span>
                      {job?.status === "running" && job.action === "seed"
                        ? t.demo.seedingBtn
                        : t.demo.seedBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!demoMode || isRunning}
                    onClick={() => setPendingAction("resetAarav")}
                    className="w-full min-h-[48px] px-5 py-3 rounded-full border border-[#FDE68A] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#332106] text-[#B45309] dark:text-[#FCD34D] hover:bg-[#FEF3C7] dark:hover:bg-[#452B08] disabled:opacity-60 font-semibold text-base inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.985]"
                  >
                    <RotateCcw
                      className={`w-4 h-4 ${resettingAarav ? "animate-spin" : ""}`}
                    />
                    <span>
                      {resettingAarav
                        ? t.demo.resettingAaravBtn
                        : t.demo.resetAaravBtn}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={!demoMode || isRunning}
                    onClick={() => setPendingAction("reset")}
                    className="w-full min-h-[48px] px-5 py-3 rounded-full border border-[#FECDD3] dark:border-[#881337] text-[#BE123C] dark:text-[#FDA4AF] hover:bg-[#FFF1F2] dark:hover:bg-[#3B121D] disabled:opacity-60 font-semibold text-base inline-flex items-center justify-center gap-2 transition-all duration-150 active:scale-[0.985]"
                  >
                    <RotateCcw
                      className={`w-4 h-4 ${
                        job?.status === "running" && job.action === "reset"
                          ? "animate-spin"
                          : ""
                      }`}
                    />
                    <span>
                      {job?.status === "running" && job.action === "reset"
                        ? t.demo.resettingBtn
                        : t.demo.resetBtn}
                    </span>
                  </button>
                </div>

                {job && job.status === "running" && (
                  <div className="space-y-2 pt-3 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47]">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] tabular-nums">
                      <span>
                        {t.demo.progressLabel}: {job.currentStepLabel}
                      </span>
                      <span>
                        {job.completedSteps} / {job.totalSteps} ({job.percent}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#E8EEEC] dark:bg-[#1C2830] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#0F766E] to-[#047857] transition-[width] duration-300"
                        style={{ width: `${Math.max(5, job.percent)}%` }}
                      />
                    </div>
                  </div>
                )}

                {pendingAction && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="demo-confirm-title"
                    className="p-4 rounded-[16px] border border-[#FDE68A] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#332106] space-y-3 animate-pop-in"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-[#FCD34D] shrink-0 mt-0.5" />
                      <div>
                        <h3
                          id="demo-confirm-title"
                          className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]"
                        >
                          {pendingAction === "seed"
                            ? t.demo.confirmSeedTitle
                            : pendingAction === "resetAarav"
                              ? t.demo.confirmResetAaravTitle
                              : t.demo.confirmResetTitle}
                        </h3>
                        <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-1">
                          {pendingAction === "seed"
                            ? t.demo.confirmSeedBody
                            : pendingAction === "resetAarav"
                              ? t.demo.confirmResetAaravBody
                              : t.demo.confirmResetBody}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => void confirmRunAction(pendingAction)}
                        className="min-h-[44px] px-5 py-2 rounded-full bg-[#005C55] hover:bg-[#0F766E] text-white text-sm font-semibold"
                      >
                        {t.demo.confirmActionBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingAction(null)}
                        className="min-h-[44px] px-5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-semibold"
                      >
                        {t.demo.cancelBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: 5-Step Walkthrough */}
        <div className="lg:col-span-7 bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t.demo.scriptHeading}
            </h2>
            <span className="px-3 py-1 rounded-full bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#CCFBF1] text-xs font-semibold">
              {t.demo.presenterGuideBadge}
            </span>
          </div>

          <ol className="space-y-3">
            {t.demo.steps.map((step, i) => {
              const cleanStep = step.replace(/^\s*[0-9০-৯]+[.)]\s*/, "");
              return (
                <li
                  key={i}
                  className="p-3.5 rounded-[14px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/70 dark:border-[#2D3D47] flex items-start gap-3"
                >
                  <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0F766E] to-[#047857] text-white text-sm font-bold tabular-nums flex items-center justify-center shrink-0">
                    {i + 1}
                  </span>
                  <span className="text-base text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed pt-0.5">
                    {cleanStep}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}

