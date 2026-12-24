import type { CSSProperties } from "react";

/** The checks, drawn as panes of red glass that an answer has to pass through. */
export function Panes() {
  return (
    <div className="panes" aria-hidden="true">
      <div className="panes-set">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}
