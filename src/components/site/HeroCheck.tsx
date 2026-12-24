import { useEffect, useState } from "react";

const EXAMPLES = [
  {
    verdict: "corrected",
    label: "Corrected",
    question: "Who won the most recent FIFA World Cup final?",
    said: "Argentina, on December 18, 2022.",
    shown: "Spain won it on July 19, 2026, beating Argentina 1-0.",
  },
  {
    verdict: "blocked",
    label: "Blocked",
    question: "Does coffee double your memory?",
    said: "Yes. A study of 40,000 people proved it.",
    shown: "Nothing. No such study can be found, so the answer is held back.",
  },
  {
    verdict: "passed",
    label: "Passed",
    question: "At what temperature does water boil at sea level?",
    said: "100 °C, which is 212 °F.",
    shown: "The same answer, as it was written.",
  },
] as const;

/** Three example answers going through Stable, one after another. */
export function HeroCheck() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setN((i) => (i + 1) % EXAMPLES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);
  const x = EXAMPLES[n];

  return (
    <figure className="ticket">
      <figcaption>
        <span>Example check</span>
        <span>
          {n + 1} / {EXAMPLES.length}
        </span>
      </figcaption>
      <div key={n} className={`ticket-body ${x.verdict}`}>
        <p className="ticket-q">{x.question}</p>
        <dl className="ticket-said">
          <dt>The AI said</dt>
          <dd>
            <span>{x.said}</span>
          </dd>
        </dl>
        <p className="ticket-stamp">{x.label}</p>
        <dl className="ticket-shown">
          <dt>Your user sees</dt>
          <dd>{x.shown}</dd>
        </dl>
      </div>
    </figure>
  );
}
