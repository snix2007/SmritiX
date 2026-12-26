import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  LogIn,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import { ApiError, api, type DemoAccountSummary } from "../api";
import { UI_TEXT, type Lang } from "../i18n";
import { AppFooter } from "./AppFooter";
import { AuthBackground } from "./AuthBackground";
import { useLiveSync } from "../hooks/useLiveSync";

interface SignInViewProps {
  lang: Lang;
  dark: boolean;
  onToggleLang: () => void;
  onToggleDark: (event?: MouseEvent<HTMLButtonElement>) => void;
  onBackHome: () => void;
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
  "bg-[#CCFBF1] text-[#005C55] dark:bg-[#115E59] dark:text-[#CCFBF1]",
  "bg-[#E0E7FF] text-[#3730A3] dark:bg-[#312E81] dark:text-[#E0E7FF]",
  "bg-[#EDE9FE] text-[#5B21B6] dark:bg-[#4C1D95] dark:text-[#EDE9FE]",
];

export function SignInView({
  lang,
  dark,
  onToggleLang,
  onToggleDark,
  onBackHome,
  onSignedIn,
}: SignInViewProps) {
  const t = UI_TEXT[lang];
  const s = t.signIn;

  const [accounts, setAccounts] = useState<DemoAccountSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [signingId, setSigningId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [role, setRole] = useState<"student" | "teacher">("student");
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "reset">("signin");
  const [resetStep, setResetStep] = useState<"verify" | "new_password">("verify");
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [track, setTrack] = useState("MADHYAMIK");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState<
    "first_school" | "favorite_teacher" | "childhood_city" | "favorite_subject"
  >("first_school");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    securityAnswer?: string;
    newPassword?: string;
  }>({});

  useEffect(() => {
    api
      .getDemoAccounts()
      .then((res) => setAccounts(res.accounts))
      .catch((err) =>
        setErrorMsg(err instanceof Error ? err.message : t.common.genericError),
      )
      .finally(() => setLoading(false));
  }, [t.common.genericError]);

  useLiveSync(["accounts"], () => {
    api
      .getDemoAccounts()
      .then((res) => setAccounts(res.accounts))
      .catch(() => {
        // Keep current list on background refresh error
      });
  });

  async function handleLogin(accountId: string) {
    setErrorMsg(null);
    setFormNotice(null);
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

  function openResetFlow() {
    setErrorMsg(null);
    setErrorCode(null);
    setFormNotice(null);
    setFieldErrors({});
    setSecurityAnswer("");
    setNewPassword("");
    setResetToken(null);
    setResetStep("verify");
    setAuthMode("reset");
  }

  function backToSignIn() {
    setErrorMsg(null);
    setErrorCode(null);
    setFieldErrors({});
    setResetToken(null);
    setResetStep("verify");
    setNewPassword("");
    setAuthMode("signin");
  }

  async function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    setErrorMsg(null);
    setErrorCode(null);
    setFormNotice(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedAnswer = securityAnswer.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail);
    const nextErrors: {
      name?: string;
      email?: string;
      password?: string;
      securityAnswer?: string;
      newPassword?: string;
    } = {};

    if (authMode === "reset") {
      if (!emailValid) {
        nextErrors.email = s.emailError;
      }
      if (resetStep === "verify") {
        if (trimmedAnswer.length < 2) {
          nextErrors.securityAnswer = s.securityAnswerError;
        }
      } else if (newPassword.length < 8) {
        nextErrors.newPassword = s.passwordLengthError;
      }

      setFieldErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        return;
      }

      setSubmittingForm(true);
      try {
        if (resetStep === "verify") {
          const res = await api.verifySecurityAnswer({
            email: trimmedEmail,
            securityQuestion,
            securityAnswer: trimmedAnswer,
          });
          setResetToken(res.resetToken);
          setResetStep("new_password");
        } else {
          await api.resetPassword({
            email: trimmedEmail,
            resetToken: resetToken || "",
            newPassword,
          });
          setPassword("");
          setNewPassword("");
          setSecurityAnswer("");
          setResetToken(null);
          setResetStep("verify");
          setAuthMode("signin");
          setFormNotice(s.passwordUpdatedNotice);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
        if (err instanceof ApiError) {
          setErrorCode(err.code || null);
          if (err.code === "RESET_TOKEN_INVALID") {
            setResetToken(null);
            setResetStep("verify");
          }
        }
      } finally {
        setSubmittingForm(false);
      }
      return;
    }

    if (authMode === "signup" && trimmedName.length < 2) {
      nextErrors.name = s.nameError;
    }
    if (!emailValid) {
      nextErrors.email = s.emailError;
    }
    if (authMode === "signup" && password.length < 8) {
      nextErrors.password = s.passwordLengthError;
    } else if (authMode === "signin" && password.length === 0) {
      nextErrors.password = s.passwordRequiredError;
    }
    if (authMode === "signup" && trimmedAnswer.length < 2) {
      nextErrors.securityAnswer = s.securityAnswerError;
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmittingForm(true);
    try {
      if (authMode === "signup") {
        const res = await api.signup({
          name: trimmedName,
          email: trimmedEmail,
          password,
          role,
          track,
          securityQuestion,
          securityAnswer: trimmedAnswer,
          keepSignedIn,
        });
        onSignedIn(res.user);
      } else {
        const res = await api.loginWithPassword({
          email: trimmedEmail,
          password,
          keepSignedIn,
        });
        onSignedIn(res.user);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.genericError);
      if (err instanceof ApiError) {
        setErrorCode(err.code || null);
      }
    } finally {
      setSubmittingForm(false);
    }
  }

  const students = accounts.filter((a) => a.role === "student");
  const teachers = accounts.filter((a) => a.role === "teacher");
  const isSignUp = authMode === "signup";
  const isReset = authMode === "reset";

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9] relative transition-colors duration-150">
      <AuthBackground dark={dark} />

      <div className="min-h-screen flex flex-col relative z-10">
        {/* Transparent Floating Pill Top Bar */}
        <header className="w-full bg-transparent pt-3 sm:pt-4">
          <div className="max-w-6xl mx-auto px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              onClick={onBackHome}
              className="group inline-flex items-center gap-1.5 sm:gap-2 p-1 pr-3 sm:p-1.5 sm:pr-4 rounded-full bg-[#FFFFFF]/75 dark:bg-[#162026]/75 backdrop-blur-md border border-[#CBD5E1]/60 dark:border-[#2D3D47]/60 shadow-sm hover:border-[#005C55]/50 dark:hover:border-[#5EEAD4]/50 transition-all duration-300 shrink-0 min-h-[44px] sm:min-h-[48px]"
            >
              <img
                src="/logo-circle.png"
                alt={t.brand}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-contain shadow-sm group-hover:scale-105 transition-transform duration-300 shrink-0"
              />
              <span className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {t.brand}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 ml-1 pl-2.5 border-l border-[#CBD5E1]/70 dark:border-[#2D3D47]/70 text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] group-hover:text-[#005C55] dark:group-hover:text-[#5EEAD4] transition-colors duration-300">
                <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform duration-300 shrink-0" />
                <span>{s.backHomeLabel}</span>
              </span>
            </button>

            <div className="inline-flex items-center gap-0.5 sm:gap-1 p-1 sm:p-1.5 rounded-full bg-[#FFFFFF]/75 dark:bg-[#162026]/75 backdrop-blur-md border border-[#CBD5E1]/60 dark:border-[#2D3D47]/60 shadow-sm shrink-0">
              <button
                type="button"
                onClick={onToggleLang}
                className="btn-sweep btn-sweep-green inline-flex items-center justify-center min-h-[36px] sm:min-h-[40px] px-2.5 sm:px-4 rounded-full text-[#0F172A] dark:text-[#F1F5F9] border border-transparent text-xs sm:text-sm font-semibold whitespace-nowrap"
              >
                {t.controls.langLabel}
              </button>
              <button
                type="button"
                onClick={onToggleDark}
                aria-label={dark ? t.controls.lightLabel : t.controls.darkLabel}
                className="btn-sweep btn-sweep-green inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full text-[#334155] dark:text-[#CBD5E1] border border-transparent shrink-0"
              >
                {dark ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
              </button>
            </div>
          </div>
        </header>

        {/* Main Split-Canvas Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 py-5 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
        {/* Left Showcase Column (5 cols): Brand Story */}
        <aside className="lg:col-span-5 animate-fade-up min-w-0">
          <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#CCFBF1] via-[#E0E7FF] to-[#FFF1F2] dark:from-[#115E59] dark:via-[#312E81] dark:to-[#3B121D] border border-[#CBD5E1] dark:border-[#2D3D47] p-5 sm:p-7 md:p-8 shadow-sm space-y-5 sm:space-y-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 w-56 h-56 rounded-full bg-[#FFFFFF]/50 dark:bg-[#F1F5F9]/10 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-16 w-64 h-64 rounded-full bg-[#FFFFFF]/40 dark:bg-[#5EEAD4]/15 blur-2xl"
            />

            <div className="relative z-10 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFFFFF]/85 dark:bg-[#11191E]/75 border border-[#CBD5E1]/70 dark:border-[#2D3D47] text-[#005C55] dark:text-[#5EEAD4] text-xs font-semibold">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>{s.showcaseBadge}</span>
              </span>

              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
                {s.showcaseTitle}
              </h1>

              <p className="text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                {s.showcaseBody}
              </p>
            </div>

            {/* Floating Preview Pills */}
            <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-2.5 pt-2">
              <div className="rounded-[12px] bg-[#FFFFFF]/85 dark:bg-[#11191E]/75 border border-[#CBD5E1]/70 dark:border-[#2D3D47] p-2 sm:p-3 text-center animate-float min-w-0">
                <div className="font-display text-base sm:text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                  {s.statStudentsCount}
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] truncate">
                  {s.statStudentsLabel}
                </div>
              </div>
              <div
                className="rounded-[12px] bg-[#FFFFFF]/85 dark:bg-[#11191E]/75 border border-[#CBD5E1]/70 dark:border-[#2D3D47] p-2 sm:p-3 text-center animate-float min-w-0"
                style={{ animationDelay: "0.6s" }}
              >
                <div className="font-display text-base sm:text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                  {s.statSubjectsCount}
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] truncate">
                  {s.statSubjectsLabel}
                </div>
              </div>
              <div
                className="rounded-[12px] bg-[#FFFFFF]/85 dark:bg-[#11191E]/75 border border-[#CBD5E1]/70 dark:border-[#2D3D47] p-2 sm:p-3 text-center animate-float min-w-0"
                style={{ animationDelay: "1.2s" }}
              >
                <div className="font-display text-base sm:text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                  {s.statMasteryCount}
                </div>
                <div className="text-[11px] sm:text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] truncate">
                  {s.statMasteryLabel}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Sign-In Column (7 cols) */}
        <section
          className="lg:col-span-7 min-w-0 rounded-[20px] bg-[#FFFFFF]/88 dark:bg-[#11191E]/88 backdrop-blur-xl border border-[#CBD5E1] dark:border-[#2D3D47] p-4 sm:p-6 md:p-8 shadow-sm space-y-5 sm:space-y-6 animate-fade-up"
          style={{ animationDelay: "80ms" }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#CBD5E1] dark:border-[#2D3D47] pb-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {isReset ? s.resetTitle : isSignUp ? s.signUpTitle : s.title}
              </h2>
              <p className="text-base text-[#334155] dark:text-[#CBD5E1]">
                {isReset
                  ? resetStep === "verify"
                    ? s.resetVerifySubtitle
                    : s.resetNewPasswordSubtitle
                  : isSignUp
                    ? s.signUpSubtitle
                    : s.subtitle}
              </p>
            </div>

            {/* Role Switcher */}
            {!isReset && (
              <div
                role="tablist"
                aria-label="Account role"
                className="inline-flex items-center p-1 rounded-full bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] shrink-0 self-start sm:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === "student"}
                  onClick={() => setRole("student")}
                  className={`btn-sweep inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full text-sm font-semibold ${
                    role === "student"
                      ? "btn-sweep-contrast bg-gradient-to-r from-[#0F766E] to-[#047857] text-white shadow-sm"
                      : "btn-sweep-green text-[#334155] dark:text-[#CBD5E1]"
                  }`}
                >
                  <GraduationCap className="w-4 h-4 shrink-0" />
                  <span>{s.roleStudent}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === "teacher"}
                  onClick={() => setRole("teacher")}
                  className={`btn-sweep inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full text-sm font-semibold ${
                    role === "teacher"
                      ? "btn-sweep-contrast bg-gradient-to-r from-[#0F766E] to-[#047857] text-white shadow-sm"
                      : "btn-sweep-green text-[#334155] dark:text-[#CBD5E1]"
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>{s.roleTeacher}</span>
                </button>
              </div>
            )}
          </div>

          {/* Email / Password & Recovery Form */}
          <form onSubmit={(e) => void handleFormSubmit(e)} noValidate className="space-y-4">
            {isReset ? (
              <>
                {resetStep === "verify" ? (
                  <div className="space-y-4">
                    <label className="block space-y-1.5">
                      <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {s.emailLabel}
                      </span>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                        }}
                        autoComplete="email"
                        placeholder={s.studentEmailPlaceholder}
                        aria-invalid={Boolean(fieldErrors.email)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      />
                      {fieldErrors.email && (
                        <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                          {fieldErrors.email}
                        </span>
                      )}
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <label className="block space-y-1.5">
                        <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {s.securityQuestionLabel}
                        </span>
                        <select
                          value={securityQuestion}
                          onChange={(e) =>
                            setSecurityQuestion(
                              e.target.value as
                                | "first_school"
                                | "favorite_teacher"
                                | "childhood_city"
                                | "favorite_subject",
                            )
                          }
                          className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                        >
                          <option value="first_school">{s.securityQuestions.first_school}</option>
                          <option value="favorite_teacher">{s.securityQuestions.favorite_teacher}</option>
                          <option value="childhood_city">{s.securityQuestions.childhood_city}</option>
                          <option value="favorite_subject">{s.securityQuestions.favorite_subject}</option>
                        </select>
                      </label>

                      <label className="block space-y-1.5">
                        <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {s.securityAnswerLabel}
                        </span>
                        <input
                          type="text"
                          required
                          value={securityAnswer}
                          onChange={(e) => {
                            setSecurityAnswer(e.target.value);
                            if (fieldErrors.securityAnswer)
                              setFieldErrors((p) => ({ ...p, securityAnswer: undefined }));
                          }}
                          placeholder={s.securityAnswerPlaceholder}
                          aria-invalid={Boolean(fieldErrors.securityAnswer)}
                          className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                        />
                        {fieldErrors.securityAnswer && (
                          <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                            {fieldErrors.securityAnswer}
                          </span>
                        )}
                      </label>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="reset-new-password"
                        className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        {s.newPasswordLabel}
                      </label>
                      <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                        {s.passwordHint}
                      </span>
                    </div>
                    <div className="relative flex items-center">
                      <input
                        id="reset-new-password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (fieldErrors.newPassword)
                            setFieldErrors((p) => ({ ...p, newPassword: undefined }));
                        }}
                        autoComplete="new-password"
                        placeholder="••••••••"
                        aria-invalid={Boolean(fieldErrors.newPassword)}
                        className="w-full min-h-[44px] pl-4 pr-12 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label="Toggle password visibility"
                        className="absolute right-0 inline-flex items-center justify-center w-11 h-11 text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {fieldErrors.newPassword && (
                      <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                        {fieldErrors.newPassword}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={backToSignIn}
                    className="btn-sweep btn-sweep-green inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-full bg-[#F1F5F4] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] text-sm font-semibold"
                  >
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                    <span>{s.backToSignInBtn}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={submittingForm}
                    className="btn-sweep btn-sweep-contrast w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-[12px] bg-gradient-to-r from-[#0F766E] to-[#047857] text-white font-semibold text-base shadow-sm disabled:opacity-65"
                  >
                    {submittingForm ? (
                      <>
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                        <span>
                          {resetStep === "verify" ? s.verifyingAnswerBtn : s.savingNewPasswordBtn}
                        </span>
                      </>
                    ) : (
                      <>
                        <span>
                          {resetStep === "verify" ? s.verifyAnswerBtn : s.saveNewPasswordBtn}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <>
                {isSignUp && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {s.fullNameLabel}
                      </span>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                        }}
                        autoComplete="name"
                        placeholder={s.fullNamePlaceholder}
                        aria-invalid={Boolean(fieldErrors.name)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      />
                      {fieldErrors.name && (
                        <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                          {fieldErrors.name}
                        </span>
                      )}
                    </label>

                    <label className="block space-y-1.5">
                      <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {s.trackLabel}
                      </span>
                      <select
                        value={track}
                        onChange={(e) => setTrack(e.target.value)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      >
                        <option value="MADHYAMIK">Madhyamik · Batch A</option>
                        <option value="HS">HS · Class 12</option>
                        <option value="WBJEE">WBJEE</option>
                        <option value="JEE">JEE</option>
                        <option value="NEET">NEET</option>
                      </select>
                    </label>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5">
                    <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {s.emailLabel}
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                      }}
                      autoComplete="email"
                      placeholder={
                        role === "teacher" ? s.teacherEmailPlaceholder : s.studentEmailPlaceholder
                      }
                      aria-invalid={Boolean(fieldErrors.email)}
                      className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                    />
                    {fieldErrors.email && (
                      <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                        {fieldErrors.email}
                      </span>
                    )}
                  </label>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="signin-password"
                        className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
                      >
                        {s.passwordLabel}
                      </label>
                      {isSignUp ? (
                        <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                          {s.passwordHint}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={openResetFlow}
                          className="text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4] hover:underline"
                        >
                          {s.forgotPassword}
                        </button>
                      )}
                    </div>
                    <div className="relative flex items-center">
                      <input
                        id="signin-password"
                        type={showPassword ? "text" : "password"}
                        required
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password)
                            setFieldErrors((p) => ({ ...p, password: undefined }));
                        }}
                        autoComplete={isSignUp ? "new-password" : "current-password"}
                        placeholder="••••••••"
                        aria-invalid={Boolean(fieldErrors.password)}
                        className="w-full min-h-[44px] pl-4 pr-12 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label="Toggle password visibility"
                        className="absolute right-0 inline-flex items-center justify-center w-11 h-11 text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                        {fieldErrors.password}
                      </span>
                    )}
                  </div>
                </div>

                {isSignUp && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {s.securityQuestionLabel}
                      </span>
                      <select
                        value={securityQuestion}
                        onChange={(e) =>
                          setSecurityQuestion(
                            e.target.value as
                              | "first_school"
                              | "favorite_teacher"
                              | "childhood_city"
                              | "favorite_subject",
                          )
                        }
                        className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      >
                        <option value="first_school">{s.securityQuestions.first_school}</option>
                        <option value="favorite_teacher">{s.securityQuestions.favorite_teacher}</option>
                        <option value="childhood_city">{s.securityQuestions.childhood_city}</option>
                        <option value="favorite_subject">{s.securityQuestions.favorite_subject}</option>
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="block text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {s.securityAnswerLabel}
                      </span>
                      <input
                        type="text"
                        required
                        value={securityAnswer}
                        onChange={(e) => {
                          setSecurityAnswer(e.target.value);
                          if (fieldErrors.securityAnswer)
                            setFieldErrors((p) => ({ ...p, securityAnswer: undefined }));
                        }}
                        placeholder={s.securityAnswerPlaceholder}
                        aria-invalid={Boolean(fieldErrors.securityAnswer)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] border border-[#CBD5E1] dark:border-[#2D3D47] text-base"
                      />
                      {fieldErrors.securityAnswer && (
                        <span className="block text-xs font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                          {fieldErrors.securityAnswer}
                        </span>
                      )}
                    </label>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
                  <label className="inline-flex items-center gap-2.5 min-h-[44px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={keepSignedIn}
                      onChange={(e) => setKeepSignedIn(e.target.checked)}
                      className="w-4 h-4 rounded border-[#64748B] text-[#005C55] focus:ring-[#005C55]"
                    />
                    <span className="text-sm font-semibold text-[#334155] dark:text-[#CBD5E1]">
                      {s.rememberMe}
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submittingForm || signingId !== null}
                    className="btn-sweep btn-sweep-contrast w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-7 rounded-[12px] bg-gradient-to-r from-[#0F766E] to-[#047857] text-white font-semibold text-base shadow-sm active:scale-[0.99] disabled:opacity-65"
                  >
                    {submittingForm ? (
                      <>
                        <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
                        <span>{isSignUp ? s.submittingSignUp : s.submittingSignIn}</span>
                      </>
                    ) : (
                      <>
                        <span>{isSignUp ? s.createAccountBtn : s.signInFormBtn}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </>
                    )}
                  </button>
                </div>

                {/* Switch between Sign in and Create account */}
                <div className="flex items-center justify-between flex-wrap gap-2 pt-3 border-t border-[#CBD5E1]/60 dark:border-[#2D3D47]/60">
                  <span className="text-sm text-[#334155] dark:text-[#CBD5E1]">
                    {isSignUp ? s.existingPrompt : s.newPrompt}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode((prev) => (prev === "signin" ? "signup" : "signin"));
                      setFormNotice(null);
                      setErrorMsg(null);
                      setErrorCode(null);
                      setFieldErrors({});
                    }}
                    className="btn-sweep btn-sweep-green inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#F1F5F4] dark:bg-[#162026] text-[#005C55] dark:text-[#5EEAD4] border border-[#CBD5E1] dark:border-[#2D3D47] text-sm font-semibold"
                  >
                    <span>{isSignUp ? s.switchToSignIn : s.switchToSignUp}</span>
                    {isSignUp ? (
                      <LogIn className="w-4 h-4 shrink-0" />
                    ) : (
                      <UserPlus className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </div>
              </>
            )}

            {formNotice && (
              <div
                role="status"
                className="rounded-[12px] bg-[#ECFDF5] dark:bg-[#063729] border border-[#A7F3D0] dark:border-[#065F46] px-4 py-3 text-sm font-medium text-[#047857] dark:text-[#6EE7B7] flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formNotice}</span>
              </div>
            )}
          </form>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-[14px] bg-[#FFF1F2] dark:bg-[#3B121D] border border-[#FECDD3] dark:border-[#881337] text-sm font-medium text-[#BE123C] dark:text-[#FDA4AF] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
              {errorCode === "ACCOUNT_NOT_FOUND" && !isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setErrorCode(null);
                    setFieldErrors({});
                    setAuthMode("signup");
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#FECDD3] dark:border-[#881337] text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF] hover:underline whitespace-nowrap"
                >
                  {s.switchToSignUp}
                </button>
              )}
              {errorCode === "INVALID_PASSWORD" && !isReset && (
                <button
                  type="button"
                  onClick={openResetFlow}
                  className="px-3.5 py-1.5 rounded-full bg-[#FFFFFF] dark:bg-[#11191E] border border-[#FECDD3] dark:border-[#881337] text-xs font-semibold text-[#BE123C] dark:text-[#FDA4AF] hover:underline whitespace-nowrap"
                >
                  {s.resetPasswordAction}
                </button>
              )}
            </div>
          )}

          {/* Collapsible Optional Fast Demo Testing Dropdown */}
          <div className="rounded-[16px] border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#F1F5F4]/60 dark:bg-[#162026]/60 overflow-hidden">
            <button
              type="button"
              onClick={() => setDemoOpen((prev) => !prev)}
              aria-expanded={demoOpen}
              aria-controls="demo-dropdown-panel"
              className="btn-sweep btn-sweep-green w-full px-4 py-3 min-h-[48px] flex items-center justify-between gap-3 text-left text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Zap className="w-4 h-4 text-[#005C55] dark:text-[#5EEAD4] shrink-0" />
                <span className="text-sm font-semibold truncate">{s.demoDropdownTitle}</span>
                <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FFFFFF]/90 dark:bg-[#11191E]/80 border border-[#CBD5E1]/70 dark:border-[#2D3D47] text-[#334155] dark:text-[#CBD5E1] text-xs font-semibold whitespace-nowrap">
                  {s.demoDropdownMeta}
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 shrink-0 transition-transform duration-300 ${
                  demoOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {demoOpen && (
              <div
                id="demo-dropdown-panel"
                className="p-4 pt-3 border-t border-[#CBD5E1] dark:border-[#2D3D47] space-y-5 bg-[#FFFFFF] dark:bg-[#11191E]"
              >
                {/* Demo Teachers (2 curated accounts) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#005C55] dark:text-[#5EEAD4]" />
                      <span>{s.teacherHeading}</span>
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#CCFBF1] dark:bg-[#115E59] text-[#0F766E] dark:text-[#CCFBF1] text-xs font-semibold">
                      {s.teacherBadge}
                    </span>
                  </div>

                  {loading ? (
                    <div className="h-16 rounded-[12px] bg-[#F1F5F4] dark:bg-[#162026] skeleton-shimmer" />
                  ) : (
                    <div className="space-y-2">
                      {teachers.map((teacher) => {
                        const cleanName = teacher.name.replace(" (Demo Teacher)", "");
                        return (
                          <button
                            key={teacher.id}
                            type="button"
                            disabled={signingId !== null}
                            onClick={() => void handleLogin(teacher.id)}
                            className="group w-full text-left rounded-[14px] bg-[#CCFBF1]/40 dark:bg-[#115E59]/30 border border-[#005C55]/30 dark:border-[#5EEAD4]/30 px-4 py-3 hover:border-[#005C55] dark:hover:border-[#5EEAD4] hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 flex items-center justify-between gap-3 min-h-[64px]"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#0F766E] to-[#047857] text-white flex items-center justify-center font-display text-sm font-bold shrink-0">
                                {getInitials(cleanName)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                  {cleanName}
                                </div>
                                <div className="text-xs font-medium text-[#334155] dark:text-[#CBD5E1] truncate">
                                  {teacher.examTrack} · {teacher.batchName}
                                </div>
                              </div>
                            </div>
                            <span className="btn-sweep btn-sweep-contrast inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] text-white text-xs font-semibold shadow-sm shrink-0">
                              {signingId === teacher.id ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>{s.signingIn}</span>
                                </>
                              ) : (
                                <>
                                  <span>{s.signInBtn}</span>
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

                {/* Demo Students Grid */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#005C55] dark:text-[#5EEAD4]" />
                    <span>{s.studentsHeading}</span>
                  </h3>

                  {loading ? (
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-16 rounded-[12px] bg-[#F1F5F4] dark:bg-[#162026] skeleton-shimmer"
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {students.map((student, idx) => {
                        const cleanName = student.name.replace(" (Demo)", "");
                        const tone = AVATAR_TONES[idx % AVATAR_TONES.length];
                        return (
                          <button
                            key={student.id}
                            type="button"
                            disabled={signingId !== null}
                            onClick={() => void handleLogin(student.id)}
                            className="group w-full text-left rounded-[14px] bg-[#F1F5F4] dark:bg-[#162026] border border-[#CBD5E1] dark:border-[#2D3D47] px-3.5 py-2.5 hover:border-[#005C55] dark:hover:border-[#5EEAD4] hover:bg-[#FFFFFF] dark:hover:bg-[#1C2830] hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 flex items-center justify-between gap-2.5 min-h-[64px]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-sm font-bold shrink-0 ${tone}`}
                              >
                                {getInitials(cleanName)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                                  {cleanName}
                                </div>
                                <div className="text-xs text-[#334155] dark:text-[#CBD5E1] truncate">
                                  {student.studentCode} · {student.examTrack}
                                </div>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4] shrink-0 group-hover:translate-x-0.5 transition-transform">
                              {signingId === student.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <>
                                  <span>{s.signInBtn}</span>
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
            )}
          </div>
        </section>
      </main>

      <AppFooter lang={lang} />
      </div>
    </div>
  );
}
