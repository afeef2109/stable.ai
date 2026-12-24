import { Link } from "@tanstack/react-router";
import type { CheckRow } from "./api";
import { Badge, issueText, when } from "./parts";

export function CheckRows({ rows }: { rows: CheckRow[] }) {
  return (
    <ul className="rows">
      {rows.map((r) => (
        <li key={r.id}>
          <Link to="/app/check" search={{ check: r.id }} className="row">
            <Badge verdict={r.verdict} />
            <span className="row-text">
              <span className="row-prompt">{r.prompt}</span>
              <span className="row-sub">{[r.verdict !== "passed" && issueText(r.issue), r.answer_model, r.source === "api" && `from ${r.app || "your app"}`].filter(Boolean).join(", ")}</span>
            </span>
            <time dateTime={r.created_at}>{when(r.created_at)}</time>
          </Link>
        </li>
      ))}
    </ul>
  );
}
