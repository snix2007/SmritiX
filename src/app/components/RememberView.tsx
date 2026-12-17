import { useEffect, useState } from "react";
import { Award, Loader2, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { api, type RememberDto } from "../api";
import { UI_TEXT, formatIstDateTime, type Lang } from "../i18n";
import { StatusChip } from "./StatusChip";

interface RememberViewProps {
  lang: Lang;
  onForgotten: () => void;
}

function cleanMemoryText(raw: string): string {
  return raw
    .replace(/\s*\[qid:[^\]]+\]/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function RememberView({ lang, onForgotten }: RememberViewProps) {
  const t = UI_TEXT[lang];
  const [data, setData] = useState<RememberDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmForget, setConfirmForget] = useState(false);
  const [forgetting, setForgetting] = useState(false);

  async function load() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getRememberPage();
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function handleSaveCorrection(id: number) {
    if (editText.trim().length < 3) return;
    setSavingEdit(true);
    setNotice(null);
    setErrorMsg(null);
    try {
      await api.correctMemory(id, editText.trim());
      setEditingId(null);
      setNotice(t.remember.correctionUpdated);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleForget() {
    setForgetting(true);
    setErrorMsg(null);
    try {
      await api.forgetMe();
      setConfirmForget(false);
      setNotice(t.remember.forgotSuccess);
      onForgotten();
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setForgetting(false);
    }
  }

  const masteredStates =
    data?.states.filter((s) => s.status === "mastered") || [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
            {t.remember.heading}
          </h1>
          <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
            {t.remember.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.985] whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{t.remember.refreshBtn}</span>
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

      {loading ? (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-teal-800 dark:text-teal-300">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.remember.loadingNotes}</span>
            </div>
            <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800 skeleton-shimmer" />
          </div>
          <div className="h-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
        </div>
      ) : (
        <>
          {/* Live context() output */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
              {t.remember.contextHeading}
            </h2>
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
              {data?.contextText}
            </p>
          </div>

          {/* Visible Mastered Misconceptions History */}
          {masteredStates.length > 0 && (
            <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-5 space-y-3">
              <h2 className="text-base font-bold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <span>{t.remember.masteredHeading}</span>
              </h2>
              <div className="space-y-2.5">
                {masteredStates.map((st) => (
                  <div
                    key={st.misconceptionId}
                    className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        {st.topic} · {formatIstDateTime(st.lastUpdated)}
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                        {st.misconceptionLabel}
                      </p>
                    </div>
                    <StatusChip status="mastered" lang={lang} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Individual stored memories with "This is wrong" */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs divide-y divide-slate-200 dark:divide-slate-800">
            <div className="p-5 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-50">
                {t.remember.memoriesHeading}
              </h2>
              <span className="text-sm font-bold tabular-nums text-slate-600 dark:text-slate-300">
                {data?.total ?? 0}
              </span>
            </div>

            {!data || data.memories.length === 0 ? (
              <p className="p-5 text-base text-slate-600 dark:text-slate-300">
                {t.remember.emptyMemories}
              </p>
            ) : (
              data.memories.map((mem) => {
                const timestamp = mem.said_at || mem.learned_at;
                const isMasteredNote = mem.text
                  .toLowerCase()
                  .includes("mastered");
                return (
                  <div key={mem.id} className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
                        #{mem.id}
                        {timestamp ? ` · ${formatIstDateTime(timestamp)}` : ""}
                      </p>
                      {isMasteredNote && (
                        <StatusChip status="mastered" lang={lang} />
                      )}
                    </div>

                    {editingId === mem.id ? (
                      <div className="space-y-3">
                        <textarea
                          rows={2}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveCorrection(mem.id)}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-teal-700 to-emerald-600 hover:from-teal-800 hover:to-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-1.5"
                          >
                            {savingEdit && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>{t.remember.saveCorrectionBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100"
                          >
                            {t.remember.cancelBtn}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-base text-slate-800 dark:text-slate-100 leading-relaxed">
                          {cleanMemoryText(mem.text)}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(mem.id);
                            setEditText(mem.text);
                          }}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                          <span>{t.remember.wrongBtn}</span>
                        </button>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* Forget me */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50">
            {t.remember.forgetHeading}
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
            {t.remember.forgetSub}
          </p>
        </div>

        {confirmForget ? (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 space-y-3 animate-pop-in">
            <p className="text-base font-bold text-rose-900 dark:text-rose-100">
              {t.remember.confirmTitle}
            </p>
            <p className="text-sm text-rose-800 dark:text-rose-200">
              {t.remember.confirmBody}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={forgetting}
                onClick={() => void handleForget()}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-semibold text-base inline-flex items-center gap-2"
              >
                {forgetting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {forgetting ? t.remember.erasingBtn : t.remember.confirmBtn}
                </span>
              </button>
              <button
                type="button"
                disabled={forgetting}
                onClick={() => setConfirmForget(false)}
                className="min-h-[48px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-semibold text-base"
              >
                {t.remember.cancelBtn}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmForget(true)}
            className="min-h-[48px] px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold text-base inline-flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.remember.forgetBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
