import { useEffect, useState } from "react";
import { ArrowRight, GraduationCap, Loader2, Moon, Sun, Users } from "lucide-react";
import { api, type DemoAccountSummary } from "../api";
import { UI_TEXT, type Lang } from "../i18n";

interface SignInViewProps {
  lang: Lang;
  dark: boolean;
  onToggleLang: () => void;
  onToggleDark: () => void;
  onSignedIn: (user: DemoAccountSummary) => void;
}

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 shadow-sm flex items-center justify-center text-white font-display font-bold text-lg">
              S
            </div>
            <div>
              <span className="font-display text-xl font-bold bg-gradient-to-r from-teal-700 to-emerald-600 dark:from-teal-300 dark:to-emerald-400 bg-clip-text text-transparent">
                {t.brand}
              </span>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5 max-w-xl">
                {t.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {t.controls.langLabel}
            </button>
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={dark ? t.controls.lightLabel : t.controls.darkLabel}
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6 animate-fade-up">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 tracking-tight">
              {t.signIn.title}
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-300 mt-1">
              {t.signIn.subtitle}
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-sm font-medium text-rose-800 dark:text-rose-200"
            >
              {errorMsg}
            </div>
          )}

          {loading ? (
            <div className="grid sm:grid-cols-2 gap-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800 skeleton-shimmer"
                />
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-3">
                  <GraduationCap className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>{t.signIn.studentsHeading}</span>
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {students.map((student) => (
                    <button
                      key={student.id}
                      type="button"
                      disabled={signingId !== null}
                      onClick={() => void handleLogin(student.id)}
                      className="min-h-[68px] text-left p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/70 hover:border-teal-600 dark:hover:border-teal-400 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                          {student.name.replace(" (Demo)", "")}
                        </p>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-0.5 truncate">
                          {student.studentCode} · {student.examTrack} ·{" "}
                          {student.batchName}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-teal-700 dark:text-teal-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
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
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-3">
                  <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                  <span>{t.signIn.teacherHeading}</span>
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {teachers.map((teacher) => (
                    <button
                      key={teacher.id}
                      type="button"
                      disabled={signingId !== null}
                      onClick={() => void handleLogin(teacher.id)}
                      className="min-h-[68px] text-left p-4 rounded-xl border border-teal-300 dark:border-teal-800 bg-gradient-to-br from-teal-50 to-emerald-50/70 dark:from-teal-950/50 dark:to-emerald-950/30 hover:border-teal-600 dark:hover:border-teal-400 hover:-translate-y-0.5 transition-all duration-150 active:scale-[0.985] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
                          {teacher.name.replace(" (Demo Teacher)", "")}
                        </p>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-0.5 truncate">
                          {teacher.batchName}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-teal-800 dark:text-teal-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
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
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
