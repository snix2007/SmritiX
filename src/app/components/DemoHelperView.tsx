import { useState } from "react";
import { Database, Loader2, RotateCcw } from "lucide-react";
import { api } from "../api";
import { UI_TEXT, type Lang } from "../i18n";

interface DemoHelperViewProps {
  lang: Lang;
}

export function DemoHelperView({ lang }: DemoHelperViewProps) {
  const t = UI_TEXT[lang];
  const [seeding, setSeeding] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSeed() {
    setSeeding(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      await api.seedDemo();
      setNotice(t.demo.seedSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setSeeding(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      await api.resetDemo();
      setNotice(t.demo.resetSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setResetting(false);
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

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-wrap gap-4">
        <button
          type="button"
          disabled={seeding || resetting}
          onClick={() => void handleSeed()}
          className="min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 disabled:opacity-60 shadow-sm text-white font-semibold text-base inline-flex items-center gap-2 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985]"
        >
          {seeding ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Database className="w-4 h-4" />
          )}
          <span>{seeding ? t.demo.seedingBtn : t.demo.seedBtn}</span>
        </button>

        <button
          type="button"
          disabled={seeding || resetting}
          onClick={() => void handleReset()}
          className="min-h-[48px] px-5 py-3 rounded-xl border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-60 font-semibold text-base inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.985]"
        >
          <RotateCcw className={`w-4 h-4 ${resetting ? "animate-spin" : ""}`} />
          <span>{resetting ? t.demo.resettingBtn : t.demo.resetBtn}</span>
        </button>
      </div>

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
