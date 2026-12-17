import { useEffect, useState } from "react";
import { AlertTriangle, Database, Loader2, RotateCcw, ShieldAlert } from "lucide-react";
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
  const [pendingAction, setPendingAction] = useState<"seed" | "reset" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  async function confirmRunAction(action: "seed" | "reset") {
    setPendingAction(null);
    setSubmitting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      const res =
        action === "seed" ? await api.seedDemo() : await api.resetDemo();
      setJob(res.job);
      if (res.job.status === "done") {
        setNotice(res.job.message);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
          {t.demo.heading}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
          {t.demo.subtitle}
        </p>
      </div>

      {!isTeacher ? (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 flex items-center gap-3 text-base font-medium text-amber-950 dark:text-amber-100">
          <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0" />
          <span>{t.demo.teacherOnlyNote}</span>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
          {!demoMode && (
            <p className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              {t.demo.disabledInProd}
            </p>
          )}

          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              disabled={!demoMode || isRunning}
              onClick={() => setPendingAction("seed")}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985]"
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
              onClick={() => setPendingAction("reset")}
              className="min-h-[48px] px-5 py-3 rounded-xl border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-60 font-semibold text-base inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.985]"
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
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                <span>
                  {t.demo.progressLabel}: {job.currentStepLabel}
                </span>
                <span>
                  {job.completedSteps} / {job.totalSteps} ({job.percent}%)
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-[width] duration-300"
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
              className="p-4 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 space-y-3 animate-pop-in"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h2
                    id="demo-confirm-title"
                    className="text-base font-bold text-slate-900 dark:text-slate-50"
                  >
                    {pendingAction === "seed"
                      ? t.demo.confirmSeedTitle
                      : t.demo.confirmResetTitle}
                  </h2>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">
                    {pendingAction === "seed"
                      ? t.demo.confirmSeedBody
                      : t.demo.confirmResetBody}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void confirmRunAction(pendingAction)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold"
                >
                  {t.demo.confirmActionBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingAction(null)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-semibold"
                >
                  {t.demo.cancelBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-700 text-base font-medium text-emerald-900 dark:text-emerald-100 animate-pop-in"
        >
          {notice}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-base font-medium text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
          {t.demo.scriptHeading}
        </h2>
        <ol className="space-y-2.5 text-base text-slate-700 dark:text-slate-200">
          {t.demo.steps.map((step, i) => (
            <li key={i} className="leading-relaxed">
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

