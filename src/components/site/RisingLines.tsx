import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "@/lib/inView";

/**
 * A headline whose lines rise into place one after another each time it is scrolled to
 * (see .rising in landing.css). Where the lines break depends on the screen, so each word is
 * told which line it is on just before it moves. "quiet" words are the softer second half.
 */
export function RisingLines({ text, quiet, className = "" }: { text: string; quiet: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const seen = useInView(ref, { margin: "0px 0px -15% 0px" });
  const [up, setUp] = useState(false);

  // The lines are counted first and moved after: a browser fixes each delay when the move starts.
  useLayoutEffect(() => {
    setUp(seen);
    if (!seen || !ref.current) return;
    let line = -1;
    let top = -Infinity;
    for (const word of ref.current.querySelectorAll<HTMLElement>(".rising-w")) {
      if (word.offsetTop > top + 4) {
        top = word.offsetTop;
        line++;
      }
      word.style.setProperty("--line", String(line));
    }
  }, [seen]);

  const words = (part: string, soft = false) =>
    part.split(" ").map((w, i) => (
      <span key={`${soft}${i}`}>
        <span className={`rising-w${soft ? " quiet" : ""}`} style={{ "--line": 0 } as CSSProperties}><span>{w}</span></span>{" "}
      </span>
    ));

  return (
    <h2 ref={ref} className={`rising${up ? " in" : ""} ${className}`}>
      {words(text)}
      {words(quiet, true)}
    </h2>
  );
}
