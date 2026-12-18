import { useEffect, useState } from "react";
import {
  ArrowRight,
  GraduationCap,
  Loader2,
  Moon,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { api, type DemoAccountSummary } from "../api";
import { UI_TEXT, type Lang } from "../i18n";

interface SignInViewProps {
  lang: Lang;
  dark: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onSignedIn: (user: DemoAccountSummary) => void;
}

function getInitials(rawName: string): string {
  const clean = rawName.replace(/\s*\([^)]*\)\s*/g, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "S";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

const AVATAR_TONES = [
  "bg-[#CCFBF1] text-[#005C55] dark:bg-[#115E59] dark:text-[#5EEAD4]",
  "bg-[#E0E7FF] text-[#3730A3] dark:bg-[#312E81] dark:text-[#A5B4FC]",
  "bg-[#EDE9FE] text-[#5B21B6] dark:bg-[#4C1D95] dark:text-[#C4B5FD]",
];

export function SignInView({
  lang,
  dark,
  onToggleLang,
  onToggleDark,
  onSignedIn,
}: SignInViewProps) {
  const t = UI_TEXT[lang];
  const [accounts, setAccounts] = useState<DemoAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    api
      .getDemoAccounts()
      .then((res) => setAccounts(res.accounts))
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : t.common.genericError),
      )
      .finally(() => setLoading(false));
  }, [t.common.genericError]);

  async function handleLogin(accountId: string) {
    setErrorMsg(null);
    setSigningId(accountId);
    try {
      const res = await api.loginDemo(accountId);
      onSignedIn(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
    } finally {
      setSigningId(null);
    }
  }

  const students = accounts.filter((a) => a.role === "student");
  const teachers = accounts.filter((a) => a.role === "teacher");

  return (
    <div className="min-h-screen bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      <div className="h-1 w-full bg-gradient-to-r from-[#0F766E] via-[#047857] to-[#4338CA] shrink-0" />

      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 dark:bg-[#11191E]/95 backdrop-blur-md border-b border-[#CBD5E1] dark:border-[#2D3D47]">
        <div className="max-w-6xl mx-auto min-h-16 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-[#0F766E] to-[#047857] shadow-sm flex items-center justify-center text-white font-display font-bold text-lg shrink-0">
              S
            </div>
            <div className="min-w-0">
              <span className="font-display text-xl font-bold text-[#005C55] dark:text-[#5EEAD4]">
                {t.brand}
              </span>
              <p className="hidden sm:block text-xs font-medium text-[#334155] dark:text-[#CBD5E1] truncate max-w-xl">
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[44px] px-4 py-2 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#1C2830] hover:bg-[#F1F5F4] dark:hover:bg-[#24333D] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              {t.controls.langLabel}
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={dark ? t.controls.lightLabel : t.controls.darkLabel}
              className="min-h-[44px] min-w-[44px] w-[44px] h-[44px] rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#1C2830] hover:bg-[#F1F5F4] dark:hover:bg-[#24333D] text-[#334155] dark:text-[#CBD5E1] inline-flex items-center justify-center transition-colors"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start animate-fade-up">
          {/* Left Column: Pastel Mesh Showcase + Demo Teacher */}
          <div className="lg:col-span-5 min-w-0 space-y-6">
            <div className="relative overflow-hidden rounded-[20px] p-6 sm:p-7 bg-gradient-to-br from-[#CCFBF1]/80 via-[#E0E7FF]/70 to-[#FFF1F2]/70 dark:from-[#115E59]/35 dark:via-[#312E81]/35 dark:to-[#3B121D]/30 border border-[#CBD5E1] dark:border-[#2D3D47] shadow-sm">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-[#5EEAD4]/25 dark:bg-[#5EEAD4]/10 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-[#A5B4FC]/25 dark:bg-[#A5B4FC]/10 blur-2xl"
              />

              <div className="relative space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFFFFF]/90 dark:bg-[#11191E]/90 border border-[#CBD5E1] dark:border-[#2D3D47] text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.signIn.showcaseBadge}</span>
                </span>

                <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
                  {t.signIn.showcaseTitle}
                </h2>

                <p className="text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                  {t.signIn.showcaseBody}
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="rounded-[14px] bg-[#FFFFFF]/90 dark:bg-[#11191E]/85 border border-[#CBD5E1]/80 dark:border-[#2D3D47] p-3 text-center shadow-xs">
                    <p className="text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {t.signIn.statStudentsCount}
                    </p>
                    <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                      {t.signIn.statStudentsLabel}
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#FFFFFF]/90 dark:bg-[#11191E]/85 border border-[#CBD5E1]/80 dark:border-[#2D3D47] p-3 text-center shadow-xs">
                    <p className="text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {t.signIn.statSubjectsCount}
                    </p>
                    <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                      {t.signIn.statSubjectsLabel}
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#FFFFFF]/90 dark:bg-[#11191E]/85 border border-[#CBD5E1]/80 dark:border-[#2D3D47] p-3 text-center shadow-xs">
                    <p className="text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                      {t.signIn.statMasteryCount}
                    </p>
                    <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-0.5">
                      {t.signIn.statMasteryLabel}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Demo Teacher Card */}
            <div className="rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[10px] bg-[#CCFBF1] dark:bg-[#115E59] text-[#005C55] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <span>{t.signIn.teacherHeading}</span>
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-[#CCFBF1] dark:bg-[#115E59] text-[#0F766E] dark:text-[#CCFBF1] text-xs font-semibold">
                  {t.signIn.teacherBadge}
                </span>
              </div>

              {loading ? (
                <div className="h-[72px] rounded-[16px] bg-[#F1F5F4] dark:bg-[#162026] skeleton-shimmer" />
              ) : (
                <div className="space-y-2.5">
                  {teachers.map((teacher) => {
                    const cleanName = teacher.name.replace(" (Demo Teacher)", "");
                    return (
                      <button
                        key={teacher.id}
                        type="button"
                        disabled={signingId !== null}
                        onClick={() => void handleLogin(teacher.id)}
                        className="w-full min-w-0 min-h-[72px] text-left p-4 rounded-[16px] border border-[#99F6E4] dark:border-[#0F766E] bg-gradient-to-br from-[#CCFBF1]/45 to-[#ECFDF5]/60 dark:from-[#115E59]/35 dark:to-[#063729]/25 hover:border-[#005C55] dark:hover:border-[#5EEAD4] hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span className="w-11 h-11 rounded-full bg-[#005C55] dark:bg-[#5EEAD4] text-[#FFFFFF] dark:text-[#042F2E] font-bold text-sm flex items-center justify-center shrink-0">
                            {getInitials(cleanName)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug break-words">
                              {cleanName}
                            </p>
                            <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-0.5 leading-snug break-words">
                              {teacher.batchName}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-[#005C55] dark:text-[#5EEAD4] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                          {signingId === teacher.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{t.signIn.signingIn}</span>
                            </>
                          ) : (
                            <>
                              <span>{t.signIn.signInBtn}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Student Account Grid */}
          <div className="lg:col-span-7 min-w-0 bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
                {t.signIn.title}
              </h1>
              <p className="text-base text-[#334155] dark:text-[#CBD5E1] mt-1">
                {t.signIn.subtitle}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-[14px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-sm font-medium text-[#BE123C] dark:text-[#FDA4AF]"
              >
                {errorMsg}
              </div>
            )}

            <div className="pt-4 border-t border-[#CBD5E1]/70 dark:border-[#2D3D47]">
              <h2 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2 mb-4">
                <GraduationCap className="w-4 h-4 text-[#005C55] dark:text-[#5EEAD4]" />
                <span>{t.signIn.studentsHeading}</span>
              </h2>

              {loading ? (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="h-20 rounded-[16px] bg-[#F1F5F4] dark:bg-[#162026] skeleton-shimmer"
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {students.map((student, idx) => {
                    const cleanName = student.name.replace(" (Demo)", "");
                    const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    return (
                      <button
                        key={student.id}
                        type="button"
                        disabled={signingId !== null}
                        onClick={() => void handleLogin(student.id)}
                        className="w-full min-w-0 min-h-[76px] text-left p-4 rounded-[16px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F1F5F4]/60 dark:bg-[#162026]/80 hover:border-[#005C55] dark:hover:border-[#5EEAD4] hover:bg-[#FFFFFF] dark:hover:bg-[#1C2830] hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <span
                            className={`w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0 ${avatarTone}`}
                          >
                            {getInitials(cleanName)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] leading-snug break-words">
                              {cleanName}
                            </p>
                            <p className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mt-0.5 leading-snug break-words">
                              {student.studentCode} · {student.examTrack} ·{" "}
                              {student.batchName}
                            </p>
                          </div>
                        </div>
                        <span className="text-sm font-bold text-[#005C55] dark:text-[#5EEAD4] inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                          {signingId === student.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>{t.signIn.signingIn}</span>
                            </>
                          ) : (
                            <>
                              <span>{t.signIn.signInBtn}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
