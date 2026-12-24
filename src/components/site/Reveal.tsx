import { useRef, type ReactNode } from "react";
import { useInView } from "@/lib/inView";

/** Fades its content in the first time it is scrolled to (see .reveal in landing.css). */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-80px" });
  return (
    <div ref={ref} className={`reveal${seen ? " in" : ""} ${className}`} style={delay ? { transitionDelay: `${delay}s` } : undefined}>
      {children}
    </div>
  );
}
