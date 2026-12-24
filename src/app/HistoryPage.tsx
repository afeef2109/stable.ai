import { useEffect, useState } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAllChecks, exportChecks, listChecks, MAX_EXPORT, PAGE, type Find, type Verdict } from "./api";
import { CheckRows } from "./CheckRows";
import { ConfirmButton, count, message, Notice, useTitle, VERDICT } from "./parts";
import { dayName } from "./period";
import { useWorkspace } from "./workspace";

const route = getRouteApi("/app/history");
const ORDER: Verdict[] = ["blocked", "corrected", "unverified", "passed"];

export default function HistoryPage() {
  useTitle("History");
  const { place, admin } = useWorkspace();
  const queryClient = useQueryClient();
  const navigate = route.useNavigate();
  const what = route.useSearch(); // kept in the address, so going back from a check keeps them
  const q = what.q || "";
  const [text, setText] = useState(q);
  const set = (change: Partial<Find>) => navigate({ search: (s) => ({ ...s, ...change }), replace: true });

  // Search once the person stops typing.
  useEffect(() => {
    if (text.trim() === q) return;
    const t = setTimeout(() => set({ q: text.trim() || undefined }), 300);
    return () => clearTimeout(t);
  }, [text, q]);

  const list = useInfiniteQuery({
    queryKey: ["checks", place.id, "history", what],
    queryFn: ({ pageParam }) => listChecks(pageParam, what),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PAGE ? pages.length * PAGE : undefined),
    placeholderData: keepPreviousData,
  });
  const wipe = useMutation({
    mutationFn: deleteAllChecks,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["check", place.id] });
      for (const k of ["checks", "stats", "notes", "unread"]) queryClient.invalidateQueries({ queryKey: [k, place.id] });
    },
  });
  const save = useMutation({
    mutationFn: () => exportChecks(what),
    onSuccess: ({ csv }) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" })); // the mark makes Excel read accents correctly
      a.download = `stable-checks-${dayName(new Date())}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    },
  });
  // New checks can shift a row onto the next page, so drop repeats.
  const rows = [...new Map((list.data?.pages.flat() || []).map((r) => [r.id, r])).values()];
  const filtered = !!(what.only || q || what.from || what.to || what.source);

  return (
    <div className="col flow">
      <div className="page-head">
        <h1>History</h1>
        <div className="actions">
          {rows.length > 0 && <button type="button" className="btn-small" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? "Exporting…" : filtered ? "Export these as CSV" : "Export as CSV"}</button>}
          {admin && rows.length > 0 && !filtered && (
            <ConfirmButton label="Delete all" question="Delete the whole team’s history? This cannot be undone." confirm="Delete all" onConfirm={() => wipe.mutate()} busy={wipe.isPending} />
          )}
        </div>
      </div>
      <div className="toolbar">
        <div className="filters" role="group" aria-label="Show only">
          {[undefined, ...ORDER].map((v) => <button key={v || "all"} type="button" aria-pressed={what.only === v} onClick={() => set({ only: v })}>{v ? VERDICT[v] : "All"}</button>)}
        </div>
        <label className="search">
          <span className="sr-only">Search questions</span>
          <input type="search" value={text} maxLength={100} onChange={(e) => setText(e.target.value)} placeholder="Search questions" />
        </label>
      </div>
      <div className="toolbar">
        <div className="dates">
          <label><span>From</span><input type="date" value={what.from || ""} max={what.to} onChange={(e) => set({ from: e.target.value || undefined })} /></label>
          <label><span>To</span><input type="date" value={what.to || ""} min={what.from} onChange={(e) => set({ to: e.target.value || undefined })} /></label>
        </div>
        <label className="pick"><span>Sent by</span>
          <select aria-label="Where it came from" value={what.source || ""} onChange={(e) => set({ source: (e.target.value || undefined) as Find["source"] })}><option value="">Everything</option><option value="api">Your apps</option><option value="dashboard">This website</option></select>
        </label>
        <label className="pick"><span>Sort</span>
          <select value={what.by || ""} onChange={(e) => set({ by: (e.target.value || undefined) as Find["by"] })}><option value="">Newest first</option><option value="oldest">Oldest first</option><option value="score">Lowest score first</option></select>
        </label>
      </div>
      {save.data && save.data.rows >= MAX_EXPORT && <Notice>The file has the first {count(MAX_EXPORT)} checks. Choose shorter dates to get the rest.</Notice>}
      {(wipe.isError || save.isError) && <Notice tone="error">{message(wipe.error || save.error)}</Notice>}
      {list.isError ? <Notice tone="error">{message(list.error)} <button type="button" className="btn-text" onClick={() => list.refetch()}>Try again</button></Notice>
        : list.isPending ? <p className="quiet">Loading…</p>
        : rows.length ? <section className={list.isPlaceholderData ? "panel stale" : "panel"}><CheckRows rows={rows} /></section>
        : filtered ? <p className="none">No checks match. <button type="button" className="btn-text" onClick={() => { setText(""); navigate({ search: {}, replace: true }); }}>Show all</button></p>
        : <p className="none">Nothing here yet. <Link className="inline-link" to="/app/check">Check an answer</Link> or <Link className="inline-link" to="/app/connect">connect your app</Link>.</p>}
      {list.hasNextPage && <button type="button" className="btn-small more" onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>{list.isFetchingNextPage ? "Loading…" : "Show more"}</button>}
    </div>
  );
}
