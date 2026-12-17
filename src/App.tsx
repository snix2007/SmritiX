import { Suspense, lazy, useEffect, useState } from "react";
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
import { SignInView } from "./app/components/SignInView";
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

type TabId = "home" | "practice" | "mastery" | "remember" | "teacher" | "demo";

function getInitialTab(role?: "student" | "teacher"): TabId {
  if (window.location.pathname === "/demo") {
    return "demo";
  }
  return role === "teacher" ? "teacher" : "home";
}

function RouteFallback() {
  return (
    <div className="space-y-4">
      <div className="h-24 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
      <div className="h-52 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 skeleton-shimmer" />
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

  const t = UI_TEXT[lang];

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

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
    const nextPath = next === "demo" ? "/demo" : "/";
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, "", nextPath);
    }
  }

  async function handleSignOut() {
    try {
      await api.logout();
    } finally {
      setUser(null);
      navigateTab("home");
    }
  }

  if (checkingSession) {
    return <SmritiSplash label={t.common.loading} />;
  }

  if (!user) {
    return (
      <SignInView
        lang={lang}
        dark={dark}
        onToggleLang={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
        onToggleDark={() => setDark((prev) => !prev)}
        onSignedIn={(signedIn) => {
          setUser(signedIn);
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Desktop & Mobile Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-600 to-emerald-600 text-white font-display font-bold text-sm flex items-center justify-center">
              S
            </div>
            <span className="font-display text-lg font-bold tracking-tight bg-gradient-to-r from-teal-700 to-emerald-600 dark:from-teal-300 dark:to-emerald-400 bg-clip-text text-transparent whitespace-nowrap">
              {t.brand}
            </span>
          </div>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? "border-teal-600 dark:border-teal-400 text-slate-900 dark:text-slate-50 font-bold"
                    : "border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === "en" ? "bn" : "en"))}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap"
            >
              {t.controls.langLabel}
            </button>
            <button
              type="button"
              onClick={() => setDark((prev) => !prev)}
              aria-label={dark ? t.controls.lightLabel : t.controls.darkLabel}
              className="min-h-[40px] min-w-[40px] px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.nav.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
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
        </Suspense>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800"
      >
        <div
          className={`grid h-16 ${
            navItems.length === 2 ? "grid-cols-2" : "grid-cols-4"
          }`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                  tab === item.id
                    ? "text-teal-700 dark:text-teal-300 font-bold"
                    : "text-slate-600 dark:text-slate-300"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[68px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
