import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Gauge,
  LogIn,
  Moon,
  Pause,
  Play,
  PlayCircle,
  ShieldCheck,
  Shuffle,
  Sigma,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
} from "lucide-react";
import { UI_TEXT, type Lang } from "../i18n";
import { AppFooter } from "./AppFooter";

interface LandingViewProps {
  lang: Lang;
  dark: boolean;
  onToggleLang: () => void;
  onToggleDark: (event?: MouseEvent<HTMLButtonElement>) => void;
  onOpenSignIn: () => void;
}

type HeroNodeKey = "fractions" | "algebra" | "motion" | "acids";
type SectionId = "top" | "timeline" | "memory-changes" | "capabilities";

const SECTION_IDS: SectionId[] = ["top", "timeline", "memory-changes", "capabilities"];

export function LandingView({
  lang,
  dark,
  onToggleLang,
  onToggleDark,
  onOpenSignIn,
}: LandingViewProps) {
  const t = UI_TEXT[lang];
  const l = t.landing;

  const [selectedNode, setSelectedNode] = useState<HeroNodeKey>("fractions");
  const [step, setStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [activeNav, setActiveNav] = useState<SectionId>("top");
  const [timelinePulse, setTimelinePulse] = useState(false);

  const navRef = useRef<HTMLElement | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const clickScrollingRef = useRef(false);

  // Move liquid glass pill indicator behind active nav link
  useEffect(() => {
    const updatePill = () => {
      const nav = navRef.current;
      const pill = pillRef.current;
      if (!nav || !pill) return;
      const activeLink = nav.querySelector<HTMLElement>(`[data-nav-target="${activeNav}"]`);
      if (!activeLink) return;
      pill.style.width = `${activeLink.offsetWidth}px`;
      pill.style.transform = `translateX(${activeLink.offsetLeft}px)`;
    };

    const raf = requestAnimationFrame(updatePill);
    window.addEventListener("resize", updatePill);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", updatePill);
    };
  }, [activeNav, lang]);

  // Sync active pill with scroll position
  useEffect(() => {
    const onScroll = () => {
      if (clickScrollingRef.current) return;
      const y = window.scrollY + 180;
      let current: SectionId = "top";
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) current = id;
      }
      if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 40) {
        current = "capabilities";
      }
      setActiveNav(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Auto-advance interactive 4-session timeline
  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setStep((prev) => (prev + 1) % 4);
    }, 2600);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  function scrollToSection(id: SectionId) {
    setActiveNav(id);
    clickScrollingRef.current = true;
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    window.setTimeout(() => {
      clickScrollingRef.current = false;
    }, 700);
  }

  function handleWatchItRemember() {
    scrollToSection("timeline");
    setStep(0);
    setAutoPlay(true);
    setTimelinePulse(true);
    window.setTimeout(() => setTimelinePulse(false), 1500);
  }

  const activeHero = l.nodes[selectedNode];
  const heroNodes: Array<{
    key: HeroNodeKey;
    icon: typeof Calculator;
    iconTone: string;
    metaTone: string;
  }> = [
    {
      key: "fractions",
      icon: Calculator,
      iconTone: "bg-[#CCFBF1] dark:bg-[#115E59]/70 text-[#0F766E] dark:text-[#5EEAD4]",
      metaTone: "text-[#005C55] dark:text-[#5EEAD4]",
    },
    {
      key: "algebra",
      icon: Sigma,
      iconTone: "bg-[#CCFBF1] dark:bg-[#115E59]/70 text-[#0F766E] dark:text-[#5EEAD4]",
      metaTone: "text-[#005C55] dark:text-[#5EEAD4]",
    },
    {
      key: "motion",
      icon: Gauge,
      iconTone: "bg-[#E0E7FF] dark:bg-[#312E81]/70 text-[#3730A3] dark:text-[#A5B4FC]",
      metaTone: "text-[#4338CA] dark:text-[#A5B4FC]",
    },
    {
      key: "acids",
      icon: FlaskConical,
      iconTone: "bg-[#FFF1F2] dark:bg-[#3B121D] text-[#BE123C] dark:text-[#FDA4AF]",
      metaTone: "text-[#BE123C] dark:text-[#FDA4AF]",
    },
  ];

  const stepStyles = [
    {
      activeWrap:
        "border-2 border-[#FECDD3] dark:border-[#881337] bg-[#FFF1F2] dark:bg-[#3B121D]",
      sessionText: "text-[#BE123C] dark:text-[#FDA4AF]",
      chipClass:
        "bg-[#FFFFFF] dark:bg-[#11191E] text-[#BE123C] dark:text-[#FDA4AF] border-[#FECDD3] dark:border-[#881337]",
      ChipIcon: AlertCircle,
    },
    {
      activeWrap:
        "border-2 border-[#005C55] dark:border-[#5EEAD4] bg-[#CCFBF1]/70 dark:bg-[#115E59]/40",
      sessionText: "text-[#0369A1] dark:text-[#7DD3FC]",
      chipClass:
        "bg-[#F0F9FF] dark:bg-[#0C2D48] text-[#0369A1] dark:text-[#7DD3FC] border-[#BAE6FD] dark:border-[#075985]",
      ChipIcon: TrendingUp,
    },
    {
      activeWrap:
        "border-2 border-[#005C55] dark:border-[#5EEAD4] bg-[#CCFBF1]/70 dark:bg-[#115E59]/40",
      sessionText: "text-[#047857] dark:text-[#6EE7B7]",
      chipClass:
        "bg-[#ECFDF5] dark:bg-[#063729] text-[#047857] dark:text-[#6EE7B7] border-[#A7F3D0] dark:border-[#065F46]",
      ChipIcon: CheckCircle2,
    },
    {
      activeWrap:
        "border-2 border-[#005C55] dark:border-[#5EEAD4] bg-[#CCFBF1]/70 dark:bg-[#115E59]/40",
      sessionText: "text-[#005C55] dark:text-[#5EEAD4]",
      chipClass:
        "bg-[#CCFBF1] dark:bg-[#115E59]/60 text-[#0F766E] dark:text-[#5EEAD4] border-[#005C55]/20 dark:border-[#5EEAD4]/30",
      ChipIcon: Users,
    },
  ];

  const changeIcons = [BadgeCheck, Shuffle, ShieldCheck];
  const changeTones = [
    {
      num: "text-[#005C55] dark:text-[#5EEAD4]",
      box: "bg-[#CCFBF1] dark:bg-[#115E59]/60 text-[#0F766E] dark:text-[#5EEAD4]",
    },
    {
      num: "text-[#4338CA] dark:text-[#A5B4FC]",
      box: "bg-[#E0E7FF] dark:bg-[#312E81]/60 text-[#3730A3] dark:text-[#A5B4FC]",
    },
    {
      num: "text-[#BE123C] dark:text-[#FDA4AF]",
      box: "bg-[#FFF1F2] dark:bg-[#3B121D] text-[#BE123C] dark:text-[#FDA4AF]",
    },
  ];

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-[#F7FAF8] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-150">
      {/* Top Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 w-full bg-[#F7FAF8]/95 dark:bg-[#0B1114]/95 backdrop-blur-md border-b border-[#CBD5E1] dark:border-[#2D3D47]">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => scrollToSection("top")}
            className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink"
          >
            <img
              src="/logo.png"
              alt={t.brand}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] object-contain shrink-0 drop-shadow-sm"
            />
            <span className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
              {t.brand}
            </span>
          </button>

          {/* Center Floating Liquid Glass Pill Nav */}
          <nav
            ref={navRef}
            aria-label="Primary navigation"
            className="hidden md:flex relative items-center gap-1 p-1.5 rounded-full bg-[#FFFFFF]/85 dark:bg-[#162026]/85 backdrop-blur-md border border-[#CBD5E1]/70 dark:border-[#2D3D47]/70 shadow-sm"
          >
            <span
              ref={pillRef}
              aria-hidden="true"
              className="absolute top-1.5 bottom-1.5 left-0 rounded-full bg-gradient-to-r from-[#0F766E]/20 via-[#047857]/20 to-[#CCFBF1]/70 dark:from-[#0F766E]/35 dark:via-[#047857]/30 dark:to-[#115E59]/70 backdrop-blur-md border border-[#0F766E]/30 dark:border-[#5EEAD4]/40 shadow-sm transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] pointer-events-none"
            />
            {(
              [
                { id: "top", label: l.navOverview },
                { id: "timeline", label: l.navTimeline },
                { id: "memory-changes", label: l.navMemory },
                { id: "capabilities", label: l.navSubjects },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                data-nav-target={item.id}
                onClick={() => scrollToSection(item.id)}
                className={`nav-link relative z-10 px-4 py-1.5 rounded-full text-sm whitespace-nowrap ${
                  activeNav === item.id
                    ? "nav-active text-[#005C55] dark:text-[#5EEAD4] font-semibold"
                    : "text-[#334155] dark:text-[#CBD5E1] hover:text-[#005C55] dark:hover:text-[#5EEAD4] font-medium"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Controls: Theme Toggle, Language Toggle, Sign in/Up */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label={dark ? t.controls.lightLabel : t.controls.darkLabel}
              className="btn-sweep btn-sweep-green inline-flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-[#F1F5F4] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] shrink-0"
            >
              {dark ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
            <button
              type="button"
              onClick={onToggleLang}
              className="btn-sweep btn-sweep-green inline-flex items-center justify-center min-h-[36px] sm:min-h-[44px] px-2.5 sm:px-4 rounded-full bg-[#F1F5F4] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
            >
              {t.controls.langLabel}
            </button>
            <button
              type="button"
              onClick={onOpenSignIn}
              className="btn-sweep btn-sweep-contrast inline-flex items-center gap-1 sm:gap-1.5 min-h-[36px] sm:min-h-[44px] px-3 sm:px-5 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] text-white font-semibold text-xs sm:text-sm shadow-sm whitespace-nowrap shrink-0"
            >
              <span>{l.navSignIn}</span>
              <ArrowRight className="hidden min-[380px]:inline w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Mobile-only compact section navigation strip */}
        <nav
          aria-label="Mobile section navigation"
          className="md:hidden px-3 pb-2.5 flex flex-wrap items-center justify-center gap-1.5"
        >
          {(
            [
              { id: "top", label: l.navOverview },
              { id: "timeline", label: l.navTimeline },
              { id: "memory-changes", label: l.navMemory },
              { id: "capabilities", label: l.navSubjects },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollToSection(item.id)}
              className={`min-h-[32px] px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                activeNav === item.id
                  ? "bg-[#CCFBF1] dark:bg-[#115E59]/70 text-[#005C55] dark:text-[#5EEAD4] border border-[#0F766E]/30 dark:border-[#5EEAD4]/40"
                  : "bg-[#FFFFFF]/80 dark:bg-[#162026]/80 text-[#334155] dark:text-[#CBD5E1] border border-[#CBD5E1]/70 dark:border-[#2D3D47]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main id="top" className="flex-1 w-full">
        {/* SECTION 1: Hero Card */}
        <section className="max-w-6xl mx-auto px-3 sm:px-5 pt-4 sm:pt-6 pb-8 sm:pb-10">
          <div className="rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] p-4 sm:p-6 md:p-8 shadow-lg border border-[#CBD5E1]/80 dark:border-[#2D3D47] animate-fade-up">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
              {/* Hero Copy */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
                <div className="inline-flex max-w-full items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-[#CCFBF1] dark:bg-[#115E59]/50 text-[#0F766E] dark:text-[#5EEAD4] border border-[#005C55]/20 dark:border-[#5EEAD4]/30 text-xs font-semibold leading-snug">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="break-words">{l.heroBadge}</span>
                </div>

                <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight leading-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance break-words">
                  {l.heroTitle}
                </h1>

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                  <button
                    type="button"
                    onClick={handleWatchItRemember}
                    className="btn-sweep btn-sweep-green w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-[#0F172A] dark:bg-[#162026] text-white dark:text-[#F1F5F9] border border-[#0F172A] dark:border-[#2D3D47] font-semibold text-base"
                  >
                    <PlayCircle className="w-5 h-5 text-[#5EEAD4] shrink-0" />
                    <span>{l.ctaWatch}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSignIn}
                    className="btn-sweep btn-sweep-contrast w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] text-white font-semibold text-base shadow-sm"
                  >
                    <LogIn className="w-5 h-5 shrink-0" />
                    <span>{l.ctaStart}</span>
                  </button>
                </div>

                <p className="text-base text-[#334155] dark:text-[#CBD5E1] max-w-xl leading-relaxed">
                  {l.heroSub}
                </p>
              </div>

              {/* Interactive Memory Node Visual */}
              <div className="lg:col-span-5 min-w-0">
                <div className="relative rounded-[20px] bg-gradient-to-br from-[#CCFBF1] via-[#E0E7FF] to-[#FFF1F2] dark:from-[#115E59]/35 dark:via-[#312E81]/30 dark:to-[#162026] border border-[#CBD5E1]/70 dark:border-[#2D3D47] p-4 sm:p-6 space-y-4">
                  {/* Floating Dark Status Callout */}
                  <div className="rounded-[16px] bg-[#11191E] dark:bg-[#0B1114] text-[#F1F5F9] border border-[#2D3D47] p-4 shadow-md animate-float">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#5EEAD4]">
                      {activeHero.eyebrow}
                    </div>
                    <div className="font-display text-xl sm:text-2xl font-bold tabular-nums mt-1 break-words">
                      {activeHero.title}
                    </div>
                    <p className="text-sm text-[#CBD5E1] mt-1">{activeHero.body}</p>
                  </div>

                  {/* Interactive Clickable Subject Nodes */}
                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {heroNodes.map((node) => {
                      const Icon = node.icon;
                      const info = l.nodes[node.key];
                      const active = selectedNode === node.key;
                      return (
                        <button
                          key={node.key}
                          type="button"
                          onClick={() => setSelectedNode(node.key)}
                          className={`text-left rounded-[12px] bg-[#FFFFFF] dark:bg-[#162026] p-2.5 sm:p-3 flex items-center gap-2 sm:gap-2.5 shadow-sm transition-transform duration-150 hover:-translate-y-0.5 min-h-[56px] min-w-0 ${
                            active
                              ? "border-2 border-[#005C55] dark:border-[#5EEAD4]"
                              : "border border-[#CBD5E1]/80 dark:border-[#2D3D47]"
                          }`}
                        >
                          <span
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-[10px] flex items-center justify-center shrink-0 ${node.iconTone}`}
                          >
                            <Icon className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                              {info.name}
                            </div>
                            <div className={`text-[11px] sm:text-xs font-semibold truncate ${node.metaTone}`}>
                              {info.meta}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Interactive 4-Session Memory Timeline */}
        <section id="timeline" className="max-w-6xl mx-auto px-3 sm:px-5 py-8 sm:py-10 space-y-6 sm:space-y-8">
          <div className="space-y-3 max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9] text-balance">
              {l.timelineTitle}
            </h2>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
              {l.timelineSub}
            </p>
          </div>

          <div
            className={`rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] p-4 sm:p-6 md:p-8 shadow-lg border border-[#CBD5E1]/80 dark:border-[#2D3D47] space-y-5 sm:space-y-6 transition-all duration-150 ${
              timelinePulse ? "ring-2 ring-[#047857]" : ""
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt={t.brand}
                  className="w-9 h-9 rounded-[10px] object-contain shrink-0"
                />
                <div>
                  <div className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {l.timelineCardTitle}
                  </div>
                  <div className="text-xs font-semibold text-[#005C55] dark:text-[#5EEAD4]">
                    {l.timelineSteps[step].status}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                className="btn-sweep btn-sweep-green inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-[#F1F5F4] dark:bg-[#162026] text-[#0F172A] dark:text-[#F1F5F9] border border-[#CBD5E1] dark:border-[#2D3D47] text-sm font-semibold"
              >
                {autoPlay ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{autoPlay ? l.pauseBtn : l.playBtn}</span>
              </button>
            </div>

            {/* Animated Step Progress Track */}
            <div className="w-full h-1.5 rounded-full bg-[#F1F5F4] dark:bg-[#162026] overflow-hidden border border-[#CBD5E1]/60 dark:border-[#2D3D47]/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0F766E] to-[#047857] transition-all duration-500 ease-out"
                style={{ width: `${(step + 1) * 25}%` }}
              />
            </div>

            {/* 4-Step Connected Interactive Timeline */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {l.timelineSteps.map((item, idx) => {
                const st = stepStyles[idx];
                const ChipIcon = st.ChipIcon;
                const isActive = step === idx;
                return (
                  <button
                    key={item.session}
                    type="button"
                    onClick={() => setStep(idx)}
                    className={`text-left rounded-[16px] p-4 transition-transform duration-150 hover:-translate-y-0.5 ${
                      isActive
                        ? st.activeWrap
                        : "border border-[#CBD5E1]/80 dark:border-[#2D3D47] bg-[#F1F5F4] dark:bg-[#162026]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-semibold uppercase ${st.sessionText}`}>
                        {item.session}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold ${st.chipClass}`}
                      >
                        <ChipIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.chip}</span>
                      </span>
                    </div>
                    <div className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-2.5 tabular-nums">
                      {item.title}
                    </div>
                    <p className="text-sm text-[#334155] dark:text-[#CBD5E1] mt-1">
                      {item.body}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: What Memory Changes (/01, /02, /03) */}
        <section id="memory-changes" className="max-w-6xl mx-auto px-3 sm:px-5 py-8 sm:py-10">
          <div className="rounded-[20px] bg-[#FFFFFF] dark:bg-[#11191E] p-4 sm:p-6 md:p-8 shadow-lg border border-[#CBD5E1]/80 dark:border-[#2D3D47] space-y-6 sm:space-y-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {l.changesTitle}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
              {l.changes.map((card, idx) => {
                const Icon = changeIcons[idx];
                const tone = changeTones[idx];
                return (
                  <article
                    key={card.num}
                    className="rounded-[16px] border border-[#CBD5E1]/80 dark:border-[#2D3D47] bg-[#F1F5F4] dark:bg-[#162026] p-5 sm:p-6 flex flex-col gap-3.5 sm:gap-4 hover:-translate-y-1 hover:shadow-md transition-all duration-150"
                  >
                    <span className={`text-xs font-semibold tabular-nums ${tone.num}`}>
                      {card.num}
                    </span>
                    <div
                      className={`w-12 h-12 rounded-[14px] flex items-center justify-center ${tone.box}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {card.title}
                    </h3>
                    <p className="text-base text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                      {card.body}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 4: Subjects & Capabilities */}
        <section id="capabilities" className="max-w-6xl mx-auto px-3 sm:px-5 py-8 sm:py-10 space-y-5 sm:space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              {l.capTitle}
            </h2>
            <p className="text-base text-[#334155] dark:text-[#CBD5E1] max-w-md">
              {l.capSub}
            </p>
          </div>

          <div className="divide-y divide-[#CBD5E1] dark:divide-[#2D3D47] border-y border-[#CBD5E1] dark:border-[#2D3D47]">
            {l.capabilities.map((item) => {
              const labelColor =
                item.tone === "primary"
                  ? "text-[#005C55] dark:text-[#5EEAD4]"
                  : item.tone === "secondary"
                    ? "text-[#4338CA] dark:text-[#A5B4FC]"
                    : item.tone === "open"
                      ? "text-[#BE123C] dark:text-[#FDA4AF]"
                      : "text-[#0F172A] dark:text-[#F1F5F9]";
              return (
                <div
                  key={item.label}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <span className={`text-base font-semibold ${labelColor}`}>
                    {item.label}
                  </span>
                  <span className="text-base text-[#334155] dark:text-[#CBD5E1]">
                    {item.detail}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Brand Strip Footer + Team RavenX Attribution */}
      <div className="max-w-6xl w-full mx-auto px-3 sm:px-5 py-4 sm:py-5 border-t border-[#CBD5E1] dark:border-[#2D3D47] flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-sm text-[#334155] dark:text-[#CBD5E1]">
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt={t.brand}
            className="w-6 h-6 rounded-[6px] object-contain shrink-0"
          />
          <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {t.brand}
          </span>
        </div>
        <span>{l.footerNote}</span>
      </div>
      <AppFooter lang={lang} />
    </div>
  );
}
