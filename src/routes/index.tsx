import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useInView } from "motion/react";
import emailjs from "@emailjs/browser";
import { Reveal } from "@/components/site/Reveal";
import { StableDemo } from "@/components/site/StableDemo";
import "@/landing.css";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

/** Base path for static assets (works at the site root and under any sub-path). */
const A = import.meta.env.BASE_URL;
const HERO_VIDEO =
  (import.meta.env.VITE_HERO_VIDEO as string | undefined) ||
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260808_112712_da9d53df-6d27-4b12-bdf6-aa9dc2622bdf.mp4";
const CORVV_URL = "https://corvvtech.com";
const CONTACT_EMAIL = "afeef@corvvtech.com";

const NAV = [
  { href: "#platform", label: "Platform" },
  { href: "#how", label: "How it works" },
  { href: "#demo", label: "Live demo" },
  { href: "#faq", label: "FAQ" },
];

/** Jump to the contact form with a reason preselected. */
function pickReason(reason: string) {
  const el = document.getElementById("reason") as HTMLSelectElement | null;
  if (el) el.value = reason;
}

function Arrow() {
  return (
    <svg className="ico" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h9.5M8.5 4l4 4-4 4" />
    </svg>
  );
}
function ArrowUpRight() {
  return (
    <svg className="ico" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 11 11 5M6 5h5v5" />
    </svg>
  );
}

function Wordmark({ className }: { className?: string }) {
  return <img className={className} src={`${A}stable-wordmark.svg`} alt="Stable" width={745} height={130} />;
}

type Theme = "dark" | "light";
function readTheme(): Theme {
  try {
    const t = localStorage.getItem("stable-theme");
    if (t === "light" || t === "dark") return t;
  } catch { /* storage unavailable */ }
  return "dark";
}

function ThemeToggle({ theme, onTheme, tabIndex }: { theme: Theme; onTheme: () => void; tabIndex?: number }) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      className="theme-btn"
      onClick={onTheme}
      tabIndex={tabIndex}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z" />
        </svg>
      )}
    </button>
  );
}

/* ================================================================ */
/*  PAGE                                                            */
/* ================================================================ */
export function LandingPage() {
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [theme, setTheme] = useState<Theme>(readTheme);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle("dark", theme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#050505" : "#f7f7f8");
    try { localStorage.setItem("stable-theme", theme); } catch { /* storage unavailable */ }
  }, [theme]);
  const flip = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  useEffect(() => {
    document.body.classList.add("st-body");
    return () => document.body.classList.remove("st-body");
  }, []);
  useEffect(() => {
    document.body.classList.toggle("st-lock", open);
  }, [open]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onResize = () => {
      if (window.innerWidth / window.innerHeight > 1.1 && window.innerWidth > 860) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, []);
  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > window.innerHeight * 0.82);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggle = () => setOpen((v) => !v);

  return (
    <div className={`st${open ? " is-open" : ""}`}>
      <StickyBar show={stuck} open={open} onToggle={toggle} theme={theme} onTheme={flip} />
      <Hero open={open} onToggle={toggle} theme={theme} onTheme={flip} />
      <Menu open={open} onClose={close} />
      <div className="content">
        <Overview />
        <Pillars />
        <Problem />
        <HowItWorks />
        <Product />
        <LiveDemo />
        <Architecture />
        <Integration />
        <Industries />
        <BuiltByCorvv />
        <Faq />
        <Contact />
        <FinalCta />
      </div>
      <Footer />
    </div>
  );
}

/* ================================================================ */
/*  HERO                                                            */
/* ================================================================ */
function AutoVideo({ src, className, poster }: { src: string; className: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }, []);
  return (
    <video ref={ref} className={className} autoPlay muted loop playsInline preload="auto" poster={poster} aria-hidden="true">
      <source src={src} type="video/mp4" />
    </video>
  );
}

function Hero({ open, onToggle, theme, onTheme }: { open: boolean; onToggle: () => void; theme: Theme; onTheme: () => void }) {
  return (
    <div className="stage" id="top">
      <div className="plate">
        <AutoVideo className="plate-video" src={HERO_VIDEO} poster={`${A}hero-poster.jpg`} />
      </div>

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Stable — home">
          <Wordmark className="brand-mark" />
          <span className="brand-sub">A product of Corvv Technologies</span>
        </a>
        <nav className="links" aria-label="Primary">
          {NAV.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="top-actions">
          <ThemeToggle theme={theme} onTheme={onTheme} />
          <a className="pill pill-nav" href="#contact" onClick={() => pickReason("Early access")}>
            <span>Early access</span>
            <Arrow />
          </a>
          <div className="burger">
            <BurgerButton open={open} onToggle={onToggle} id="burger" />
          </div>
        </div>
      </header>

      <main className="hero">
        <h1 className="headline">
          <span>The Trust Layer</span> <span className="accent">for Production AI</span>
        </h1>
        <p className="sub">
          <span>Monitor, govern, secure, and verify every AI interaction —</span>{" "}
          <span>one control plane between your apps and your models.</span>
        </p>
        <div className="actions">
          <a className="btn-red pill-cta" href="#contact" onClick={() => pickReason("Early access")}>
            <span>Get early access</span>
            <Arrow />
          </a>
          <a className="ghost" href="#contact" onClick={() => pickReason("Book a demo")}>
            Book a demo <ArrowUpRight />
          </a>
        </div>
      </main>

      <div className="logos" aria-label="The four pillars of Stable">
        {PILLARS.map((p) => (
          <a className="lg" href="#platform" key={p.title}>
            <PillarIcon kind={p.icon} />
            <b>{p.short}</b>
          </a>
        ))}
      </div>
    </div>
  );
}

function BurgerButton({ open, onToggle, id }: { open: boolean; onToggle: () => void; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      className="burger-btn"
      aria-controls="menu"
      aria-expanded={open}
      aria-label={open ? "Close menu" : "Open menu"}
      onClick={onToggle}
    >
      <i />
      <i />
    </button>
  );
}

function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = open ? 0 : -1;
  return (
    <nav className="menu" id="menu" aria-hidden={!open} aria-label="Mobile">
      <div className="menu-inner">
        <p className="menu-eyebrow">Menu</p>
        <ul className="menu-list">
          {[...NAV, { href: "#contact", label: "Contact" }].map((l) => (
            <li key={l.href}>
              <a href={l.href} onClick={onClose} tabIndex={t}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="menu-foot">
          <a className="btn-red" href="#contact" onClick={() => { pickReason("Early access"); onClose(); }} tabIndex={t}>
            <span>Get early access</span>
            <Arrow />
          </a>
          <a className="ghost-link" href="#contact" onClick={() => { pickReason("Book a demo"); onClose(); }} tabIndex={t}>
            Book a demo <ArrowUpRight />
          </a>
        </div>
        <p className="menu-credit">Stable · A product of Corvv Technologies</p>
      </div>
    </nav>
  );
}

function StickyBar({ show, open, onToggle, theme, onTheme }: { show: boolean; open: boolean; onToggle: () => void; theme: Theme; onTheme: () => void }) {
  const t = show ? 0 : -1;
  return (
    <div className={`sticky${show ? " show" : ""}`} aria-hidden={!show && !open}>
      <a className="sticky-brand" href="#top" aria-label="Stable — back to top" tabIndex={t}>
        <Wordmark />
      </a>
      <nav className="sticky-links" aria-label="Sections">
        {NAV.map((l) => (
          <a key={l.href} href={l.href} tabIndex={t}>
            {l.label}
          </a>
        ))}
      </nav>
      <div className="sticky-right">
        <ThemeToggle theme={theme} onTheme={onTheme} tabIndex={t} />
        <a className="pill" href="#contact" tabIndex={t} onClick={() => pickReason("Early access")}>
          <span>Early access</span>
          <Arrow />
        </a>
        <BurgerButton open={open} onToggle={onToggle} />
      </div>
    </div>
  );
}

/* ================================================================ */
/*  DATA                                                            */
/* ================================================================ */
type IconKind = "reliability" | "governance" | "security" | "trust";

const PILLARS: {
  n: string;
  icon: IconKind;
  short: string;
  title: string;
  body: string;
  points: string[];
}[] = [
  {
    n: "PILLAR 01",
    icon: "reliability",
    short: "Reliability",
    title: "AI Reliability",
    body: "Monitoring, evaluation, and scoring of AI outputs in production — catching failures before users do.",
    points: ["Continuous online + offline evals", "Hallucination & drift detection", "Reliability score per route"],
  },
  {
    n: "PILLAR 02",
    icon: "governance",
    short: "Governance",
    title: "AI Governance",
    body: "Policy, audit, and compliance controls that keep AI behavior accountable and traceable.",
    points: ["Policy enforcement at the gateway", "Immutable audit trails", "Compliance-ready reporting"],
  },
  {
    n: "PILLAR 03",
    icon: "security",
    short: "Security",
    title: "AI Security",
    body: "Protecting AI systems against adversarial inputs, data leakage, and misuse at the model boundary.",
    points: ["Prompt-injection defense", "PII redaction & leak prevention", "Abuse and misuse detection"],
  },
  {
    n: "PILLAR 04",
    icon: "trust",
    short: "Inter-Agent Trust",
    title: "Inter-Agent Trust",
    body: "Verification and trust scoring between autonomous agents operating together.",
    points: ["Agent identity verification", "Trust scores between agents", "Scoped delegation controls"],
  },
];

function PillarIcon({ kind }: { kind: IconKind }) {
  const common = {
    viewBox: "0 0 28 28",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (kind) {
    case "reliability":
      return (
        <svg {...common}>
          <circle cx="14" cy="14" r="11.8" />
          <path d="M6.5 14.5h4l2.2-5 3.2 10 2.2-5h3.4" />
        </svg>
      );
    case "governance":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="22" height="22" rx="3" />
          <path d="M8.5 10h11M8.5 14.5h11M8.5 19h6.5" />
        </svg>
      );
    case "security":
      return (
        <svg {...common}>
          <path d="M14 2.6 23.5 6v7.4c0 5.8-4 10.1-9.5 12.2C8.5 23.5 4.5 19.2 4.5 13.4V6z" />
          <path d="m9.8 14.2 3 3 5.6-6" />
        </svg>
      );
    case "trust":
      return (
        <svg {...common}>
          <circle cx="9" cy="14" r="6.4" />
          <circle cx="19" cy="14" r="6.4" />
        </svg>
      );
  }
}

/* ---------- animated pillar visuals (identical frame for all four) ---------- */
function PillarViz({ kind }: { kind: IconKind }) {
  if (kind === "reliability") {
    const d = "M0 70 L40 70 L55 70 L65 40 L78 96 L90 58 L100 70 L150 70 L162 52 L172 84 L182 70 L260 70";
    return (
      <div className="viz">
        <svg viewBox="0 0 260 120" preserveAspectRatio="none" aria-hidden="true">
          <path className="viz-grid" d="M0 30H260M0 60H260M0 90H260" />
          <path className="viz-trace" d={d} pathLength={1} />
          <circle r="3.2" className="viz-dot">
            <animateMotion dur="3.2s" repeatCount="indefinite" path={d} />
          </circle>
        </svg>
        <span className="viz-tag">score 98.4%</span>
      </div>
    );
  }
  if (kind === "governance") {
    const rows = [
      ["allow", "policy.pii_redact"],
      ["allow", "policy.region=uae"],
      ["audit", "trace 8a21 · signed"],
      ["allow", "policy.tone_check"],
      ["block", "policy.financial_advice"],
      ["audit", "trace 9c04 · signed"],
    ];
    const list = (
      <ul>
        {rows.map(([v, t], i) => (
          <li key={i}>
            <b className={v === "block" ? "bad" : ""}>{v}</b>
            <span>{t}</span>
          </li>
        ))}
      </ul>
    );
    return (
      <div className="viz viz-log" aria-hidden="true">
        <div className="viz-scroll">
          {list}
          {list}
        </div>
      </div>
    );
  }
  if (kind === "security") {
    return (
      <div className="viz">
        <svg viewBox="0 0 260 120" aria-hidden="true">
          <path className="viz-shield" d="M130 12 162 24v26c0 22-14 38-32 46-18-8-32-24-32-46V24z" />
          <rect className="viz-scan" x="92" y="12" width="76" height="3" />
          {[
            [40, 34], [60, 86], [212, 40], [226, 90], [22, 64], [240, 64],
          ].map(([x, y], i) => (
            <g key={i} className={`viz-threat t${i}`}>
              <circle cx={x} cy={y} r="3.4" />
              <path d={`M${x} ${y} L${x < 130 ? 96 : 164} ${Math.min(Math.max(y, 30), 90)}`} />
            </g>
          ))}
        </svg>
        <span className="viz-tag">127 blocked · 24h</span>
      </div>
    );
  }
  // inter-agent trust
  const nodes = [
    [40, 34], [40, 88], [130, 60], [220, 30], [220, 92],
  ];
  const edges = [
    [0, 2], [1, 2], [2, 3], [2, 4],
  ];
  return (
    <div className="viz">
      <svg viewBox="0 0 260 120" aria-hidden="true">
        {edges.map(([a, b], i) => {
          const d = `M${nodes[a][0]} ${nodes[a][1]} L${nodes[b][0]} ${nodes[b][1]}`;
          return (
            <g key={i}>
              <path className="viz-edge" d={d} />
              <circle r="2.6" className={i === 3 ? "viz-dot bad" : "viz-dot"}>
                <animateMotion dur={`${2 + i * 0.35}s`} repeatCount="indefinite" path={d} />
              </circle>
            </g>
          );
        })}
        {nodes.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={i === 2 ? 9 : 6} className={i === 2 ? "viz-node core" : "viz-node"} />
        ))}
      </svg>
      <span className="viz-tag">trust 0.93 · 1 denied</span>
    </div>
  );
}

function SectionHead({
  eyebrow,
  title,
  lede,
  split,
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  split?: boolean;
}) {
  return (
    <Reveal className={`sec-head${split ? " split" : ""}`}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="h2">{title}</h2>
      </div>
      {lede && <p className="lede">{lede}</p>}
    </Reveal>
  );
}

/** Section background video: loads lazily, plays only while on screen. */
function BgVideo({ name, tone = "" }: { name: string; tone?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const visible = useInView(wrap, { margin: "200px 0px" });
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (visible) {
      v.muted = true;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } else v.pause();
  }, [visible]);
  return (
    <div ref={wrap} className={`bgv ${tone}`} aria-hidden="true">
      <video ref={vid} muted loop playsInline preload="none" poster={`${A}bg/${name}.jpg`}>
        <source src={`${A}bg/${name}.mp4`} type="video/mp4" />
      </video>
    </div>
  );
}

/* ================================================================ */
/*  SECTIONS                                                        */
/* ================================================================ */
function Overview() {
  const tenets = [
    { t: "Four pillars, equal weight", b: "Reliability, Governance, Security, and Inter-Agent Trust — one integrated system, no module framed as primary." },
    { t: "Trust is measurable", b: "Stable turns confidence in AI systems into a score teams can track, alert on, and improve." },
    { t: "Built by Corvv", b: "Stable is the flagship product of Corvv Technologies, a UAE-based deep-tech company." },
  ];
  return (
    <section className="sec bg-layers" id="about">
      <div className="wrap overview">
        <Reveal className="overview-copy">
          <p className="eyebrow">Overview</p>
          <p className="statement">
            Stable is <em>the trust layer for production AI</em> — reliability, governance, security, and
            inter-agent trust in one system, so AI can be used with confidence.
          </p>
        </Reveal>
        <Reveal delay={0.1} className="stack-wrap">
          <LayerStack />
        </Reveal>
      </div>
      <div className="wrap">
        <div className="tenets">
          {tenets.map((t, i) => (
            <Reveal key={t.t} delay={i * 0.06} className="tenet">
              <h3>{t.t}</h3>
              <p>{t.b}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Isometric stack: applications → Stable → models. */
function LayerStack() {
  const layers = [
    { label: "Your apps & agents", cls: "" },
    { label: "Stable · trust layer", cls: "hot" },
    { label: "Foundation models", cls: "" },
  ];
  return (
    <div className="stack" aria-label="Stable sits between your applications and your models">
      <div className="stack-planes">
        {layers.map((l, i) => (
          <div key={l.label} className={`plane p${i} ${l.cls}`} />
        ))}
        <i className="beam" aria-hidden="true" />
      </div>
      <ul className="stack-labels">
        {layers.map((l, i) => (
          <li key={l.label} className={`l${i} ${l.cls}`}>{l.label}</li>
        ))}
      </ul>
    </div>
  );
}

function Pillars() {
  return (
    <section className="sec has-bgv" id="platform">
      <BgVideo name="pillars" tone="top" />
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Platform"
          title="Four pillars. One trust layer."
          lede="Stable sits between your application and your models. Every request is scored, governed, secured, and verified — before anything reaches production."
        />
        <div className="pillars">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06}>
              <article className="pillar">
                <PillarViz kind={p.icon} />
                <div className="pillar-top">
                  <span className="n">{p.n}</span>
                  <PillarIcon kind={p.icon} />
                </div>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
                <ul>
                  {p.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Problem() {
  const fails = [
    { t: "Silent hallucinations", b: "Confident, plausible answers that are wrong — undetectable without grounded evaluation." },
    { t: "Prompt and model drift", b: "Behavior shifts across model versions, providers, and retrieved context." },
    { t: "Ungoverned behavior", b: "No policy layer, no audit trail — nothing to show a regulator or a customer." },
    { t: "Attacks at the boundary", b: "Prompt injection, jailbreaks, and data leakage slip past traditional security tools." },
    { t: "Agents trusting agents blindly", b: "Autonomous agents delegate to each other with no identity, scope, or trust signal." },
    { t: "No reliability SLOs", b: "Without a score, AI quality cannot be owned, alerted on, or improved." },
  ];
  const ticker = [
    "hallucination · claims-bot · grounding 0.41",
    "drift · v17 → v18 · faithfulness −6.2%",
    "prompt injection · rag-search · 'ignore previous'",
    "pii leak · support-copilot · iban exposed",
    "agent loop · planner ↔ executor · 14 hops",
    "policy miss · no audit record · trace 7f3e",
  ];
  return (
    <section className="sec has-bgv" id="problem">
      <BgVideo name="problem" tone="alert" />
      <div className="ticker" aria-hidden="true">
        <div className="ticker-run">
          {[...ticker, ...ticker].map((t, i) => (
            <span key={i}><i />{t}</span>
          ))}
        </div>
      </div>
      <div className="wrap">
        <SectionHead
          split
          eyebrow="The problem"
          title="AI fails quietly in production"
          lede="Building an AI feature is the easy part. Keeping it reliable, compliant, and safe as models, prompts, agents, and traffic change is where teams get hurt — usually without an alert."
        />
        <Reveal>
          <div className="fails">
            {fails.map((f) => (
              <div className="fail" key={f.t}>
                <span className="flag" aria-hidden="true" />
                <h3>{f.t}</h3>
                <p>{f.b}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { t: "Connect", b: "Route traffic through the Stable gateway with one line of config, or instrument your stack with the SDK." },
    { t: "Observe", b: "Every prompt, tool call, retrieval, and agent hand-off is traced with full context." },
    { t: "Evaluate", b: "Built-in and custom evaluators score faithfulness, policy compliance, risk, and agent trust." },
    { t: "Enforce", b: "Block, reroute, or alert in real time — and feed every result back into your reliability score." },
  ];
  return (
    <section className="sec has-bgv" id="how">
      <BgVideo name="flow" tone="side" />
      <div className="wrap">
        <SectionHead
          eyebrow="How it works"
          title="From first request to production-grade trust"
          lede="A single integration replaces a patchwork of logging, evals, guardrails, and homegrown dashboards."
        />
        <div className="steps">
          <div className="steps-rail" aria-hidden="true"><i /></div>
          {steps.map((s, i) => (
            <Reveal key={s.t} delay={i * 0.07} className={`step s${i}`}>
              <span className="dot" aria-hidden="true" />
              <span className="n">Step {i + 1}</span>
              <h3>{s.t}</h3>
              <p>{s.b}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function CountUp({ to, decimals = 0, run }: { to: number; decimals?: number; run: boolean }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setV(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 1400);
      setV(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, to]);
  return <>{v.toFixed(decimals)}</>;
}

const EVENTS = [
  { bad: false, txt: "support-copilot · eval pass · faithfulness 0.97" },
  { bad: true, txt: "rag-search · prompt injection blocked · trace 8a21" },
  { bad: false, txt: "billing-agent → ledger-agent · trust 0.94 · allowed" },
  { bad: false, txt: "policy pii-redact · 3 fields masked" },
  { bad: true, txt: "claims-agent · reliability below SLO · alert sent" },
  { bad: false, txt: "hr-assistant · policy region=uae · allowed" },
  { bad: false, txt: "search-agent · groundedness 0.95 · pass" },
  { bad: true, txt: "unknown-agent → payments · identity unverified · denied" },
];

function Product() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const [head, setHead] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setHead((h) => (h + 1) % EVENTS.length), 2600);
    return () => window.clearInterval(id);
  }, [inView]);
  const shown = Array.from({ length: 5 }, (_, i) => ({ ...EVENTS[(head + i) % EVENTS.length], key: head + i }));
  const ages = ["now", "8s", "21s", "44s", "1m"];

  const pts = [92, 93.5, 93, 94.8, 95.2, 94.1, 96, 96.4, 95.8, 97.1, 96.6, 97.8, 98.1, 97.4, 98.4, 98.2, 98.6, 98.4];
  const W = 600, H = 180, min = 90, max = 100;
  const d = pts
    .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (pts.length - 1)) * W).toFixed(1)} ${(H - ((v - min) / (max - min)) * H).toFixed(1)}`)
    .join(" ");
  const slo = H - ((95 - min) / (max - min)) * H;

  return (
    <section className="sec bg-ribbon" id="product">
      <div className="ribbon" aria-hidden="true">
        <AutoVideo className="ribbon-video" src={`${A}stable-ribbon.mp4`} poster={`${A}stable-ribbon-poster.jpg`} />
      </div>
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Product"
          title="One console for every model and agent"
          lede="Calm under high information density. Monospaced data, and a single red accent reserved for what needs your attention."
        />
        <Reveal>
          <div ref={ref} className={`console${inView ? " in" : ""}`} role="img" aria-label="Preview of the Stable console with reliability, governance, security, and agent-trust metrics">
            <div className="console-bar">
              <span className="dots"><i /><i /><i /></span>
              <span>stable / production / overview</span>
              <span className="live"><i />LIVE</span>
            </div>
            <div className="console-body">
              <aside className="console-nav">
                {["Overview", "Reliability", "Governance", "Security", "Agent trust", "Traces", "Settings"].map((l, i) => (
                  <div key={l} className={i === 0 ? "on" : ""}>{l}</div>
                ))}
              </aside>
              <div className="console-main">
                <div className="kpis">
                  <div className="kpi"><div className="k">Reliability score</div><div className="v"><CountUp to={98.4} decimals={1} run={inView} /><small>%</small></div><div className="d">+1.2 vs last 7d</div></div>
                  <div className="kpi"><div className="k">Policy violations</div><div className="v"><CountUp to={3} run={inView} /></div><div className="d">all auto-remediated</div></div>
                  <div className="kpi alert"><div className="k">Blocked attacks</div><div className="v"><CountUp to={127} run={inView} /></div><div className="d">prompt injection · 24h</div></div>
                  <div className="kpi"><div className="k">Agent trust</div><div className="v"><CountUp to={0.93} decimals={2} run={inView} /></div><div className="d">14 agents verified</div></div>
                </div>
                <div className="console-grid">
                  <div className="panel">
                    <div className="panel-h"><span>Reliability · 24h</span><span>SLO 95%</span></div>
                    <div className="chart">
                      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
                        {[0.25, 0.5, 0.75].map((y) => (
                          <line key={y} x1="0" x2={W} y1={H * y} y2={H * y} className="chart-grid" />
                        ))}
                        <path className="chart-area" d={`${d} L${W} ${H} L0 ${H} Z`} />
                        <path className="chart-line" d={d} pathLength={1} />
                        <line x1="0" x2={W} y1={slo} y2={slo} stroke="#ef4444" strokeDasharray="4 5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                      </svg>
                    </div>
                  </div>
                  <div className="panel">
                    <div className="panel-h"><span className="live"><i />Event stream</span><span>all pillars</span></div>
                    <ul className="events">
                      {shown.map((e, i) => (
                        <li key={e.key} className={i === 0 ? "fresh" : ""}>
                          <span className={`tag${e.bad ? " bad" : ""}`} />
                          <span className="txt">{e.txt}</span>
                          <span className="t">{ages[i]}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function LiveDemo() {
  return (
    <section className="sec" id="demo">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Live demo"
          title="Watch Stable catch a failure"
          lede="Pick a scenario — a hallucination, a wrong fact, a prompt injection, a rogue agent — and see what Stable checks, scores, and lets through."
        />
        <Reveal>
          <StableDemo onCta={() => pickReason("Early access")} />
        </Reveal>
        <p className="demo-note">Live demo: every run calls a real model through the Stable engine. Gateway rules, three runs, a consistency check and a second-model evaluation decide what reaches the user. Uses a free shared model, so a run can take 10–20 seconds.</p>
      </div>
    </section>
  );
}

function Architecture() {
  return (
    <section className="sec has-bgv" id="architecture">
      <BgVideo name="network" />
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Architecture"
          title="A single control plane between apps and models"
          lede="Deploy Stable as an OpenAI-compatible gateway, an SDK, or both. Cloud, single-tenant, or inside your own VPC."
        />
        <Reveal>
          <div className="arch">
            <div className="arch-row">
              <div className="arch-col">
                <h4>Applications</h4>
                <div className="node">Web & mobile apps</div>
                <div className="node">Copilots & assistants</div>
                <div className="node">Autonomous agents</div>
                <div className="node">RAG pipelines</div>
              </div>
              <div className="wire" aria-hidden="true"><b /><b /><b /></div>
              <div className="core">
                <div className="core-h">
                  <Wordmark />
                  <span>Trust layer</span>
                </div>
                <div className="core-mods">
                  {PILLARS.map((p, i) => (
                    <div key={p.title}>
                      <span>0{i + 1}</span>
                      {p.title}
                    </div>
                  ))}
                </div>
              </div>
              <div className="wire" aria-hidden="true"><b /><b /><b /></div>
              <div className="arch-col">
                <h4>Model providers</h4>
                <div className="node">OpenAI</div>
                <div className="node">Anthropic</div>
                <div className="node">Google · Mistral</div>
                <div className="node">Self-hosted · vLLM</div>
              </div>
            </div>
            <div className="arch-base">
              <div className="node">trace store</div>
              <div className="node">policy engine</div>
              <div className="node">audit log</div>
              <div className="node">alerts · webhooks</div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Integration() {
  return (
    <section className="sec has-bgv" id="integration">
      <BgVideo name="servers" tone="side" />
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Integration"
          title="One line. Every model."
          lede="Point your existing OpenAI-compatible client at Stable, or instrument your pipelines with the SDK. Most teams ship a first integration in under an hour."
        />
        <div className="code-grid">
          <Reveal>
            <div className="code">
              <div className="code-h"><span>gateway.ts</span><span>ts</span></div>
              <pre>
                <code>
                  <span className="k">import</span> OpenAI <span className="k">from</span> <span className="s">"openai"</span>;{"\n\n"}
                  <span className="k">const</span> client = <span className="k">new</span> OpenAI({"{"}{"\n"}
                  {"  "}baseURL: process.env.STABLE_GATEWAY_URL,{"\n"}
                  {"  "}apiKey: process.env.STABLE_API_KEY,{"\n"}
                  {"}"});{"\n\n"}
                  <span className="c">// Same SDK — now scored, governed, secured.</span>{"\n"}
                  <span className="k">const</span> res = <span className="k">await</span> client.chat.completions.create({"{"}{"\n"}
                  {"  "}model: <span className="s">"gpt-4o"</span>,{"\n"}
                  {"  "}messages: [{"{"} role: <span className="s">"user"</span>, content: <span className="s">"Summarize Q3."</span> {"}"}],{"\n"}
                  {"  "}metadata: {"{"} feature: <span className="s">"finance-copilot"</span> {"}"},{"\n"}
                  {"}"});
                </code>
              </pre>
              <div className="code-out"><span className="ok">✓</span> traced · scored 0.97 · policy ok · 212ms<i className="caret" /></div>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="code">
              <div className="code-h"><span>agents.py</span><span>py</span></div>
              <pre>
                <code>
                  <span className="k">from</span> stable <span className="k">import</span> Evaluator, TrustPolicy{"\n\n"}
                  evaluator = Evaluator({"\n"}
                  {"    "}judges=[<span className="s">"faithfulness"</span>, <span className="s">"groundedness"</span>, <span className="s">"pii"</span>],{"\n"}
                  ){"\n\n"}
                  <span className="c"># Only let verified agents delegate to each other.</span>{"\n"}
                  policy = TrustPolicy(min_trust=<span className="s">0.9</span>, scope=<span className="s">"billing"</span>){"\n\n"}
                  report = evaluator.run(model=<span className="s">"claude-sonnet"</span>, policy=policy){"\n"}
                  print(report.reliability_score)
                </code>
              </pre>
              <div className="code-out"><span className="ok">›</span> 98.4<i className="caret" /></div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Industries() {
  const fields = [
    { t: "Healthcare", b: "Clinical copilots that must stay grounded." },
    { t: "Defense & intelligence", b: "Mission systems where failure is not an option." },
    { t: "Government & sovereignty", b: "Sovereign AI with audit trails regulators accept." },
    { t: "Financial services", b: "Advice, KYC, and claims with policy enforced." },
    { t: "Autonomy & robotics", b: "Agents acting in the physical world, verified." },
    { t: "Life sciences", b: "Research assistants with traceable sources." },
    { t: "Energy & infrastructure", b: "Operational AI on critical national assets." },
    { t: "Enterprise AI platforms", b: "One trust layer for every internal team." },
  ];
  return (
    <section className="sec has-bgv" id="industries">
      <BgVideo name="world" tone="map" />
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Industries"
          title="Built for critical industries"
          lede="Where an AI failure is a safety, compliance, or mission risk — not just a bad answer."
        />
        <Reveal>
          <ul className="field-grid">
            {fields.map((f) => (
              <li key={f.t}>
                <h3>{f.t}</h3>
                <p>{f.b}</p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function BuiltByCorvv() {
  return (
    <section className="corvv" id="corvv" aria-label="Built by Corvv Technologies">
      <img className="corvv-bgmark" src={`${A}corvv-mark.svg`} alt="" aria-hidden="true" />
      <div className="wrap">
        <div className="corvv-in">
          <Reveal>
            <img className="corvv-logo" src={`${A}corvv-logo.svg`} alt="Corvv Technologies" width={846} height={192} />
            <p className="corvv-kicker">Stable is a product of Corvv Technologies</p>
          </Reveal>
          <Reveal delay={0.08}>
            <h2>Deep-tech infrastructure for the industries that can't afford to fail.</h2>
            <p className="body">
              Corvv Technologies is a UAE-based deep-tech company. Stable is its flagship product — infrastructure
              that sits between AI applications and the models they depend on — within a longer trajectory across
              critical industries.
            </p>
            <div className="corvv-actions">
              <a className="pill" href={CORVV_URL} target="_blank" rel="noopener">
                <span>Visit corvvtech.com</span>
                <ArrowUpRight />
              </a>
              <a className="text-link" href="#contact" onClick={() => pickReason("Design partner")}>Become a design partner</a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const items = [
    { q: "What does Stable do, in one sentence?", a: "Stable is the trust layer for production AI — reliability, governance, security, and inter-agent trust in one platform that sits between your applications and your models." },
    { q: "How do we integrate it?", a: "Route requests through the OpenAI-compatible gateway, or instrument your code with the SDK. Most teams ship a first integration in under an hour." },
    { q: "What is inter-agent trust?", a: "When autonomous agents call or delegate to one another, Stable verifies each agent's identity, scores the trust between them, and enforces scoped permissions — so one compromised or misbehaving agent can't cascade through the system." },
    { q: "Which models and providers are supported?", a: "OpenAI, Anthropic, Google, Mistral, Llama variants, and self-hosted endpoints. New providers are added continuously." },
    { q: "Where is our data stored?", a: "Cloud, single-tenant, or fully in-VPC deployments. PII redaction and retention policies are configurable per workspace." },
    { q: "Who builds Stable?", a: "Stable is built by Corvv Technologies, a UAE-based deep-tech company. Stable is Corvv's flagship product." },
  ];
  return (
    <section className="sec bg-quiet" id="faq">
      <div className="wrap faq-layout">
        <Reveal>
          <p className="eyebrow">FAQ</p>
          <h2 className="h2">Questions, answered</h2>
          <p className="lede">
            Need deeper technical detail?{" "}
            <a className="inline-link" href="#contact" onClick={() => pickReason("Book a demo")}>Book a demo.</a>
          </p>
        </Reveal>
        <Reveal delay={0.06} className="faq">
          {items.map((it, i) => (
            <details key={it.q} open={i === 0}>
              <summary>
                {it.q}
                <i aria-hidden="true" />
              </summary>
              <p>{it.a}</p>
            </details>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const env = import.meta.env as Record<string, string | undefined>;
  const serviceId = env.VITE_EMAILJS_SERVICE_ID;
  const templateId = env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = env.VITE_EMAILJS_PUBLIC_KEY;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;

    // Fallback: no EmailJS keys configured → open the visitor's mail client.
    if (!serviceId || !templateId || !publicKey) {
      const fd = new FormData(form);
      const body = `Name: ${fd.get("from_name")}\nCompany: ${fd.get("company")}\nReason: ${fd.get("reason")}\n\n${fd.get("message")}`;
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Stable — ${fd.get("reason")}`)}&body=${encodeURIComponent(body)}`;
      return;
    }

    setStatus("loading");
    try {
      await emailjs.sendForm(serviceId, templateId, form, { publicKey });
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  const cards = [
    { t: "Early access", b: "Join the private beta and shape the roadmap." },
    { t: "Book a demo", b: "A 30-minute walkthrough on your own use case." },
    { t: "Design partner", b: "Co-build Stable around your production stack." },
    { t: "Investors", b: "Vision, roadmap, and traction — let's talk." },
  ];

  return (
    <section className="sec bg-contact" id="contact">
      <div className="wrap contact-grid">
        <Reveal>
          <p className="eyebrow">Contact</p>
          <h2 className="h2">Let's build reliable AI <span className="grad">together</span></h2>
          <p className="lede">
            Enterprise pilots are open. Whether you're shipping AI to customers, running agents in production, or
            exploring a partnership — we'd like to hear from you.
          </p>
          <div className="reason-cards">
            {cards.map((c) => (
              <button key={c.t} type="button" className="reason-card" onClick={() => pickReason(c.t)}>
                <b>{c.t}</b>
                <span>{c.b}</span>
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.08}>
          <form ref={formRef} className="form" onSubmit={onSubmit}>
            <div className="row">
              <label htmlFor="from_name">
                <span>Full name</span>
                <input id="from_name" name="from_name" type="text" placeholder="Jane Doe" autoComplete="name" required />
              </label>
              <label htmlFor="reply_to">
                <span>Work email</span>
                <input id="reply_to" name="reply_to" type="email" placeholder="you@company.com" autoComplete="email" required />
              </label>
            </div>
            <div className="row">
              <label htmlFor="company">
                <span>Company</span>
                <input id="company" name="company" type="text" placeholder="Company name" autoComplete="organization" required />
              </label>
              <label htmlFor="reason">
                <span>Reason</span>
                <select id="reason" name="reason" defaultValue="Early access">
                  <option>Early access</option>
                  <option>Book a demo</option>
                  <option>Design partner</option>
                  <option>Investors</option>
                  <option>General</option>
                </select>
              </label>
            </div>
            <label htmlFor="message">
              <span>Message</span>
              <textarea id="message" name="message" rows={5} placeholder="What are you building, and where does trust break today?" required />
            </label>

            {status === "success" && <div className="note" role="status">Message sent — we'll reply within 24–48 hours.</div>}
            {status === "error" && (
              <div className="note err" role="alert">
                The message didn't send. Check your connection and try again.
              </div>
            )}

            <div className="form-foot">
              <p>We typically respond within 24–48 hours.</p>
              <button className="btn-red" type="submit" disabled={status === "loading"}>
                <span>{status === "loading" ? "Sending…" : status === "success" ? "Sent" : "Send message"}</span>
                <Arrow />
              </button>
            </div>
          </form>
        </Reveal>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="final">
      <div className="final-plate" aria-hidden="true">
        <AutoVideo className="final-video" src={HERO_VIDEO} poster={`${A}hero-poster.jpg`} />
      </div>
      <div className="wrap">
        <Reveal>
          <p className="badge"><i />Now in private beta · enterprise pilots open</p>
          <h2 className="final-h">
            Every reliable AI system starts with trust. <span className="grad">Build yours with Stable.</span>
          </h2>
          <div className="actions-row">
            <a className="btn-red" href="#contact" onClick={() => pickReason("Early access")}>
              <span>Get early access</span>
              <Arrow />
            </a>
            <a className="btn-glass" href="#contact" onClick={() => pickReason("Book a demo")}>
              <span>Book a demo</span>
              <ArrowUpRight />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <Wordmark />
            <span className="brand-sub">A product of Corvv Technologies</span>
            <p>The trust layer for production AI — reliability, governance, security, and inter-agent trust in one platform.</p>
          </div>
          <div className="foot-cols">
            <div>
              <h5>Platform</h5>
              <ul>
                {PILLARS.map((p) => (
                  <li key={p.title}><a href="#platform">{p.title}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h5>Explore</h5>
              <ul>
                <li><a href="#how">How it works</a></li>
                <li><a href="#architecture">Architecture</a></li>
                <li><a href="#integration">Integration</a></li>
                <li><a href="#faq">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h5>Company</h5>
              <ul>
                <li><a href={CORVV_URL} target="_blank" rel="noopener">Corvv Technologies ↗</a></li>
                <li><a href="#contact">Contact</a></li>
                <li><a href="#contact" onClick={() => pickReason("Early access")}>Early access</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="foot-bottom">
          <a className="foot-corvv" href={CORVV_URL} target="_blank" rel="noopener" aria-label="Corvv Technologies">
            <img src={`${A}corvv-logo.svg`} alt="Corvv Technologies" width={846} height={192} />
          </a>
          <span>{year} Corvv Technologies. Stable is a product of Corvv Technologies. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
