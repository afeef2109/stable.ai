import { useEffect, useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteAllChecks, listChecks, PAGE, todaysVerdicts, type Verdict } from "./api";
import { Badge, ConfirmButton, issueText, message, Notice, useTitle, VERDICT, when } from "./parts";
import { useUser } from "./session";

const route = getRouteApi("/app/history");
const ORDER: Verdict[] = ["blocked", "corrected", "unverified", "passed"];

export default function HistoryPage() {
  useTitle("History");
  const user = useUser();
  const queryClient = useQueryClient();
  const navigate = route.useNavigate();
  const { only, q = "" } = route.useSearch(); // kept in the address, so going back from a check keeps them
  const [text, setText] = useState(q);

  // Search once the person stops typing.
  useEffect(() => {
    if (text.trim() === q) return;
    const t = setTimeout(() => navigate({ search: (s) => ({ ...s, q: text.trim() || undefined }), replace: true }), 300);
    return () => clearTimeout(t);
  }, [text, q, navigate]);

  const list = useInfiniteQuery({
    queryKey: ["checks", user.id, only, q],
    queryFn: ({ pageParam }) => listChecks(pageParam, { only, q }),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PAGE ? pages.length * PAGE : undefined),
    placeholderData: keepPreviousData,
  });
  const wipe = useMutation({
    mutationFn: () => deleteAllChecks(user.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["check", user.id] });
      queryClient.invalidateQueries({ queryKey: ["checks", user.id] });
      queryClient.invalidateQueries({ queryKey: ["today", user.id] });
    },
  });
  // New checks can shift a row onto the next page, so drop repeats.
  const rows = [...new Map((list.data?.pages.flat() || []).map((r) => [r.id, r])).values()];
  const filtered = !!only || !!q;

  return (
    <div className="col history">
      <div className="history-head">
        <h1>History</h1>
        {(rows.length > 0 || filtered) && (
          <ConfirmButton label="Delete all" question="Delete your whole history? This cannot be undone." confirm="Delete all" onConfirm={() => wipe.mutate()} busy={wipe.isPending} />
        )}
      </div>
      <Today userId={user.id} />
      <div className="finder">
        <label className="search">
          <span className="sr-only">Search questions</span>
          <input type="search" value={text} maxLength={100} onChange={(e) => setText(e.target.value)} placeholder="Search questions" />
        </label>
        <div className="filters" role="group" aria-label="Show only">
          {[undefined, ...ORDER].map((v) => (
            <button key={v || "all"} type="button" aria-pressed={only === v} onClick={() => navigate({ search: (s) => ({ ...s, only: v }), replace: true })}>
              {v ? VERDICT[v] : "All"}
            </button>
          ))}
        </div>
      </div>
      {wipe.isError && <Notice tone="error">{message(wipe.error)}</Notice>}
      {list.isError ? (
        <Notice tone="error">{message(list.error)} <button type="button" className="btn-text" onClick={() => list.refetch()}>Try again</button></Notice>
      ) : list.isPending ? (
        <p className="quiet">Loading…</p>
      ) : rows.length ? (
        <ul className="rows">
          {rows.map((r) => (
            <li key={r.id}>
              <Link to="/app" search={{ check: r.id }} className="row">
                <Badge verdict={r.verdict} />
                <span className="row-text">
                  <span className="row-prompt">{r.prompt}</span>
                  <span className="row-sub">{[r.verdict !== "passed" && issueText(r.issue), r.source === "api" && `from ${r.app || "your app"}`].filter(Boolean).join(", ")}</span>
                </span>
                <time dateTime={r.created_at}>{when(r.created_at)}</time>
              </Link>
            </li>
          ))}
        </ul>
      ) : filtered ? (
        <p className="none">No checks match. <button type="button" className="btn-text" onClick={() => { setText(""); navigate({ search: {}, replace: true }); }}>Show all</button></p>
      ) : (
        <p className="none">Nothing here yet. <Link className="inline-link" to="/app">Check an answer</Link> or <Link className="inline-link" to="/app/connect">connect your app</Link>.</p>
      )}
      {list.hasNextPage && (
        <button type="button" className="btn-small more" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
          {list.isFetchingNextPage ? "Loading…" : "Show older checks"}
        </button>
      )}
    </div>
  );
}

function Today({ userId }: { userId: string }) {
  const { data } = useQuery({ queryKey: ["today", userId], queryFn: todaysVerdicts });
  if (!data?.length) return null;
  const parts = ORDER.map((v) => ({ v, n: data.filter((x) => x === v).length }))
    .filter((p) => p.n)
    .map((p) => `${p.n} ${VERDICT[p.v].toLowerCase()}`);
  return <p className="lead">{data.length} {data.length === 1 ? "check" : "checks"} today: {parts.join(", ")}.</p>;
}
