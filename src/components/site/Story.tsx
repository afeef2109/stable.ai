import { useEffect, useRef, useState, type ReactNode } from "react";
import { VerdictMorph, type Kind } from "@/components/site/VerdictMorph";

/*
 * One scene, driven by scrolling. The verdict shape from the first screen moves to the
 * middle, then AI answers arrive one at a time: the shape wobbles while it checks, turns
 * into the verdict, and the answer leaves through the top to make room for the next.
 */

// [asked, text before, the caught part, text after, label, verdict, what the user gets]
const ANSWERS = [
  ["Capital of Australia?", "The capital is ", "Sydney", ".", "wrong", "corrected", "Your user reads “Canberra”."],
  ["Refund rules?", "Return it within ", "90 days", ".", "made-up", "blocked", "Your user never sees it."],
  ["Boiling point of water?", "It boils at ", "100 °C", " at sea level.", "correct", "passed", "Shown as written."],
  ["Last World Cup winner?", "", "Argentina, 2022", ", is the latest.", "out of date", "corrected", "Your user reads the newer result."],
  ["Who is this customer?", "Their card is ", "4111 1111 …", "", "private", "blocked", "The card number stays private."],
] as const;

const WORD = { passed: "Passed", corrected: "Corrected", blocked: "Blocked" };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

export function Story({ header, children }: { header: ReactNode; children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const [verdict, setVerdict] = useState<Kind | null>(null);

  useEffect(() => {
    const root = track.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const panel = root.querySelector<HTMLElement>(".hero")!;
    const shape = panel.querySelector<HTMLElement>(".vm")!;
    const cards = [...panel.querySelectorAll<HTMLElement>(".story-card")];
    const copy = panel.querySelector<HTMLElement>(".hero-side")!;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const box = root.getBoundingClientRect();
      const p = clamp(-box.top / (box.height - window.innerHeight));
      const intro = smooth(clamp(p / 0.14));
      panel.style.setProperty("--intro", intro.toFixed(3));
      copy.style.visibility = intro > 0.6 ? "hidden" : "";

      // the shape glides from its place beside the headline to the middle
      const size = Math.min(panel.clientHeight * 0.46, panel.clientWidth * 0.66);
      const dx = panel.clientWidth / 2 - (shape.offsetLeft + shape.offsetWidth / 2);
      const dy = panel.clientHeight * 0.45 - (shape.offsetTop + shape.offsetHeight / 2);
      const scale = 1 + (size / shape.offsetWidth - 1) * intro;
      shape.style.transform = `translate(${dx * intro}px, ${dy * intro}px) scale(${scale})`;

      // answers take turns
      const last = cards.length - 1;
      const turn = clamp((p - 0.12) / 0.86) * cards.length;
      const at = Math.min(last, Math.floor(turn));
      const f = Math.min(1, turn - at);
      cards.forEach((card, i) => {
        let y = 1;
        let seen = 0;
        if (i === at && p > 0.12) {
          const arrive = smooth(clamp(f / 0.3));
          const leave = i === last ? 0 : smooth(clamp((f - 0.78) / 0.22));
          y = (1 - arrive) * 0.45 - leave * 0.6;
          seen = arrive * (1 - leave);
        }
        card.style.transform = `translate(-50%, ${(y * panel.clientHeight).toFixed(1)}px)`;
        card.style.opacity = seen.toFixed(3);
        card.classList.toggle("caught", i === at && f > 0.36);
      });
      // wobbling while it checks, then the verdict
      setVerdict(intro < 0.5 ? null : p > 0.12 && f > 0.36 ? ANSWERS[at][5] : "answer");
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    root.classList.add("moving");
    draw();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
      cancelAnimationFrame(frame);
      root.classList.remove("moving");
    };
  }, []);

  return (
    <div ref={track} className="story">
      <div className="stage">
        {header}
        <main className="hero">
          {children}
          <VerdictMorph driven={verdict} />
          <h2 className="story-title">Every answer is checked before anyone reads it.</h2>
          <ul className="story-cards">
            {ANSWERS.map(([asked, before, hit, after, label, kind, result]) => (
              <li key={asked} className={`story-card ${kind}`}>
                <span>{asked}</span>
                <p>
                  {before}
                  <mark data-label={label}>{hit}</mark>
                  {after}
                </p>
                <div>
                  <b>{WORD[kind]}</b> {result}
                </div>
              </li>
            ))}
          </ul>
        </main>
      </div>
    </div>
  );
}
