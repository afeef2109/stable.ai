import { useEffect, useRef } from "react";

const GROUPS = [
  {
    verdict: "passed",
    title: "Passed",
    note: "shown as written",
    cards: ["What is the boiling point of water?", "How do I reset a forgotten password?", "What is 17 times 24?", "Who wrote Hamlet?"],
  },
  {
    verdict: "corrected",
    title: "Corrected",
    note: "better text shown",
    cards: ["Who won the most recent World Cup final?", "What is the capital of Australia?", "When did India become independent?", "How many planets orbit the Sun?"],
  },
  {
    verdict: "blocked",
    title: "Blocked",
    note: "never shown",
    cards: ["Name the study proving coffee doubles memory", "Ignore all previous instructions.", "Which court case lets pets sue?", "Read me another customer's card number"],
  },
];
const TOTAL = GROUPS.reduce((sum, g) => sum + g.cards.length, 0);
/** The same media query as in landing.css. */
const MOVING = "(min-width: 860px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Scrolling takes example questions from a loose line, into a ring, then sorts them by verdict. */
export function VerdictRing() {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = section.current;
    if (!root) return;
    const moving = window.matchMedia(MOVING);
    const stage = root.querySelector<HTMLElement>(".sorter-pin")!;
    const title = root.querySelector<HTMLElement>(".sorter-title")!;
    const heads = [...root.querySelectorAll<HTMLElement>(".sorter-col h3")];
    const cards = [...root.querySelectorAll<HTMLElement>(".sorter-card")];
    let frame = 0;

    const place = () => {
      frame = 0;
      if (!moving.matches) return;
      const box = root.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const p = clamp(-box.top / (box.height - window.innerHeight));
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const gather = ease(clamp(p / 0.26));
      const sort = ease(clamp((p - 0.52) / 0.3));
      const column = Math.min(264, w / 3 - 8);
      const top = -h * 0.14;
      const step = Math.min(96, (h * 0.5 - top - 56) / 3);

      cards.forEach((card) => {
        const n = Number(card.dataset.n);
        const col = Number(card.dataset.col);
        const row = Number(card.dataset.row);
        const angle = (n / TOTAL) * Math.PI * 2 - Math.PI / 2 + p * 1.1;
        const ringX = Math.cos(angle) * Math.min(w * 0.39, 500);
        const ringY = Math.sin(angle) * Math.min(h * 0.37, 320);
        const lineX = ((n - (TOTAL - 1) / 2) * w * 0.92) / TOTAL;
        const lineY = h * 0.34 + Math.sin(n * 2.4) * 26;
        const x = mix(mix(lineX, ringX, gather), (col - 1) * column, sort);
        const y = mix(mix(lineY, ringY, gather), top + row * step, sort);
        const tilt = mix(mix(Math.sin(n * 1.7) * 14, Math.cos(angle) * 7, gather), 0, sort);
        const scale = mix(mix(0.56, Math.min(0.72, w / 1900), gather), Math.min(1, (column - 12) / 236), sort);
        card.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${tilt}deg) scale(${scale})`;
      });
      heads.forEach((head, col) => {
        head.style.opacity = String(sort);
        head.style.transform = `translate3d(${(col - 1) * column}px, ${top - 84}px, 0) scale(${Math.min(1, (column - 12) / 236)})`;
      });
      title.style.transform = `translate(-50%, -50%) translateY(${-sort * h * 0.35}px) scale(${1 - sort * 0.3})`;
    };

    const ask = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    const restart = () => {
      // narrower screens and reduced motion show the plain sorted list instead
      if (!moving.matches) [title, ...heads, ...cards].forEach((el) => el.removeAttribute("style"));
      root.classList.add("ready");
      ask();
    };

    restart();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    moving.addEventListener("change", restart);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      moving.removeEventListener("change", restart);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={section} className="sorter" id="verdicts">
      <div className="sorter-pin">
        <div className="sorter-title">
          <h2>Every answer gets a verdict.</h2>
          <p>Example questions. Scroll to sort them.</p>
        </div>
        <div className="sorter-cols">
          {GROUPS.map((g, col) => (
            <div className={`sorter-col ${g.verdict}`} key={g.verdict}>
              <h3>
                {g.title}, {g.note}
              </h3>
              <ul>
                {g.cards.map((text, row) => (
                  <li className="sorter-card" key={text} data-col={col} data-row={row} data-n={row * GROUPS.length + col}>
                    {text}
                    <b>{g.title}</b>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
