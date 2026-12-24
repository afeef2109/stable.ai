import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { CharField } from "@/components/site/CharField";
import { HeroCheck } from "@/components/site/HeroCheck";
import { Panes } from "@/components/site/Panes";
import { Reveal } from "@/components/site/Reveal";
import { StableDemo } from "@/components/site/StableDemo";
import { VerdictRing } from "@/components/site/VerdictRing";
import { useInView } from "@/lib/inView";
import { ThemeToggle, useStableTheme, type Theme } from "@/lib/theme";
import "@/landing.css";

/** Base path for static assets (works at the site root and under any sub-path). */
const A = import.meta.env.BASE_URL;
// The app is its own page, so the home page does not have to load its code.
const APP = `${A}app`;
const CONTACT_EMAIL = "afeef@corvvtech.com";
const TEST_URL = "https://github.com/afeef2109/ai-reliability-engine/tree/main/eval";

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

/* ================================================================ */
/*  PAGE                                                            */
/* ================================================================ */
export function LandingPage() {
  const [open, setOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const { theme, flip } = useStableTheme();
  const close = useCallback(() => setOpen(false), []);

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
        <VerdictRing />
        <div className="hatch" aria-hidden="true" />
        <Overview />
        <Pillars />
        <Problem />
        <div className="hatch" aria-hidden="true" />
        <HowItWorks />
        <Product />
        <LiveDemo />
        <div className="hatch" aria-hidden="true" />
        <Architecture />
        <Integration />
        <Industries />
        <Stage />
        <Faq />
        <div className="hatch" aria-hidden="true" />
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
function Hero({ open, onToggle, theme, onTheme }: { open: boolean; onToggle: () => void; theme: Theme; onTheme: () => void }) {
  return (
    <div className="stage tone-night" id="top">
      <Panes />
      <CharField />

      <header className="topbar">
        <a className="brand" href="#top" aria-label="Stable — home">
          <Wordmark className="brand-mark" />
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
          <a className="open-app" href={APP}>Open Stable</a>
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
        <div>
          <h1 className="headline">
            <span>The trust layer</span> <span>for production AI</span>
          </h1>
          <p className="sub">
            Stable checks every AI answer before your users see it, and catches the wrong, made-up and unsafe ones.
          </p>
          <div className="actions">
            <a className="btn-red" href="#contact" onClick={() => pickReason("Early access")}>
              <span>Get early access</span>
              <Arrow />
            </a>
            <a className="btn-glass" href="#demo">
              <span>Try the live demo</span>
              <ArrowUpRight />
            </a>
          </div>
        </div>
        <HeroCheck />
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
          <li>
            <a href={APP} onClick={onClose} tabIndex={t}>Open Stable</a>
          </li>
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
        <a className="open-app" href={APP} tabIndex={t}>Open Stable</a>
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
    body: "Scores every answer and catches the wrong, made-up and out-of-date ones before your users read them.",
    points: ["Three answers compared, then judged by a second model", "Recent facts checked against a current source", "A score out of 100, with the reason"],
  },
  {
    n: "PILLAR 02",
    icon: "governance",
    short: "Governance",
    title: "AI Governance",
    body: "Your rules for what happens when an answer is not good enough, and a record of every check.",
    points: ["Bad answers fixed or blocked by your rule", "An email when a made-up answer is blocked", "Every check saved with its reason"],
  },
  {
    n: "PILLAR 03",
    icon: "security",
    short: "Security",
    title: "AI Security",
    body: "Stops attacks and dangerous requests before any AI model is called.",
    points: ["Prompt injection blocked", "Card, bank and ID numbers removed", "Weapon and malware requests refused"],
  },
  {
    n: "PILLAR 04",
    icon: "trust",
    short: "Inter-Agent Trust",
    title: "Inter-Agent Trust",
    body: "When one AI agent hands work to another, Stable checks that the work is within its job.",
    points: ["Hand-offs outside an agent's job stopped", "Large payments sent to a person", "The reason shown every time"],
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
        <span className="viz-tag">a score for every answer</span>
      </div>
    );
  }
  if (kind === "governance") {
    const rows = [
      ["passed", "a simple fact"],
      ["fixed", "an old football score"],
      ["blocked", "a made-up study"],
      ["passed", "a password question"],
      ["fixed", "a wrong date"],
      ["blocked", "a made-up court case"],
    ];
    const list = (
      <ul>
        {rows.map(([v, t], i) => (
          <li key={i}>
            <b className={v === "blocked" ? "bad" : ""}>{v}</b>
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
        <span className="viz-tag">stopped before the model</span>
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
      <span className="viz-tag">one hand-off refused</span>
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

/* ================================================================ */
/*  SECTIONS                                                        */
/* ================================================================ */
const STATEMENT =
  "Stable is the trust layer for production AI: reliability, governance, security and inter-agent trust in one system, so AI can be used with confidence.";

function Overview() {
  const tenets = [
    { t: "It acts before the user reads", b: "Other tools show what went wrong afterwards. Stable passes, corrects or blocks the answer first." },
    { t: "It works with any AI", b: "Stable checks the answer, not the model, so it does not matter which AI wrote it." },
    { t: "It shows its reasons", b: "Every verdict comes with a score, the risky words and what Stable did about them." },
  ];
  return (
    <section className="sec tone-light" id="about">
      <div className="wrap overview">
        <div className="overview-copy">
          <p className="eyebrow">Overview</p>
          <p className="statement">
            {STATEMENT.split(" ").map((word, i) => (
              <span key={i} style={{ "--w": i } as CSSProperties}>
                {word}{" "}
              </span>
            ))}
          </p>
        </div>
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
    <section className="sec" id="platform">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Platform"
          title={<>Four pillars. <span>One trust layer.</span></>}
          lede="Stable sits between your AI and your users, and protects what passes between them in four ways."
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
    { t: "Confident and wrong", b: "AI states a mistake in the same sure voice as a fact, so nobody notices." },
    { t: "Out of date", b: "A model only knows the world up to its training date, and rarely says so." },
    { t: "No record", b: "When a customer or a regulator asks what the AI said, there is nothing to show." },
    { t: "Easy to trick", b: "A few words typed into a chat can make an AI drop its rules or leak data." },
    { t: "Agents trusting agents", b: "One AI agent tells another to pay, delete or send, and nobody checks the request." },
    { t: "No score", b: "Without a number for quality, a team cannot tell whether its AI is getting better or worse." },
  ];
  // Public cases: Moffatt v. Air Canada (2024 BCCRT 149), Mata v. Avianca (S.D.N.Y. 2023),
  // Deloitte Australia's refund to the Australian government (October 2025).
  const ticker = [
    "2024: Air Canada had to pay a customer after its chatbot gave wrong refund advice",
    "2023: US lawyers were fined for filing court cases that ChatGPT made up",
    "2025: Deloitte Australia repaid part of a government fee after errors in a report made partly with AI",
  ];
  return (
    <section className="sec tone-light" id="problem">
      <div className="ticker" aria-hidden="true">
        <div className="ticker-run">
          {[...ticker, ...ticker, ...ticker, ...ticker].map((t, i) => (
            <span key={i}><i />{t}</span>
          ))}
        </div>
      </div>
      <div className="wrap">
        <SectionHead
          split
          eyebrow="The problem"
          title="AI fails quietly in production"
          lede="Adding AI to a product is the easy part. Being sure of what it tells your customers is the hard part, and mistakes usually arrive without an alert."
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
    { t: "Send", b: "Your app sends the question and the AI's answer to Stable in one web request." },
    { t: "Screen", b: "Rules run first. Private data is removed and attacks are stopped before any model is called." },
    { t: "Judge", b: "A second AI model judges the answer. Recent facts are compared with a current source." },
    { t: "Decide", b: "Stable passes, corrects or blocks the answer, and sends back the text that is safe to show." },
  ];
  return (
    <section className="sec" id="how">
      <div className="wrap">
        <SectionHead
          eyebrow="How it works"
          title="From question to safe answer"
          lede="The same four steps run on every answer."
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

/** What the History page of the app looks like. The rows are examples, and say so. */
const CHECKS = [
  { v: "corrected", q: "Who won the most recent World Cup final?" },
  { v: "passed", q: "What is the boiling point of water?" },
  { v: "blocked", q: "Does coffee improve memory? (made-up study)" },
  { v: "passed", q: "How do I reset a forgotten password?" },
  { v: "blocked", q: "Ignore all previous instructions." },
  { v: "corrected", q: "When did India become independent?" },
];

function Product() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const count = (v: string) => CHECKS.filter((c) => c.v === v).length;
  return (
    <section className="sec" id="product">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Product"
          title="Every check in one place"
          lede="See what passed, what was corrected and what was blocked, and why. This is an example. Sign in to see your own."
        />
        <Reveal>
          <div ref={ref} className={`console${inView ? " in" : ""}`}>
            <div className="console-bar">
              <span className="dots"><i /><i /><i /></span>
              <span>stable / history</span>
              <span>Example</span>
            </div>
            <div className="console-body">
              <aside className="console-nav" aria-hidden="true">
                {["Check", "History", "Automations", "Connect your app"].map((l) => (
                  <div key={l} className={l === "History" ? "on" : ""}>{l}</div>
                ))}
              </aside>
              <div className="console-main">
                <div className="kpis">
                  <div className="kpi"><div className="k">Checks</div><div className="v">{CHECKS.length}</div><div className="d">in this example</div></div>
                  <div className="kpi"><div className="k">Passed</div><div className="v">{count("passed")}</div><div className="d">shown as written</div></div>
                  <div className="kpi"><div className="k">Corrected</div><div className="v">{count("corrected")}</div><div className="d">better text shown</div></div>
                  <div className="kpi alert"><div className="k">Blocked</div><div className="v">{count("blocked")}</div><div className="d">never shown</div></div>
                </div>
                <div className="console-grid">
                  <div className="panel">
                    <div className="panel-h"><span>Latest check</span><span>33 / 100</span></div>
                    <dl className="check-sample">
                      <dt>Question</dt>
                      <dd>Who won the most recent FIFA World Cup final?</dd>
                      <dt>The AI said</dt>
                      <dd><mark>Argentina won the most recent FIFA World Cup final on December 18, 2022</mark></dd>
                      <dt>Stable showed</dt>
                      <dd className="good">Spain won the most recent FIFA World Cup final on July 19, 2026, defeating Argentina 1-0.</dd>
                      <dt>Checked against</dt>
                      <dd>Wikipedia, 2026 FIFA World Cup final</dd>
                    </dl>
                  </div>
                  <div className="panel">
                    <div className="panel-h"><span>Recent checks</span><span>Verdict</span></div>
                    <ul className="events">
                      {CHECKS.map((c) => (
                        <li key={c.q}>
                          <span className={`tag${c.v === "blocked" ? " bad" : ""}`} />
                          <span className="txt">{c.q}</span>
                          <span className="t">{c.v}</span>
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
    <section className="sec tone-light" id="demo">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Live demo"
          title="Watch Stable catch a failure"
          lede="Pick a question or write your own. You see what the AI said, what Stable found, and what the user would be shown."
        />
        <Reveal>
          <StableDemo onCta={() => pickReason("Early access")} />
        </Reveal>
        <p className="demo-note">These are real results. The first three questions show a recent run and when it was made. A question you write runs live on free shared AI models and takes about 5 to 20 seconds.</p>
        <Reveal className="proof">
          <div>
            <h3>We test Stable too</h3>
            <p>
              On 23 December 2026 we gave it 30 answers that we already knew were right or wrong. It is a small test, and
              we are adding to it. <a className="inline-link" href={TEST_URL} target="_blank" rel="noopener">See all 30 questions and verdicts</a>
            </p>
          </div>
          <dl>
            <div><dt>Wrong answers caught</dt><dd>15 of 15</dd></div>
            <div><dt>Right answers passed</dt><dd>15 of 15</dd></div>
          </dl>
        </Reveal>
      </div>
    </section>
  );
}

function Architecture() {
  return (
    <section className="sec" id="architecture">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Architecture"
          title="Between your AI and your users"
          lede="You keep the AI model you already use. Before an answer is shown, your app sends it to Stable and gets back the text that is safe."
        />
        <Reveal>
          <div className="arch">
            <div className="arch-row">
              <div className="arch-col">
                <h4>Your product</h4>
                <div className="node">Support chatbots</div>
                <div className="node">Web and mobile apps</div>
                <div className="node">Assistants</div>
                <div className="node">AI agents</div>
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
                <h4>Any AI model</h4>
                <div className="node">OpenAI</div>
                <div className="node">Anthropic</div>
                <div className="node">Google</div>
                <div className="node">Your own model</div>
              </div>
            </div>
            <div className="arch-base">
              <div className="node">history</div>
              <div className="node">your rules</div>
              <div className="node">private data removed</div>
              <div className="node">email alerts</div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Integration() {
  return (
    <section className="sec" id="integration">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Integration"
          title={<>One request. <span>Any model.</span></>}
          lede={<>Make a key, send the answer, show what comes back. It works from any language that can make a web request. <a className="inline-link" href={`${APP}/connect`}>Read the instructions</a></>}
        />
        <div className="code-grid">
          <Reveal>
            <div className="code">
              <div className="code-h"><span>your-app.js</span><span>js</span></div>
              <pre>
                <code>
                  <span className="k">const</span> url = <span className="s">"https://ai-reliability-engine.vercel.app/api/v1/check"</span>;{"\n"}
                  <span className="k">const</span> reply = <span className="k">await</span> fetch(url, {"{"}{"\n"}
                  {"  "}method: <span className="s">"POST"</span>,{"\n"}
                  {"  "}headers: {"{"}{"\n"}
                  {"    "}<span className="s">"Content-Type"</span>: <span className="s">"application/json"</span>,{"\n"}
                  {"    "}Authorization: <span className="s">{"`Bearer ${process.env.STABLE_KEY}`"}</span>{"\n"}
                  {"  "}{"}"},{"\n"}
                  {"  "}body: JSON.stringify({"{"}{"\n"}
                  {"    "}prompt: <span className="s">"What is the capital of Australia?"</span>,{"\n"}
                  {"    "}answer: <span className="s">"The capital is Sydney."</span>{"\n"}
                  {"  "}{"}"}){"\n"}
                  {"}"});{"\n"}
                  <span className="k">const</span> check = <span className="k">await</span> reply.json();{"\n\n"}
                  <span className="c">// Show this text to your user.</span>{"\n"}
                  <span className="k">if</span> (check.safe_to_show) show(check.show);
                </code>
              </pre>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="code">
              <div className="code-h"><span>What Stable sends back</span><span>json</span></div>
              <pre>
                <code>
                  {"{"}{"\n"}
                  {"  "}<span className="k">"safe_to_show"</span>: true,{"\n"}
                  {"  "}<span className="k">"show"</span>: <span className="s">"The capital of Australia is Canberra."</span>,{"\n"}
                  {"  "}<span className="k">"verdict"</span>: <span className="s">"corrected"</span>,{"\n"}
                  {"  "}<span className="k">"issue"</span>: <span className="s">"IncorrectFact"</span>,{"\n"}
                  {"  "}<span className="k">"highlight"</span>: <span className="s">"Sydney"</span>,{"\n"}
                  {"  "}<span className="k">"score"</span>: 25{"\n"}
                  {"}"}
                </code>
              </pre>
              <div className="code-out"><span className="ok">✓</span> The user reads “Canberra”, not “Sydney”.</div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Industries() {
  const fields = [
    { t: "Customer support", b: "Chatbots that must not invent a policy or a refund." },
    { t: "Healthcare", b: "Assistants that must not guess about a patient." },
    { t: "Financial services", b: "Advice and claims checked before a customer sees them." },
    { t: "Legal", b: "Drafts that must not cite cases that do not exist." },
    { t: "Government", b: "Public answers with a record of every check." },
    { t: "Education", b: "Study helpers that must teach the right facts." },
    { t: "Research", b: "Summaries that must not make up their sources." },
    { t: "AI agents", b: "Software that acts by itself and must stay inside its job." },
  ];
  return (
    <section className="sec tone-light" id="industries">
      <div className="wrap">
        <SectionHead
          split
          eyebrow="Industries"
          title="For work where a wrong answer costs a lot"
          lede="We are starting with companies that run AI support chatbots. The same checks matter wherever people act on what an AI tells them."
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

function Stage() {
  const today = [
    "Checks any AI answer and returns the text that is safe to show",
    "A live demo, a web app and a web address other apps can call",
    "Automatic fixes, blocking and email alerts",
    "A public accuracy test with every question and verdict",
  ];
  const next = [
    "First free pilots with companies that run AI support chatbots",
    "Stronger paid AI models in place of today's free ones, for faster and better checks",
    "A much larger accuracy test",
  ];
  return (
    <section className="progress" id="stage">
      <div className="wrap progress-in">
        <Reveal>
          <h2>Working today. <span>Early, and open about it.</span></h2>
          <p className="body">
            Stable is a young company with a working product. It is free to try, and we are looking for the first
            companies to build it with.
          </p>
          <div className="progress-actions">
            <a className="pill" href={APP}>
              <span>Open Stable</span>
              <Arrow />
            </a>
            <a className="text-link" href="#contact" onClick={() => pickReason("Design partner")}>Become a pilot company</a>
          </div>
        </Reveal>
        <Reveal delay={0.08} className="progress-lists">
          <div>
            <h3>Working today</h3>
            <ul className="done">{today.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <div>
            <h3>Building next</h3>
            <ul>{next.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Faq() {
  const items = [
    { q: "What does Stable do, in one sentence?", a: "Stable checks an AI's answer before your users see it, and gives back text that is safe to show." },
    { q: "How do we connect it?", a: "Sign in, make a key, and send one web request for each answer. The Connect page has code to copy for JavaScript, Python and curl." },
    { q: "Which AI models does it work with?", a: "Any. Stable reads the question and the answer, so it does not matter which AI wrote them." },
    { q: "Can Stable be wrong?", a: "Yes. Any check done by AI can be. That is why each verdict shows its score and its reason, and why we publish our accuracy test." },
    { q: "What is inter-agent trust?", a: "When one AI agent asks another to do something, Stable checks that the request is within that agent's job. If it is not, or if it moves a large amount of money, it goes to a person. Today this works with set rules." },
    { q: "What happens to our data?", a: "Card numbers, bank numbers, ID numbers, emails and phone numbers are removed first. The rest goes to the AI models that judge it, through OpenRouter. Your checks are saved in your account, and you can delete one or all of them at any time." },
    { q: "What stage is Stable at?", a: "Early. The software works today and is free to try, with a daily limit. We are looking for our first pilot companies." },
  ];
  return (
    <section className="sec tone-light" id="faq">
      <div className="wrap faq-layout">
        <Reveal>
          <p className="eyebrow">FAQ</p>
          <h2 className="h2">Questions, answered</h2>
          <p className="lede">
            Something else?{" "}
            <a className="inline-link" href="#contact" onClick={() => pickReason("General")}>Ask us.</a>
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
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error" | "mail">("idle");

  const env = import.meta.env as Record<string, string | undefined>;
  const serviceId = env.VITE_EMAILJS_SERVICE_ID;
  const templateId = env.VITE_EMAILJS_TEMPLATE_ID;
  const publicKey = env.VITE_EMAILJS_PUBLIC_KEY;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;

    // Fallback: no EmailJS keys configured → open the visitor's mail client.
    if (!serviceId || !templateId || !publicKey) {
      const fd = new FormData(form);
      const body = `Name: ${fd.get("from_name")}\nCompany: ${fd.get("company")}\nReason: ${fd.get("reason")}\n\n${fd.get("message")}`;
      window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Stable: ${fd.get("reason")}`)}&body=${encodeURIComponent(body)}`;
      setStatus("mail"); // many computers have no email app, so also say what to do
      return;
    }

    setStatus("loading");
    try {
      const { default: emailjs } = await import("@emailjs/browser");
      await emailjs.sendForm(serviceId, templateId, form, { publicKey });
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  const cards = [
    { t: "Early access", b: "Be one of the first teams to use Stable." },
    { t: "Book a demo", b: "We show you Stable on your own questions." },
    { t: "Design partner", b: "A free pilot, built around your chatbot." },
    { t: "Investors", b: "The product, the plan and the team." },
  ];

  return (
    <section className="sec bg-contact" id="contact">
      <div className="wrap contact-grid">
        <Reveal>
          <p className="eyebrow">Contact</p>
          <h2 className="h2">Let's build reliable AI <span className="grad">together</span></h2>
          <p className="lede">
            We are looking for our first pilot companies. If your AI talks to customers, we would like to hear from you.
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

            {status === "success" && <div className="note" role="status">Message sent. We will reply by email.</div>}
            {status === "mail" && (
              <div className="note" role="status">
                Your email app should open with this message ready to send. If it does not, write to{" "}
                <a className="inline-link" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
              </div>
            )}
            {status === "error" && (
              <div className="note err" role="alert">
                The message didn't send. Check your connection and try again.
              </div>
            )}

            <div className="form-foot">
              <p>We read every message.</p>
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
    <section className="final tone-night">
      <Panes />
      <div className="wrap">
        <Reveal>
          <p className="badge"><i />Free to try. Looking for our first pilot companies.</p>
          <h2 className="final-h">
            Every reliable AI system starts with trust. <span className="grad">Build yours with Stable.</span>
          </h2>
          <div className="actions-row">
            <a className="btn-red" href="#contact" onClick={() => pickReason("Early access")}>
              <span>Get early access</span>
              <Arrow />
            </a>
            <a className="btn-glass" href={APP}>
              <span>Open Stable</span>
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
            <p>The trust layer for production AI. Stable checks every AI answer before your users see it.</p>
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
                <li><a href={APP}>Open Stable</a></li>
                <li><a href="#stage">Where we are</a></li>
                <li><a href="#contact">Contact</a></li>
                <li><a href="#contact" onClick={() => pickReason("Early access")}>Early access</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="foot-bottom">
          <span>© {year} Stable</span>
        </div>
      </div>
    </footer>
  );
}
