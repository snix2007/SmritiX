import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, Maximize2, Minimize2, Send, Sparkles, X } from "lucide-react";
import { api } from "../api";
import { UI_TEXT, type Lang } from "../i18n";

interface AssistantPanelProps {
  role: "teacher" | "student";
  lang: Lang;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  updatedAt?: string;
}

export function AssistantPanel({ role, lang }: AssistantPanelProps) {
  const t = UI_TEXT[lang].assistant;
  const [open, setOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const seqRef = useRef(0);

  const isTeacher = role === "teacher";
  const title = isTeacher ? t.teacherTitle : t.studentTitle;
  const intro = isTeacher ? t.teacherIntro : t.studentIntro;
  const placeholder = isTeacher ? t.teacherPlaceholder : t.studentPlaceholder;
  const quickPrompts = isTeacher
    ? [t.teacherPrompts.first, t.teacherPrompts.second, t.teacherPrompts.third]
    : [t.studentPrompts.first, t.studentPrompts.second, t.studentPrompts.third];

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
      inputRef.current?.focus();
    }
  }, [open, isFullscreen, messages.length, loading]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          setOpen(false);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isFullscreen]);

  useEffect(() => {
    setMessages([]);
    setErrorMsg(null);
    seqRef.current += 1;
  }, [role]);

  async function submitQuestion(raw: string) {
    const question = raw.trim();
    if (question.length < 2 || loading) return;

    const mySeq = (seqRef.current += 1);
    const historyPayload = messages.slice(-4).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}_${mySeq}`,
      role: "user",
      text: question,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await api.askAssistant({
        message: question,
        lang,
        history: historyPayload,
      });
      if (seqRef.current !== mySeq) return;
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}_${mySeq}`,
          role: "assistant",
          text: res.reply,
          updatedAt: res.generatedAtIst,
        },
      ]);
    } catch (err) {
      if (seqRef.current !== mySeq) return;
      setErrorMsg(err instanceof Error ? err.message : t.genericError);
    } finally {
      if (seqRef.current === mySeq) {
        setLoading(false);
      }
    }
  }

  function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    void submitQuestion(input);
  }

  return (
    <div
      className={
        open && isFullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[#FFFFFF] dark:bg-[#11191E]"
          : "fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom))] md:bottom-6 right-3.5 md:right-6 z-40 flex flex-col items-end gap-3 pointer-events-none"
      }
    >
      {open && (
        <section
          role="dialog"
          aria-label={title}
          className={
            isFullscreen
              ? "pointer-events-auto w-full h-full flex flex-col overflow-hidden bg-[#FFFFFF] dark:bg-[#11191E] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
              : "pointer-events-auto w-[calc(100vw-1.75rem)] max-w-[390px] h-[min(500px,calc(100dvh-10rem))] md:h-[min(520px,calc(100dvh-7rem))] rounded-[20px] bg-[#FFFFFF]/95 dark:bg-[#11191E]/95 backdrop-blur-md border border-[#CBD5E1] dark:border-[#2D3D47] shadow-2xl flex flex-col overflow-hidden"
          }
        >
          <header className="px-4 py-3 border-b border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F1F5F4]/80 dark:bg-[#162026]/90 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0F766E] to-[#047857] text-white inline-flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-tight truncate">
                  {title}
                </h2>
                <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] truncate">
                  {t.readOnlySubtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    seqRef.current += 1;
                    setMessages([]);
                    setErrorMsg(null);
                    setLoading(false);
                  }}
                  className="min-h-[40px] px-2.5 rounded-full text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E8EEEC] dark:hover:bg-[#1C2830] transition-colors"
                >
                  {t.clearBtn}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsFullscreen((prev) => !prev)}
                aria-label={isFullscreen ? t.exitFullscreenAriaLabel : t.fullscreenAriaLabel}
                title={isFullscreen ? t.exitFullscreenAriaLabel : t.fullscreenAriaLabel}
                className="min-h-[44px] min-w-[44px] w-[44px] h-[44px] rounded-full text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E8EEEC] dark:hover:bg-[#1C2830] inline-flex items-center justify-center transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  setOpen(false);
                }}
                aria-label={t.closeAriaLabel}
                className="min-h-[44px] min-w-[44px] w-[44px] h-[44px] rounded-full text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E8EEEC] dark:hover:bg-[#1C2830] inline-flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </header>

          <div
            className={
              isFullscreen
                ? "flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3 w-full max-w-3xl mx-auto"
                : "flex-1 overflow-y-auto px-4 py-3.5 space-y-3"
            }
          >
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                  {intro}
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickPrompts.map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      disabled={loading}
                      onClick={() => void submitQuestion(promptText)}
                      className="min-h-[44px] px-3.5 py-2 rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#162026] hover:bg-[#CCFBF1]/60 dark:hover:bg-[#115E59]/50 text-left text-sm font-semibold text-[#005C55] dark:text-[#5EEAD4] transition-colors"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-[16px] px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                    msg.role === "user"
                      ? "bg-[#005C55] text-white"
                      : "bg-[#F1F5F4] dark:bg-[#1C2830] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1]/70 dark:border-[#2D3D47]"
                  }`}
                >
                  {msg.text}
                </div>
                {msg.updatedAt && (
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8] mt-1 px-1">
                    {t.updatedLabel} · {msg.updatedAt}
                  </span>
                )}
              </div>
            ))}

            {loading && (
              <div
                role="status"
                className="inline-flex items-center gap-2 rounded-[14px] px-3.5 py-2 bg-[#F1F5F4] dark:bg-[#1C2830] text-sm font-medium text-[#334155] dark:text-[#CBD5E1]"
              >
                <Loader2 className="w-4 h-4 animate-spin text-[#005C55] dark:text-[#5EEAD4]" />
                <span>{t.thinkingLabel}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-[14px] px-3.5 py-2.5 text-sm font-medium bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-[#BE123C] dark:text-[#FDA4AF]"
              >
                {errorMsg}
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          <form
            onSubmit={handleFormSubmit}
            className={
              isFullscreen
                ? "p-3 sm:px-6 border-t border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] shrink-0"
                : "p-3 border-t border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#11191E] flex items-center gap-2 shrink-0"
            }
          >
            <div className={isFullscreen ? "w-full max-w-3xl mx-auto flex items-center gap-2" : "flex-1 min-w-0 flex items-center gap-2"}>
              <input
                ref={inputRef}
                type="text"
                value={input}
                maxLength={600}
                onChange={(e) => setInput(e.target.value)}
                placeholder={placeholder}
                disabled={loading}
                className="flex-1 min-w-0 min-h-[48px] px-3.5 py-2 rounded-[14px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F7FAF8] dark:bg-[#0B1114] text-base text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#005C55]/25 focus:border-[#005C55] dark:focus:border-[#5EEAD4]"
              />
              <button
                type="submit"
                disabled={loading || input.trim().length < 2}
                aria-label={t.sendAriaLabel}
                className="min-h-[48px] min-w-[48px] w-[48px] h-[48px] rounded-[14px] bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] disabled:opacity-50 text-white inline-flex items-center justify-center shrink-0 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </section>
      )}

      {!(open && isFullscreen) && (
        <button
          type="button"
          onClick={() => {
            if (open) setIsFullscreen(false);
            setOpen((prev) => !prev);
          }}
          aria-label={open ? t.closeAriaLabel : t.openAriaLabel}
          aria-expanded={open}
          className="pointer-events-auto min-h-[52px] min-w-[52px] px-4 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] hover:from-[#005C55] hover:to-[#047857] text-white font-semibold text-sm shadow-lg border border-white/20 inline-flex items-center justify-center gap-2 transition-transform active:scale-95"
        >
          {open ? <X className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
          <span className="whitespace-nowrap">{t.fabLabel}</span>
        </button>
      )}
    </div>
  );
}
