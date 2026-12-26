import { useEffect, useState, type FormEvent } from "react";
import { Award, Brain, CheckCircle2, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api, type RememberDto } from "../api";
import { formatMemorySummaryLines, parseMemoryEntry } from "../formatMemory";
import { UI_TEXT, formatIstDateTime, type Lang } from "../i18n";
import { StatusChip } from "./StatusChip";

interface RememberViewProps {
  lang: Lang;
  onForgotten: () => void;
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

  const [noteText, setNoteText] = useState("");
  const [noteStatus, setNoteStatus] = useState<"idle" | "saving" | "learned" | "error">("idle");
  const [noteError, setNoteError] = useState<string | null>(null);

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

  async function handleAddNote(event: FormEvent) {
    event.preventDefault();
    const trimmed = noteText.trim();
    if (trimmed.length < 3) {
      setNoteError(t.remember.addNoteError);
      return;
    }
    setNoteError(null);
    setNoteStatus("saving");
    try {
      const created = await api.addStudentNote(trimmed);
      if (created.source.status === "learned") {
        setNoteStatus("learned");
      } else {
        const waited = await api.waitForSource(created.source.id);
        if (waited.source.status === "failed") {
          setNoteStatus("error");
          setNoteError(waited.source.error || t.common.genericError);
          return;
        }
        setNoteStatus("learned");
      }
      setNoteText("");
      await load();
    } catch (err) {
      setNoteStatus("error");
      setNoteError(err instanceof Error ? err.message : t.common.genericError);
    }
  }

  const masteredStates =
    data?.states.filter((s) => s.status === "mastered") || [];
  const summaryLines = formatMemorySummaryLines(data?.contextText, lang);

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-[16px] bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
            <Brain className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight break-words">
              {t.remember.heading}
            </h1>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1">
              {t.remember.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="min-h-[44px] px-5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] hover:bg-[#F1F5F4] dark:hover:bg-[#162026] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-2 transition-all duration-150 active:scale-[0.985] whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          <span>{t.remember.refreshBtn}</span>
        </button>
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

      {loading ? (
        <div className="space-y-4">
          <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.remember.loadingNotes}</span>
            </div>
            <div className="h-24 rounded-[14px] bg-[#F1F5F4] dark:bg-[#162026] skeleton-shimmer" />
          </div>
          <div className="h-44 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
        </div>
      ) : (
        <>
          {/* Live context() output + Mastered History Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div
              className={`${
                masteredStates.length > 0 ? "lg:col-span-7" : "lg:col-span-12"
              } relative overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm`}
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-[#0F766E] to-[#047857]" />
              <div className="p-5 sm:p-6 space-y-3">
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.remember.contextHeading}
                </h2>
                <div className="p-4 rounded-[14px] bg-[#F1F5F4]/80 dark:bg-[#162026] border border-[#CBD5E1]/70 dark:border-[#2D3D47]">
                  {summaryLines.length === 0 ? (
                    <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                      {t.remember.emptySummary}
                    </p>
                  ) : (
                    <ul className="space-y-2 text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed list-disc pl-5">
                      {summaryLines.slice(0, 8).map((line, idx) => (
                        <li key={`${idx}_${line.slice(0, 24)}`}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {masteredStates.length > 0 && (
              <div className="lg:col-span-5 bg-[#ECFDF5] dark:bg-[#063729]/45 border border-[#A7F3D0] dark:border-[#065F46] rounded-[20px] p-5 sm:p-6 shadow-sm space-y-3.5">
                <h2 className="text-lg font-bold text-[#047857] dark:text-[#6EE7B7] flex items-center gap-2">
                  <Award className="w-5 h-5 shrink-0" />
                  <span>{t.remember.masteredHeading}</span>
                </h2>
                <div className="space-y-2.5">
                  {masteredStates.map((st) => (
                    <div
                      key={st.misconceptionId}
                      className="p-3.5 rounded-[14px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#A7F3D0] dark:border-[#065F46] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                          {st.topic} · {formatIstDateTime(st.lastUpdated)}
                        </p>
                        <p className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5">
                          {st.misconceptionLabel}
                        </p>
                      </div>
                      <StatusChip status="mastered" lang={lang} />
                    </div>
                  ))}
                </div>
                <p className="text-xs font-medium text-[#047857] dark:text-[#6EE7B7]">
                  {t.remember.masteredFooter}
                </p>
              </div>
            )}
          </div>

          {/* Tell your tutor something about how you learn (D3 live memory add) */}
          <form
            onSubmit={handleAddNote}
            className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-5 sm:p-6 shadow-sm space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {t.remember.addNoteHeading}
                </h2>
                <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                  {t.remember.addNoteSub}
                </p>
              </div>
              {noteStatus === "saving" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFBEB] dark:bg-[#332106] border border-[#FDE68A] dark:border-[#92400E] text-xs font-semibold text-[#B45309] dark:text-[#FCD34D]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.remember.addNoteSaving}</span>
                </span>
              )}
              {noteStatus === "learned" && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] dark:bg-[#063729] border border-[#A7F3D0] dark:border-[#065F46] text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{t.remember.addNoteLearned}</span>
                </span>
              )}
            </div>
            <textarea
              rows={2}
              value={noteText}
              disabled={noteStatus === "saving"}
              onChange={(e) => {
                setNoteText(e.target.value);
                if (noteError) setNoteError(null);
              }}
              placeholder={t.remember.addNotePlaceholder}
              className="w-full px-4 py-2.5 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8]"
            />
            {noteError && (
              <p role="alert" className="text-sm font-semibold text-[#BE123C] dark:text-[#FDA4AF]">
                {noteError}
              </p>
            )}
            <button
              type="submit"
              disabled={noteStatus === "saving"}
              className="min-h-[44px] px-5 py-2 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              {noteStatus === "saving" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>
                {noteStatus === "saving"
                  ? t.remember.addNoteSaving
                  : t.remember.addNoteBtn}
              </span>
            </button>
          </form>

          {/* Individual stored memories with "This is wrong" */}
          <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-sm divide-y divide-[#CBD5E1]/70 dark:divide-[#2D3D47] overflow-hidden">
            <div className="p-5 sm:px-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {t.remember.memoriesHeading}
              </h2>
              <span className="px-3 py-1 rounded-full bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-bold tabular-nums text-[#334155] dark:text-[#CBD5E1]">
                {data?.total ?? 0}
              </span>
            </div>

            {!data || data.memories.length === 0 ? (
              <p className="p-6 text-base text-[#334155] dark:text-[#CBD5E1]">
                {t.remember.emptyMemories}
              </p>
            ) : (
              data.memories.map((mem) => {
                const timestamp = mem.said_at || mem.learned_at;
                const parsed = parseMemoryEntry(mem.text, lang);
                const displayDate =
                  parsed.dateLabel || (timestamp ? formatIstDateTime(timestamp) : "");
                const badgeLabel = parsed.topic || t.remember.noteLabel;
                const isMasteredNote = parsed.status === "mastered" || parsed.kind === "mastered";
                return (
                  <div
                    key={mem.id}
                    className={`p-5 sm:px-6 space-y-3 border-l-4 ${
                      isMasteredNote
                        ? "border-l-[#047857] dark:border-l-[#6EE7B7]"
                        : "border-l-[#005C55] dark:border-l-[#5EEAD4]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F1F5F4] dark:bg-[#162026] text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
                        {badgeLabel}
                        {displayDate ? ` · ${displayDate}` : ""}
                      </span>
                      {parsed.status && (
                        <StatusChip status={parsed.status} lang={lang} />
                      )}
                    </div>

                    {editingId === mem.id ? (
                      <div className="space-y-3">
                        <textarea
                          rows={2}
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-base rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]"
                        />
                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            disabled={savingEdit}
                            onClick={() => void handleSaveCorrection(mem.id)}
                            className="min-h-[44px] px-5 py-2 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] text-white text-sm font-semibold inline-flex items-center gap-1.5"
                          >
                            {savingEdit && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>{t.remember.saveCorrectionBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="min-h-[44px] px-5 py-2 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                          >
                            {t.remember.cancelBtn}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-base font-medium text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                          {parsed.text}
                        </p>
                        {(parsed.question || parsed.answer || parsed.reasoning) && (
                          <div className="rounded-[12px] bg-[#F7FAF8] dark:bg-[#162026] border border-[#CBD5E1]/70 dark:border-[#2D3D47] px-3.5 py-2.5 space-y-1 text-sm text-[#334155] dark:text-[#CBD5E1]">
                            {parsed.question && (
                              <p>
                                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                  {t.remember.questionLabel}:
                                </span>{" "}
                                {parsed.question}
                              </p>
                            )}
                            {parsed.answer && (
                              <p>
                                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                  {t.remember.yourAnswerLabel}:
                                </span>{" "}
                                {parsed.answer}
                              </p>
                            )}
                            {parsed.reasoning && (
                              <p>
                                <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                                  {t.remember.yourReasonLabel}:
                                </span>{" "}
                                {parsed.reasoning}
                              </p>
                            )}
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(mem.id);
                            setEditText(parsed.text);
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] hover:bg-[#F1F5F4] dark:hover:bg-[#162026] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 transition-colors"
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
      <div className="bg-[#FFFFFF] dark:bg-[#11191E] border border-[#FECDD3] dark:border-[#881337] rounded-[20px] p-6 shadow-sm space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-[#FFF1F2] dark:bg-[#3B121D] text-[#BE123C] dark:text-[#FDA4AF] flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {t.remember.forgetHeading}
            </h2>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1">
              {t.remember.forgetSub}
            </p>
          </div>
        </div>

        {confirmForget ? (
          <div className="p-4 rounded-[16px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] space-y-3 animate-pop-in">
            <p className="text-base font-bold text-[#BE123C] dark:text-[#FDA4AF]">
              {t.remember.confirmTitle}
            </p>
            <p className="text-sm text-[#334155] dark:text-[#CBD5E1]">
              {t.remember.confirmBody}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={forgetting}
                onClick={() => void handleForget()}
                className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#BA1A1A] hover:bg-[#991B1B] text-white font-semibold text-base inline-flex items-center gap-2"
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
                className="min-h-[48px] px-6 py-2.5 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] text-[#0F172A] dark:text-[#F1F5F9] font-semibold text-base"
              >
                {t.remember.cancelBtn}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmForget(true)}
            className="min-h-[48px] px-6 py-2.5 rounded-full border border-[#FECDD3] dark:border-[#881337] text-[#BE123C] dark:text-[#FDA4AF] hover:bg-[#FFF1F2] dark:hover:bg-[#3B121D] font-semibold text-base inline-flex items-center gap-2 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.remember.forgetBtn}</span>
          </button>
        )}
      </div>
    </div>
  );
}
