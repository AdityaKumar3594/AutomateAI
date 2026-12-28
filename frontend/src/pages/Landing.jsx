import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Clock,
  Lock,
  ShieldCheck,
} from "lucide-react";
import {
  FAQS,
  FEATURES,
  NAV_LINKS,
  SAFETY_ITEMS,
  STORY_STEPS,
  TOOLS,
  TOOL_IDS,
  USE_CASES,
} from "../components/landing/landingData.js";
import OrbitalCore from "../components/landing/OrbitalCore.jsx";
import { Magnetic, Reveal } from "../components/landing/MotionPrimitives.jsx";
import "./landing.css";

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <img
        src="/automate-ai-logo.svg"
        alt="Automate AI"
        className="h-7 w-7 shrink-0 object-contain"
      />
      <span className="text-[15px] font-semibold tracking-tight text-[var(--paper)]">
        Automate AI
      </span>
    </Link>
  );
}

function SectionTag({ n, label }) {
  return (
    <p className="mono flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--paper-3)]">
      <span className="text-[var(--lime)]">{n}</span>
      <span className="h-px w-10 bg-[var(--night-line)]" />
      {label}
    </p>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const userData = useSelector((state) => state.user.userData);
  const isAuthenticated = Boolean(userData);

  const [faqOpen, setFaqOpen] = useState(0);
  const [heroApproved, setHeroApproved] = useState(false);
  const [activeTool, setActiveTool] = useState("calendar");
  const [gateFlipped, setGateFlipped] = useState(false);
  const [storyStep, setStoryStep] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const storyRef = useRef(null);

  const primaryCtaLabel = isAuthenticated ? "Open Automate AI" : "Get Started";
  const primaryCtaTarget = isAuthenticated ? "/app" : "/login?next=/app";

  const handlePrimaryCta = () => navigate(primaryCtaTarget);

  const handleAnchorClick = (event, href) => {
    event.preventDefault();
    const id = href.replace(/^#/, "");
    const target = document.getElementById(id);
    if (!target) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };

  useEffect(() => {
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        setScrollPct(max > 0 ? Math.min(1, window.scrollY / max) : 0);
        const el = storyRef.current;
        if (el) {
          const r = el.getBoundingClientRect();
          const total = r.height - window.innerHeight;
          const done = Math.min(1, Math.max(0, -r.top / Math.max(1, total)));
          setStoryStep(Math.min(4, Math.floor(done * 5)));
        }
      });
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const ActiveIcon = TOOLS[activeTool].icon;

  return (
    <div className="automate-landing">
      {/* Scroll progress bar */}
      <div
        className="fixed left-0 top-0 z-[60] h-[2px] bg-[var(--lime)]"
        style={{ width: `${scrollPct * 100}%` }}
        aria-hidden="true"
      />

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--night-line)] bg-[var(--night)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3.5 sm:px-8">
          <Logo />
          <nav
            className="order-3 flex w-full flex-wrap gap-x-6 gap-y-1 text-sm font-medium text-[var(--paper-2)] lg:order-2 lg:w-auto"
            aria-label="Sections"
          >
            {NAV_LINKS.map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={(e) => handleAnchorClick(e, href)}
                className="group relative py-1 transition hover:text-[var(--paper)]"
              >
                {label}
                <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-[var(--lime)] transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>
          <div className="order-2 ml-auto flex items-center gap-2 lg:order-3">
            {!isAuthenticated && (
              <Link
                to="/login"
                className="rounded-full px-3.5 py-2 text-sm font-semibold text-[var(--paper-2)] transition hover:bg-[var(--night-3)] hover:text-[var(--paper)]"
              >
                Login
              </Link>
            )}
            <Link
              to={primaryCtaTarget}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)] transition hover:bg-[#d8ff70]"
            >
              {primaryCtaLabel} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ---------- HERO ---------- */}
        <section className="relative overflow-hidden">
          <div
            className="dot-grid-dark pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_70%_60%_at_70%_40%,black,transparent)]"
            aria-hidden="true"
          />
          <div className="relative mx-auto grid max-w-7xl items-center gap-6 px-4 pb-14 pt-12 sm:px-8 lg:min-h-[calc(100svh-64px)] lg:grid-cols-[1.05fr_1fr] lg:pb-20 lg:pt-8">
            <div className="relative z-10">
              <p className="rise mono inline-flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--paper-2)]">
                <span className="blink h-2 w-2 rounded-full bg-[var(--lime)]" />
                AI agents that act — with your approval
              </p>
              <h1 className="mt-6 text-[clamp(3.4rem,11vw,8.5rem)] font-semibold uppercase leading-[0.92] tracking-[-0.02em]">
                <span className="rise rise-1 block">Words in.</span>
                <span className="rise rise-2 block">
                  <span className="serif-i normal-case text-[var(--lime)]">
                    Work
                  </span>{" "}
                  out.
                </span>
              </h1>
              <p className="rise rise-3 mt-7 max-w-md text-lg leading-relaxed text-[var(--paper-2)]">
                Not a chatbot. Give an instruction in plain words and your agent
                executes it across Gmail, Calendar, and Instagram — pausing at
                the approval gate before anything is sent, scheduled, or
                published.
              </p>
              <div className="rise rise-4 mt-9 flex flex-wrap items-center gap-3">
                <Magnetic
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--lime)] px-7 py-3.5 text-[15px] font-semibold text-[var(--lime-ink)] hover:bg-[#d8ff70]"
                >
                  {primaryCtaLabel} <ArrowRight size={16} />
                </Magnetic>
                <a
                  href="#machine"
                  onClick={(e) => handleAnchorClick(e, "#machine")}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--night-line)] px-7 py-3.5 text-[15px] font-semibold transition hover:border-[var(--paper-3)] hover:bg-[var(--night-2)]"
                >
                  See the machine
                </a>
              </div>
              <p className="mono mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[11px] uppercase tracking-[0.18em] text-[var(--paper-3)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-[var(--lime)]" />
                  Approval before every write
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Lock size={13} className="text-[var(--lime)]" />
                  Encrypted OAuth tokens
                </span>
              </p>
            </div>

            {/* Orbital machine + interactive approval preview card */}
            <div className="rise rise-2 relative mx-auto aspect-square w-full max-w-[560px]">
              <OrbitalCore approved={heroApproved} />
              <div className="absolute inset-x-0 -bottom-2 mx-auto w-[min(92%,400px)] sm:bottom-2">
                {heroApproved ? (
                  <div className="step-in rounded-2xl border border-[var(--lime)]/50 bg-[var(--night-2)]/95 p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur">
                    <p className="flex items-center gap-2 text-sm font-semibold text-[var(--lime)]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--lime-ink)]">
                        <Check size={14} strokeWidth={3} />
                      </span>
                      Reminder added to Google Calendar
                    </p>
                    <p className="mt-1.5 text-sm text-[var(--paper-2)]">
                      Tomorrow, 7:05 PM — one hour before the round. That is the
                      whole flow.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handlePrimaryCta}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime)] px-4 py-2 text-sm font-semibold text-[var(--lime-ink)] hover:bg-[#d8ff70]"
                      >
                        {primaryCtaLabel} <ArrowRight size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeroApproved(false)}
                        className="rounded-full border border-[var(--night-line)] px-4 py-2 text-sm font-semibold hover:bg-[var(--night-3)]"
                      >
                        Replay
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[var(--night-line)] bg-[var(--night-2)]/95 p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur">
                    <p className="text-sm leading-relaxed text-[var(--paper-2)]">
                      “Remind me 1 hour before the next Codeforces round”
                    </p>
                    <p className="mt-2.5 flex items-center gap-2 text-sm font-semibold">
                      <Clock size={15} className="text-[var(--lime)]" />
                      Approval needed
                      <span className="mono text-[10px] font-medium uppercase tracking-widest text-[var(--paper-3)]">
                        Calendar · Tomorrow 7:05 PM
                      </span>
                    </p>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setHeroApproved(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime)] px-5 py-2.5 text-sm font-semibold text-[var(--lime-ink)] hover:bg-[#d8ff70]"
                      >
                        <Check size={14} strokeWidth={3} /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={handlePrimaryCta}
                        className="rounded-full border border-[var(--night-line)] px-5 py-2.5 text-sm font-semibold hover:bg-[var(--night-3)]"
                      >
                        {primaryCtaLabel}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div
            className="relative mx-auto flex max-w-7xl items-center gap-3 px-4 pb-8 sm:px-8"
            aria-hidden="true"
          >
            <span className="flex h-9 w-6 items-start justify-center rounded-full border border-[var(--night-line)] pt-1.5">
              <span className="scroll-cue h-1.5 w-1.5 rounded-full bg-[var(--lime)]" />
            </span>
            <span className="mono text-[10px] uppercase tracking-[0.24em] text-[var(--paper-3)]">
              Scroll — follow one command through the machine
            </span>
          </div>
        </section>

        {/* ---------- TOOLS STRIP ---------- */}
        <div className="border-y border-[var(--night-line)]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-4 sm:justify-between sm:px-8">
            {TOOL_IDS.map((t) => {
              const Icon = TOOLS[t].icon;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setActiveTool(t);
                    const reduced = window.matchMedia(
                      "(prefers-reduced-motion: reduce)",
                    ).matches;
                    document
                      .getElementById("tools")
                      ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
                  }}
                  className="flex items-center gap-2.5 text-sm font-medium text-[var(--paper-2)] transition hover:text-[var(--paper)]"
                >
                  <Icon size={16} style={{ color: TOOLS[t].color }} />
                  {TOOLS[t].name}
                  <span className="mono hidden text-[10px] uppercase tracking-widest text-[var(--paper-3)] md:inline">
                    {TOOLS[t].gate}
                  </span>
                  <span
                    className="ml-3 hidden h-1.5 w-1.5 rotate-45 bg-[var(--lime)] lg:block"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* ---------- SCROLL STORY ---------- */}
        <section
          id="machine"
          ref={storyRef}
          className="relative mx-auto max-w-7xl px-4 sm:px-8"
        >
          <div className="grid gap-10 lg:grid-cols-2">
            <div className="pt-20 lg:sticky lg:top-24 lg:flex lg:h-[calc(100svh-6rem)] lg:flex-col lg:justify-center lg:pt-0">
              <SectionTag n="01" label="The approval machine" />
              <h2 className="mt-5 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.02] tracking-tight">
                One command.
                <br />
                <span className="serif-i text-[var(--lime)]">Five</span>{" "}
                checkpoints.
              </h2>

              <div className="relative mt-10 hidden max-w-md lg:block">
                <div className="rounded-2xl border border-[var(--night-line)] bg-[var(--night-2)] p-5">
                  <p className="mono text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)]">
                    Command
                  </p>
                  <p className="mt-2 leading-relaxed">
                    “Check upcoming coding contests and add a reminder 1 hour
                    before the next Codeforces round”
                  </p>
                  <div className="mt-5 space-y-2.5">
                    {STORY_STEPS.map((s, i) => (
                      <div
                        key={s.title}
                        className={`flex items-center gap-3 text-sm transition-all duration-500 ${
                          i < storyStep
                            ? "text-[var(--paper-2)]"
                            : i === storyStep
                              ? "text-[var(--paper)]"
                              : "text-[var(--paper-3)] opacity-50"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all duration-500 ${
                            i < storyStep
                              ? "border-[var(--lime)] bg-[var(--lime)] text-[var(--lime-ink)]"
                              : i === storyStep
                                ? "border-[var(--lime)] text-[var(--lime)]"
                                : "border-[var(--night-line)]"
                          }`}
                        >
                          {i < storyStep ? (
                            <Check size={11} strokeWidth={3.5} />
                          ) : (
                            <span className="mono text-[9px]">{i + 1}</span>
                          )}
                        </span>
                        <span className="font-medium">{s.title}</span>
                        {i === storyStep && (
                          <span className="mono ml-auto text-[9px] uppercase tracking-widest text-[var(--lime)]">
                            {s.meta}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 h-1 overflow-hidden rounded-full bg-[var(--night-3)]">
                    <div
                      className="h-full rounded-full bg-[var(--lime)] transition-all duration-700"
                      style={{ width: `${((storyStep + 1) / 5) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pb-20 lg:py-[18svh]">
              {STORY_STEPS.map((s, i) => (
                <article
                  key={s.title}
                  className={`border-t border-[var(--night-line)] py-10 transition-opacity duration-500 lg:flex lg:min-h-[52svh] lg:flex-col lg:justify-center lg:py-0 ${
                    storyStep === i ? "opacity-100" : "lg:opacity-35"
                  }`}
                >
                  <p className="mono text-sm text-[var(--lime)]">
                    0{i + 1}
                    <span className="ml-3 text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)]">
                      {s.meta}
                    </span>
                  </p>
                  <h3 className="mt-4 text-[clamp(1.9rem,4vw,3rem)] font-semibold tracking-tight">
                    {s.title}
                  </h3>
                  <p className="mt-4 max-w-md text-[17px] leading-relaxed text-[var(--paper-2)]">
                    {s.body}
                  </p>
                  {i === 2 && (
                    <button
                      type="button"
                      onClick={handlePrimaryCta}
                      className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-[var(--lime)]/60 px-5 py-2.5 text-sm font-semibold text-[var(--lime)] transition hover:bg-[var(--lime)] hover:text-[var(--lime-ink)]"
                    >
                      Stand at the gate yourself <ArrowUpRight size={15} />
                    </button>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- TOOLS / ORBITAL INDEX ---------- */}
        <section
          id="tools"
          className="border-t border-[var(--night-line)] bg-[var(--night-2)]"
        >
          <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28">
            <Reveal>
              <SectionTag n="02" label="Connected tools" />
              <h2 className="mt-5 max-w-3xl text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.02] tracking-tight">
                Five tools in orbit.
                <br />
                <span className="serif-i text-[var(--lime)]">You</span> decide
                which ones fly.
              </h2>
            </Reveal>

            <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
              <Reveal>
                <div role="tablist" aria-label="Tools">
                  {TOOL_IDS.map((t, i) => {
                    const Icon = TOOLS[t].icon;
                    const on = t === activeTool;
                    return (
                      <button
                        key={t}
                        type="button"
                        role="tab"
                        aria-selected={on}
                        onClick={() => setActiveTool(t)}
                        className={`group flex w-full items-center gap-4 border-t border-[var(--night-line)] py-5 text-left transition last:border-b ${
                          on ? "" : "opacity-55 hover:opacity-90"
                        }`}
                      >
                        <span className="mono text-xs text-[var(--paper-3)]">
                          0{i + 1}
                        </span>
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition"
                          style={{
                            borderColor: on
                              ? TOOLS[t].color
                              : "var(--night-line)",
                            color: TOOLS[t].color,
                          }}
                        >
                          <Icon size={19} />
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block truncate font-semibold tracking-tight transition-all ${
                              on ? "text-2xl" : "text-xl"
                            }`}
                          >
                            {TOOLS[t].name}
                          </span>
                          <span className="mono block text-[10px] uppercase tracking-widest text-[var(--paper-3)]">
                            {TOOLS[t].access}
                          </span>
                        </span>
                        <ArrowRight
                          size={18}
                          className={`ml-auto shrink-0 transition-all ${
                            on
                              ? "translate-x-0 text-[var(--lime)] opacity-100"
                              : "-translate-x-1 opacity-0 group-hover:opacity-60"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              </Reveal>

              <Reveal delay={120}>
                <div
                  key={activeTool}
                  className="step-in relative overflow-hidden rounded-3xl border border-[var(--night-line)] bg-[var(--night)] p-6 sm:p-9"
                >
                  <div
                    className="spin-ring pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full border border-dashed"
                    style={{ borderColor: `${TOOLS[activeTool].color}44` }}
                    aria-hidden="true"
                  />
                  <div
                    className="spin-ring-rev pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full border"
                    style={{ borderColor: `${TOOLS[activeTool].color}2a` }}
                    aria-hidden="true"
                  />
                  <span
                    className="relative flex h-14 w-14 items-center justify-center rounded-2xl border"
                    style={{
                      borderColor: `${TOOLS[activeTool].color}66`,
                      color: TOOLS[activeTool].color,
                    }}
                  >
                    <ActiveIcon size={26} />
                  </span>
                  <h3 className="relative mt-6 text-3xl font-semibold tracking-tight">
                    {TOOLS[activeTool].name}
                  </h3>
                  <p className="relative mt-2 max-w-md leading-relaxed text-[var(--paper-2)]">
                    {TOOLS[activeTool].desc}
                  </p>

                  <p className="mono relative mt-8 text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)]">
                    You say
                  </p>
                  <p className="relative mt-2 rounded-2xl rounded-bl-md bg-[var(--night-3)] px-4 py-3.5 leading-relaxed [overflow-wrap:anywhere]">
                    “{TOOLS[activeTool].command}”
                  </p>
                  <p className="mono relative mt-6 text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)]">
                    The machine does
                  </p>
                  <p className="relative mt-2 flex items-start gap-2.5 leading-relaxed text-[var(--paper-2)]">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--lime-ink)]">
                      <Check size={11} strokeWidth={3.5} />
                    </span>
                    {TOOLS[activeTool].outcome}
                  </p>
                  <div className="relative mt-8 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handlePrimaryCta}
                      className="inline-flex items-center gap-2 rounded-full bg-[var(--lime)] px-5 py-2.5 text-sm font-semibold text-[var(--lime-ink)] hover:bg-[#d8ff70]"
                    >
                      {primaryCtaLabel} <ArrowRight size={14} />
                    </button>
                    <span className="mono inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-[var(--paper-3)]">
                      <ShieldCheck size={13} className="text-[var(--lime)]" />
                      {TOOLS[activeTool].gate}
                    </span>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------- FEATURES / EDITORIAL INDEX ---------- */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28"
        >
          <Reveal>
            <SectionTag n="03" label="Why it feels different" />
            <h2 className="mt-5 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.02] tracking-tight">
              Built for action,
              <br />
              not just{" "}
              <span className="serif-i text-[var(--lime)]">answers.</span>
            </h2>
          </Reveal>
          <div className="mt-14">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title}>
                <article className="group grid gap-3 border-t border-[var(--night-line)] py-8 transition-colors last:border-b hover:bg-[var(--night-2)] sm:grid-cols-[90px_1fr_1.2fr_40px] sm:items-baseline sm:gap-6 sm:px-4">
                  <p className="mono text-sm text-[var(--paper-3)]">
                    /0{i + 1}
                  </p>
                  <h3 className="flex items-center gap-3 text-xl font-semibold tracking-tight sm:text-2xl">
                    <f.icon size={20} className="shrink-0 text-[var(--lime)]" />
                    {f.title}
                  </h3>
                  <p className="max-w-xl leading-relaxed text-[var(--paper-2)]">
                    {f.body}
                  </p>
                  <ArrowUpRight
                    size={20}
                    className="hidden text-[var(--paper-3)] transition-all group-hover:translate-x-1 group-hover:text-[var(--lime)] sm:block"
                    aria-hidden="true"
                  />
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------- USE CASES / HORIZONTAL ---------- */}
        <section className="border-t border-[var(--night-line)] bg-[var(--night-2)] py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-8">
            <Reveal>
              <SectionTag n="04" label="In the wild" />
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                <h2 className="text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.02] tracking-tight">
                  One sentence.
                  <br />
                  <span className="serif-i text-[var(--lime)]">Real</span> work
                  done.
                </h2>
                <p className="mono hidden text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)] md:block">
                  Scroll sideways →
                </p>
              </div>
            </Reveal>
          </div>
          <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-2 sm:px-8 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))]">
            {USE_CASES.map((u, i) => (
              <button
                key={u.who}
                type="button"
                onClick={handlePrimaryCta}
                className="group flex w-[85vw] max-w-[520px] shrink-0 snap-start flex-col rounded-3xl border border-[var(--night-line)] bg-[var(--night)] p-7 text-left transition hover:border-[var(--paper-3)] sm:p-9"
              >
                <span className="flex items-center justify-between">
                  <span className="mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--lime)]">
                    {u.who}
                  </span>
                  <span className="mono text-xs text-[var(--paper-3)]">
                    0{i + 1} / 03
                  </span>
                </span>
                <span className="mt-6 block text-[clamp(1.7rem,4vw,2.4rem)] font-semibold leading-tight tracking-tight">
                  {u.headline}
                </span>
                <span className="mt-4 block leading-relaxed text-[var(--paper-2)]">
                  {u.body}
                </span>
                <span className="mt-7 block rounded-2xl rounded-bl-md bg-[var(--night-3)] px-4 py-3.5 text-sm leading-relaxed [overflow-wrap:anywhere]">
                  “{u.prompt}”
                </span>
                <span className="mt-4 flex items-center gap-2 text-sm font-semibold text-[var(--lime)]">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--lime-ink)]">
                    <Check size={11} strokeWidth={3.5} />
                  </span>
                  {u.result}
                </span>
                <span className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold">
                  {primaryCtaLabel}
                  <ArrowRight
                    size={15}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </span>
              </button>
            ))}
            <div className="flex w-[70vw] max-w-[380px] shrink-0 snap-start flex-col items-start justify-center rounded-3xl bg-[var(--lime)] p-7 text-[var(--lime-ink)] sm:p-9">
              <p className="text-[clamp(1.7rem,4vw,2.4rem)] font-semibold leading-tight tracking-tight">
                Your sentence goes here.
              </p>
              <p className="mt-4 leading-relaxed opacity-80">
                Whatever sits between your apps right now — say it, approve it,
                done.
              </p>
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--lime-ink)] px-6 py-3 text-sm font-semibold text-[var(--lime)] transition hover:opacity-85"
              >
                {primaryCtaLabel} <ArrowRight size={15} />
              </button>
            </div>
          </div>
        </section>

        {/* ---------- SAFETY / THE GATE FLIP ---------- */}
        <section
          id="safety"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28"
        >
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <Reveal>
              <SectionTag n="05" label="Safety" />
              <h2 className="mt-5 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.02] tracking-tight">
                Powerful agents.
                <br />
                <span className="serif-i text-[var(--lime)]">You</span> hold the
                gate.
              </h2>
              <div className="mt-10 space-y-0">
                {SAFETY_ITEMS.map((s) => (
                  <article
                    key={s.title}
                    className="flex gap-4 border-t border-[var(--night-line)] py-6 last:border-b"
                  >
                    <s.icon
                      size={22}
                      className="mt-0.5 shrink-0 text-[var(--lime)]"
                    />
                    <div>
                      <h3 className="font-semibold tracking-tight">
                        {s.title}
                      </h3>
                      <p className="mt-1 max-w-md text-[15px] leading-relaxed text-[var(--paper-2)]">
                        {s.body}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="flip-scene mx-auto w-full max-w-[460px]">
                <div className={`flip-inner ${gateFlipped ? "flipped" : ""}`}>
                  <div className="flip-face rounded-3xl border border-[var(--night-line)] bg-[var(--night-2)] p-7 sm:p-9">
                    <p className="mono flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)]">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="pulse-ring absolute inset-0 rounded-full bg-[var(--lime)]" />
                        <span className="relative h-2.5 w-2.5 rounded-full bg-[var(--lime)]" />
                      </span>
                      Waiting at the gate
                    </p>
                    <h3 className="mt-5 text-2xl font-semibold tracking-tight">
                      Send email via Gmail
                    </h3>
                    <dl className="mt-6 space-y-3.5 text-sm">
                      {[
                        ["To", "Your team lead"],
                        ["Subject", "Today’s report is ready"],
                        [
                          "Body",
                          "Hi, today’s report is ready for your review. Let me know if you’d like any changes.",
                        ],
                      ].map(([k, v]) => (
                        <div
                          key={k}
                          className="grid grid-cols-[76px_1fr] gap-3"
                        >
                          <dt className="mono pt-0.5 text-[10px] uppercase tracking-widest text-[var(--paper-3)]">
                            {k}
                          </dt>
                          <dd className="leading-relaxed text-[var(--paper-2)] [overflow-wrap:anywhere]">
                            {v}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <p className="mt-6 text-sm text-[var(--paper-3)]">
                      Nothing has been sent. Nothing will be, until you say so.
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setGateFlipped(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime)] px-6 py-3 text-sm font-semibold text-[var(--lime-ink)] hover:bg-[#d8ff70]"
                      >
                        <Check size={15} strokeWidth={3} /> Approve &amp;
                        execute
                      </button>
                      <button
                        type="button"
                        onClick={handlePrimaryCta}
                        className="rounded-full border border-[var(--night-line)] px-6 py-3 text-sm font-semibold hover:bg-[var(--night-3)]"
                      >
                        {primaryCtaLabel}
                      </button>
                    </div>
                  </div>

                  <div
                    className="flip-face flip-back flex flex-col rounded-3xl bg-[var(--lime)] p-7 text-[var(--lime-ink)] sm:p-9"
                    aria-hidden={!gateFlipped}
                  >
                    <p className="mono text-[10px] uppercase tracking-[0.22em] opacity-70">
                      Gate opened · Executed · Logged
                    </p>
                    <span className="mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--lime-ink)] text-[var(--lime)]">
                      <Check size={30} strokeWidth={3} />
                    </span>
                    <h3 className="mt-6 text-3xl font-semibold tracking-tight">
                      Email sent.
                    </h3>
                    <p className="mt-2 max-w-xs leading-relaxed opacity-80">
                      On its way, saved in your Sent folder, and written into
                      your activity history.
                    </p>
                    <div className="mt-auto flex flex-wrap gap-2.5 pt-8">
                      <button
                        type="button"
                        onClick={handlePrimaryCta}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime-ink)] px-6 py-3 text-sm font-semibold text-[var(--lime)] hover:opacity-85"
                      >
                        Do it for real <ArrowRight size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setGateFlipped(false)}
                        className="rounded-full border border-[var(--lime-ink)]/40 px-6 py-3 text-sm font-semibold hover:bg-black/5"
                      >
                        Flip back
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section
          id="faq"
          className="border-t border-[var(--night-line)] bg-[var(--night-2)]"
        >
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
            <Reveal>
              <SectionTag n="06" label="Questions" />
              <h2 className="mt-5 text-[clamp(2.2rem,5vw,3.6rem)] font-semibold leading-[1.02] tracking-tight">
                Asked,
                <br />
                <span className="serif-i text-[var(--lime)]">answered.</span>
              </h2>
            </Reveal>
            <Reveal delay={100}>
              <div className="divide-y divide-[var(--night-line)] border-y border-[var(--night-line)]">
                {FAQS.map(([q, a], i) => (
                  <div key={q}>
                    <button
                      type="button"
                      aria-expanded={faqOpen === i}
                      onClick={() => setFaqOpen(faqOpen === i ? null : i)}
                      className="flex w-full items-center gap-4 py-5 text-left"
                    >
                      <span className="mono text-xs text-[var(--paper-3)]">
                        0{i + 1}
                      </span>
                      <span
                        className={`font-semibold tracking-tight transition ${
                          faqOpen === i ? "text-[var(--lime)]" : ""
                        }`}
                      >
                        {q}
                      </span>
                      <ChevronDown
                        size={18}
                        className={`ml-auto shrink-0 text-[var(--paper-3)] transition-transform duration-300 ${
                          faqOpen === i ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {faqOpen === i && (
                      <p className="step-in pb-6 pl-9 pr-4 leading-relaxed text-[var(--paper-2)]">
                        {a}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- FINAL CTA ---------- */}
        <section className="relative overflow-hidden">
          <div
            className="dot-grid-dark pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_60%_70%_at_50%_60%,black,transparent)]"
            aria-hidden="true"
          />
          <span
            className="mono pointer-events-none absolute left-[6%] top-16 hidden -rotate-6 rounded-full border border-[var(--night-line)] px-3 py-1.5 text-[10px] uppercase tracking-widest text-[var(--paper-3)] lg:block"
            aria-hidden="true"
          >
            “remind me…”
          </span>
          <span
            className="mono pointer-events-none absolute right-[7%] top-28 hidden rotate-3 rounded-full border border-[var(--night-line)] px-3 py-1.5 text-[10px] uppercase tracking-widest text-[var(--paper-3)] lg:block"
            aria-hidden="true"
          >
            “send it to…”
          </span>
          <span
            className="mono pointer-events-none absolute bottom-24 left-[10%] hidden rotate-2 rounded-full border border-[var(--lime)]/40 px-3 py-1.5 text-[10px] uppercase tracking-widest text-[var(--lime)] lg:block"
            aria-hidden="true"
          >
            approved ✓
          </span>
          <span
            className="mono pointer-events-none absolute bottom-36 right-[9%] hidden -rotate-3 rounded-full border border-[var(--night-line)] px-3 py-1.5 text-[10px] uppercase tracking-widest text-[var(--paper-3)] lg:block"
            aria-hidden="true"
          >
            “post this…”
          </span>

          <div className="relative mx-auto max-w-5xl px-4 py-24 text-center sm:px-8 sm:py-36">
            <Reveal>
              <h2 className="text-[clamp(2.8rem,9vw,7rem)] font-semibold uppercase leading-[0.95] tracking-[-0.02em]">
                Say it.
                <br />
                <span className="serif-i normal-case text-[var(--lime)]">
                  Approve
                </span>{" "}
                it.
                <br />
                Done.
              </h2>
              <p className="mx-auto mt-7 max-w-lg text-lg leading-relaxed text-[var(--paper-2)]">
                Create your first agent, give it one instruction, and watch it
                stop at the gate — waiting for you, exactly as it should.
              </p>
              <div className="mt-10 flex justify-center">
                <Magnetic
                  onClick={handlePrimaryCta}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--lime)] px-9 py-4 text-base font-semibold text-[var(--lime-ink)] hover:bg-[#d8ff70]"
                >
                  {primaryCtaLabel} <ArrowRight size={17} />
                </Magnetic>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--night-line)]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-4 px-4 py-9 sm:px-8">
          <Logo />
          <nav
            className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--paper-2)]"
            aria-label="Footer"
          >
            {NAV_LINKS.map(([label, href]) => (
              <a
                key={href}
                href={href}
                onClick={(e) => handleAnchorClick(e, href)}
                className="transition hover:text-[var(--paper)]"
              >
                {label}
              </a>
            ))}
          </nav>
          <Link
            to={primaryCtaTarget}
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--lime)] hover:underline hover:underline-offset-4"
          >
            {isAuthenticated ? "Open Automate AI" : "Get Started"}
            <ArrowUpRight size={15} />
          </Link>
          <p className="mono w-full text-[10px] uppercase tracking-[0.22em] text-[var(--paper-3)]">
            Words in. Work out. — Agents that act, with your approval.
          </p>
        </div>
      </footer>
    </div>
  );
}
