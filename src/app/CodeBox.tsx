import { useState } from "react";
import { CopyButton } from "./parts";

/** Code samples with a button for each language. */
export function CodeBox({ samples }: { samples: Record<string, string> }) {
  const names = Object.keys(samples);
  const [open, setOpen] = useState(names[0]);
  return (
    <div className="code-box">
      <div className="code-head">
        <div role="group" aria-label="Show">{names.map((n) => <button key={n} type="button" aria-pressed={n === open} onClick={() => setOpen(n)}>{n}</button>)}</div>
        <CopyButton key={open} text={samples[open]} label="Copy" />
      </div>
      <pre tabIndex={0}><code>{samples[open]}</code></pre>
    </div>
  );
}
