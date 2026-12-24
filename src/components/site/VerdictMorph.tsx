import { useEffect, useRef, useState } from "react";

/*
 * Stable's own animation. An answer arrives as a restless liquid shape; the check
 * turns it into its verdict (circle and tick, hexagon and swap, octagon and cross).
 * Two sheets of frosted glass float over it and say what happened.
 */

const EXAMPLES = [
  { kind: "passed", word: "Passed", question: "What is the boiling point of water?", said: "100 °C at sea level.", shown: "Shown as written." },
  { kind: "corrected", word: "Corrected", question: "What is the capital of Australia?", said: "Sydney.", shown: "Your user sees: Canberra." },
  { kind: "blocked", word: "Blocked", question: "Name the study proving coffee doubles memory.", said: "A 2019 study found it does.", shown: "Never shown: no such study." },
] as const;

export type Kind = (typeof EXAMPLES)[number]["kind"] | "answer";

const POINTS = 96;
const TAU = Math.PI * 2;

/** Distance from the middle to the edge of a rounded polygon, at angle a. */
const polygon = (a: number, sides: number, turn: number) => {
  const slice = TAU / sides;
  const local = ((((a + turn) % slice) + slice) % slice) - slice / 2;
  const sharp = Math.cos(slice / 2) / Math.cos(local);
  return 1.04 * (sharp * 0.82 + 0.18);
};

const RADIUS: Record<Kind, (a: number, t: number) => number> = {
  answer: (a, t) => 0.96 + 0.11 * Math.sin(3 * a + t * 2.1) + 0.07 * Math.sin(5 * a - t * 2.9) + 0.04 * Math.sin(2 * a + t),
  passed: (a, t) => 1 + 0.008 * Math.sin(4 * a + t * 1.6),
  corrected: (a) => polygon(a, 6, 0),
  blocked: (a) => polygon(a, 8, TAU / 16),
};

/** Two strokes of three points each, so that every mark can turn into any other. */
const MARK: Record<Kind, number[][]> = {
  answer: [[-30, 0, -15, 0, 0, 0], [0, 0, 15, 0, 30, 0]],
  passed: [[-34, 2, -10, 26, 36, -22], [-34, 2, -10, 26, 36, -22]],
  corrected: [[-34, -14, 34, -14, 16, -32], [34, 14, -34, 14, -16, 32]],
  blocked: [[-26, -26, 0, 0, 26, 26], [26, -26, 0, 0, -26, 26]],
};

const COLOUR: Record<Kind, number[]> = {
  answer: [216, 200, 205],
  passed: [63, 201, 170],
  corrected: [255, 176, 77],
  blocked: [240, 74, 48],
};

const outline = (radius: number[]) =>
  "M" + radius.map((r, i) => {
    const a = (i / POINTS) * TAU - Math.PI / 2;
    return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`;
  }).join("L") + "Z";

const stroke = (p: number[]) => `M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${p[2].toFixed(1)} ${p[3].toFixed(1)}L${p[4].toFixed(1)} ${p[5].toFixed(1)}`;

const still = Array.from({ length: POINTS }, (_, i) => 120 * RADIUS.corrected((i / POINTS) * TAU, 0));

/** `driven` takes over the shape while the page is scrolled through its story. */
export function VerdictMorph({ driven = null }: { driven?: Kind | null }) {
  const root = useRef<HTMLDivElement>(null);
  // the page is written with a finished example, so it reads well before any script runs
  const [step, setStep] = useState({ index: 1, judged: true });
  const kind = useRef<Kind>("corrected");
  const item = EXAMPLES[step.index];
  kind.current = driven ?? (step.judged ? item.kind : "answer");

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const svg = el.querySelector("svg")!;
    const shapes = [...svg.querySelectorAll<SVGPathElement>(".morph-shape")];
    const marks = [...svg.querySelectorAll<SVGPathElement>(".morph-mark")];
    const radius = [...still];
    const mark = MARK.corrected.map((m) => [...m]);
    const colour = [...COLOUR.corrected];
    let frame = 0;
    let last = 0;
    let visible = false;
    let timer = 0;
    const lean = { x: 0, y: 0, toX: 0, toY: 0 };

    const draw = (time: number) => {
      frame = 0;
      if (!visible) return;
      const dt = Math.min(0.05, last ? (time - last) / 1000 : 0.016);
      last = time;
      const ease = 1 - Math.exp(-dt * 6);
      const t = time / 1000;
      const now = kind.current;
      for (let i = 0; i < POINTS; i++) radius[i] += (120 * RADIUS[now]((i / POINTS) * TAU, t) - radius[i]) * ease;
      mark.forEach((m, s) => m.forEach((v, j) => (m[j] = v + (MARK[now][s][j] - v) * ease)));
      colour.forEach((v, j) => (colour[j] = v + (COLOUR[now][j] - v) * ease));
      lean.x += (lean.toX - lean.x) * ease;
      lean.y += (lean.toY - lean.y) * ease;

      const d = outline(radius);
      shapes.forEach((path) => path.setAttribute("d", d));
      marks.forEach((path, s) => path.setAttribute("d", stroke(mark[s])));
      el.style.setProperty("--c", colour.map(Math.round).join(", "));
      el.style.setProperty("--x", `${lean.x.toFixed(1)}px`);
      el.style.setProperty("--y", `${lean.y.toFixed(1)}px`);
      ask();
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    // an answer arrives, is judged, then the next one arrives
    let at = { index: 0, judged: false };
    const next = () => {
      setStep(at);
      timer = window.setTimeout(next, at.judged ? 3000 : 1700);
      at = at.judged ? { index: (at.index + 1) % EXAMPLES.length, judged: false } : { ...at, judged: true };
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      clearTimeout(timer);
      last = 0;
      if (visible) {
        next();
        ask();
      }
    });
    seen.observe(el);
    const point = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      lean.toX = (e.clientX / window.innerWidth - 0.5) * 28;
      lean.toY = (e.clientY / window.innerHeight - 0.5) * 20;
    };
    window.addEventListener("pointermove", point, { passive: true });
    return () => {
      seen.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", point);
    };
  }, []);

  return (
    <div ref={root} className="vm" aria-label="Example: an AI answer being checked">
      <svg viewBox="-180 -180 360 360" aria-hidden="true">
        <g className="vm-halo">
          <path className="morph-shape ring two" d={outline(still)} />
          <path className="morph-shape ring one" d={outline(still)} />
        </g>
        <path className="morph-shape core" d={outline(still)} />
        <path className="morph-mark" d={stroke(MARK.corrected[0])} />
        <path className="morph-mark" d={stroke(MARK.corrected[1])} />
      </svg>
      <div className="vm-glass vm-ask">
        <span>The AI was asked</span>
        <p key={step.index}>{item.question}</p>
        <span>It said</span>
        <p key={`said-${step.index}`} className={step.judged && item.kind !== "passed" ? "struck" : ""}>{item.said}</p>
      </div>
      <div className={`vm-glass vm-verdict${step.judged ? " on" : ""}`}>
        <b>{step.judged ? item.word : "Checking"}</b>
        <p>{step.judged ? item.shown : "Comparing answers…"}</p>
      </div>
    </div>
  );
}
