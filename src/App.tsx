import { Suspense, lazy, useEffect, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import {
  BookOpenCheck,
  Brain,
  FlaskConical,
  Home,
  LogOut,
  Map,
  Moon,
  Sun,
  Users,
} from "lucide-react";
import { api, type DemoAccountSummary } from "./app/api";
import { LandingView } from "./app/components/LandingView";
import { SignInView } from "./app/components/SignInView";
import { AppFooter } from "./app/components/AppFooter";
import { SmritiSplash } from "./app/components/SmritiSplash";
import { StudentHomeView } from "./app/components/StudentHomeView";
import { UI_TEXT, type Lang } from "./app/i18n";

const PracticeView = lazy(() =>
  import("./app/components/PracticeView").then((m) => ({
    default: m.PracticeView,
  })),
);
const MasteryMapView = lazy(() =>
  import("./app/components/MasteryMapView").then((m) => ({
    default: m.MasteryMapView,
  })),
);
const RememberView = lazy(() =>
  import("./app/components/RememberView").then((m) => ({
    default: m.RememberView,
  })),
);
const TeacherDashboardView = lazy(() =>
  import("./app/components/TeacherDashboardView").then((m) => ({
    default: m.TeacherDashboardView,
  })),
);
const DemoHelperView = lazy(() =>
  import("./app/components/DemoHelperView").then((m) => ({
    default: m.DemoHelperView,
  })),
);
const VerifyView = lazy(() =>
  import("./app/components/VerifyView").then((m) => ({
    default: m.VerifyView,
  })),
);
const AssistantPanel = lazy(() =>
  import("./app/components/AssistantPanel").then((m) => ({
    default: m.AssistantPanel,
  })),
);

type TabId = "home" | "practice" | "mastery" | "remember" | "teacher" | "demo" | "verify";

function getInitialTab(role?: "student" | "teacher"): TabId {
  if (window.location.pathname === "/verify") {
    return "verify";
  }
  if (window.location.pathname === "/demo") {
    return "demo";
  }
  return role === "teacher" ? "teacher" : "home";
}

function RouteFallback() {
  return (
    <div className="space-y-4">
      <div className="h-24 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
      <div className="h-52 rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] border border-[#CBD5E1] dark:border-[#2D3D47] skeleton-shimmer" />
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<DemoAccountSummary | null>(null);
  const [demoMode, setDemoMode] = useState<boolean>(true);
  const [checkingSession, setCheckingSession] = useState(true);
  const [lang, setLang] = useState<Lang>("en");
  const [dark, setDark] = useState(false);
  const [tab, setTab] = useState<TabId>("home");
  const [practiceTopic, setPracticeTopic] = useState("Fractions");
  const [authScreen, setAuthScreen] = useState<"landing" | "signin">(() =>
    window.location.pathname === "/signin" ? "signin" : "landing",
  );

  const t = UI_TEXT[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    document.documentElement.classList.toggle("lang-bn", lang === "bn");
  }, [lang]);

  useEffect(() => {
    const onPopState = () => {
      setAuthScreen(window.location.pathname === "/signin" ? "signin" : "landing");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    api
      .getCurrentUser()
      .then((res) => {
        setUser(res.user);
        if (typeof res.demoMode === "boolean") {
          setDemoMode(res.demoMode);
        }
        setTab(getInitialTab(res.user.role));
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setCheckingSession(false));
  }, []);

  function navigateTab(next: TabId) {
    setTab(next);
    const nextPath =
      next === "demo" ? "/demo" : next === "verify" ? "/verify" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
  }

  function openAuthScreen(next: "landing" | "signin") {
    setAuthScreen(next);
    const nextPath = next === "signin" ? "/signin" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleToggleDark(event?: MouseEvent<HTMLButtonElement>) {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || prefersReduced) {
      setDark((prev) => !prev);
      return;
    }

    const rect = event?.currentTarget?.getBoundingClientRect() ?? {
      left: window.innerWidth - 60,
      top: 32,
      width: 44,
      height: 44,
    };
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const transition = doc.startViewTransition(() => {
      flushSync(() => {
        setDark((prev) => {
          const next = !prev;
          document.documentElement.classList.toggle("dark", next);
          return next;
        });
      });
    });

    void transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 540,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  }

  async function handleSignOut() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setTab("home");
      openAuthScreen("landing");
    }
  }

  if (checkingSession) {
    return <SmritiSplash label={t.common.loading} />;
  }

  if (!user) {
    if (authScreen === "landing") {
      return (
        <LandingView
          lang={lang}
          dark={dark}
          onToggleLang={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
          onToggleDark={handleToggleDark}
          onOpenSignIn={() => openAuthScreen("signin")}
        />
      );
    }
    return (
      <SignInView
        lang={lang}
        dark={dark}
        onToggleLang={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
        onToggleDark={handleToggleDark}
        onBackHome={() => openAuthScreen("landing")}
        onSignedIn={(signedIn) => {
          setUser(signedIn);
          if (window.location.pathname === "/signin") {
            window.history.replaceState({}, "", "/");
          }
          setTab(getInitialTab(signedIn.role));
          void api
            .getCurrentUser()
            .then((me) => {
              if (typeof me.demoMode === "boolean") {
                setDemoMode(me.demoMode);
              }
            })
            .catch(() => undefined);
        }}
      />
    );
  }

  const navItems: Array<{ id: TabId; label: string; icon: typeof Home }> =
    user.role === "teacher"
      ? [
          { id: "teacher", label: t.nav.teacher, icon: Users },
          { id: "demo", label: t.nav.demo, icon: FlaskConical },
        ]
      : [
          { id: "home", label: t.nav.home, icon: Home },
          { id: "practice", label: t.nav.practice, icon: BookOpenCheck },
          { id: "mastery", label: t.nav.mastery, icon: Map },
          { id: "remember", label: t.nav.remember, icon: Brain },
        ];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      {/* Stitch Top Brand Accent Line */}
      <div className="h-1 w-full bg-gradient-to-r from-[#0F766E] via-[#047857] to-[#4338CA] shrink-0" />

      {/* Desktop & Mobile Top Header */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 dark:bg-[#11191E]/95 backdrop-blur-md border-b border-[#CBD5E1] dark:border-[#2D3D47]">
        <div className="max-w-6xl mx-auto h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink">
            <img
              src="/logo.png"
              alt={t.brand}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] object-contain shrink-0 drop-shadow-sm"
            />
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#005C55] dark:text-[#5EEAD4] whitespace-nowrap truncate">
              {t.brand}
            </span>
          </div>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1 bg-[#F1F5F4] dark:bg-[#162026] p-1 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47]"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`min-h-[38px] px-4 py-1.5 rounded-full text-sm font-semibold inline-flex items-center gap-1.5 transition-all duration-150 whitespace-nowrap shrink-0 ${
                    active
                      ? "bg-gradient-to-r from-[#0F766E] to-[#047857] text-white shadow-sm"
                      : "text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
              className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#1C2830] hover:bg-[#F1F5F4] dark:hover:bg-[#24333D] text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              {t.controls.langLabel}
            </button>
            <button
              type="button"
              onClick={handleToggleDark}
              aria-label={dark ? t.controls.lightLabel : t.controls.darkLabel}
              className="min-h-[40px] min-w-[40px] w-[40px] h-[40px] sm:min-h-[44px] sm:min-w-[44px] sm:w-[44px] sm:h-[44px] rounded-full border border-[#CBD5E1] dark:border-[#2D3D47] bg-[#FFFFFF] dark:bg-[#1C2830] hover:bg-[#F1F5F4] dark:hover:bg-[#24333D] text-[#334155] dark:text-[#CBD5E1] inline-flex items-center justify-center transition-colors shrink-0"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label={t.nav.signOut}
              className="min-h-[40px] min-w-[40px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 rounded-full bg-[#0F172A] dark:bg-[#1C2830] hover:bg-[#1E293B] dark:hover:bg-[#24333D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">{t.nav.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 pt-5 sm:pt-7 pb-10">
        <Suspense fallback={<RouteFallback />}>
          {tab === "home" && user.role === "student" && (
            <StudentHomeView
              user={user}
              lang={lang}
              onStartPractice={(topic) => {
                setPracticeTopic(topic);
                navigateTab("practice");
              }}
            />
          )}
          {tab === "practice" && user.role === "student" && (
            <PracticeView
              initialTopic={practiceTopic}
              lang={lang}
              onOpenMastery={() => navigateTab("mastery")}
            />
          )}
          {tab === "mastery" && user.role === "student" && (
            <MasteryMapView lang={lang} />
          )}
          {tab === "remember" && user.role === "student" && (
            <RememberView
              lang={lang}
              onForgotten={() => {
                setPracticeTopic("Fractions");
              }}
            />
          )}
          {tab === "teacher" && user.role === "teacher" && (
            <TeacherDashboardView lang={lang} />
          )}
          {tab === "demo" && (
            <DemoHelperView
              lang={lang}
              userRole={user.role}
              demoMode={demoMode}
            />
          )}
          {tab === "verify" && (
            <VerifyView userRole={user.role} demoMode={demoMode} />
          )}
        </Suspense>
      </main>

      <AppFooter lang={lang} withDockOffset />

      {((user.role === "teacher" && tab === "teacher") ||
        (user.role === "student" && tab !== "demo" && tab !== "verify")) && (
        <Suspense fallback={null}>
          <AssistantPanel role={user.role} lang={lang} />
        </Suspense>
      )}

      {/* Floating Mobile Bottom Dock */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-2.5 sm:inset-x-3 z-40 bg-[#FFFFFF]/95 dark:bg-[#11191E]/95 backdrop-blur-md border border-[#CBD5E1] dark:border-[#2D3D47] rounded-[20px] shadow-lg"
      >
        <div
          className={`grid h-16 px-1.5 items-center ${
            navItems.length === 2 ? "grid-cols-2" : "grid-cols-4"
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`min-h-[48px] rounded-[14px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-[#CCFBF1]/60 dark:bg-[#115E59]/50 text-[#005C55] dark:text-[#5EEAD4] font-bold"
                    : "text-[#334155] dark:text-[#CBD5E1]"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[72px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
