import { Link } from "@tanstack/react-router";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listNotes, markRead, PAGE, type Note } from "./api";
import { EVENTS, issueText, message, Notice, useTitle, when } from "./parts";
import { useWorkspace } from "./workspace";

export default function NotificationsPage() {
  useTitle("Notifications");
  const { place } = useWorkspace();
  const queryClient = useQueryClient();
  const list = useInfiniteQuery({
    queryKey: ["notes", place.id],
    queryFn: ({ pageParam }) => listNotes(pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === PAGE ? pages.length * PAGE : undefined),
    refetchInterval: 30_000,
  });
  const read = useMutation({
    mutationFn: (id?: string) => markRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notes", place.id] });
      queryClient.invalidateQueries({ queryKey: ["unread", place.id] });
    },
  });
  const notes = [...new Map((list.data?.pages.flat() || []).map((n) => [n.id, n])).values()];

  return (
    <div className="col flow">
      <div className="page-head">
        <h1>Notifications</h1>
        {notes.some((n) => !n.read_at) && <button type="button" className="btn-small" disabled={read.isPending} onClick={() => read.mutate(undefined)}>Mark all as read</button>}
      </div>
      <p className="lead">Stable tells you here when an answer is wrong or something stops working. Choose what you hear about in <Link className="inline-link" to="/app/settings">Settings</Link>.</p>
      {read.isError && <Notice tone="error">{message(read.error)}</Notice>}
      {list.isError ? <Notice tone="error">{message(list.error)} <button type="button" className="btn-text" onClick={() => list.refetch()}>Try again</button></Notice>
        : list.isPending ? <p className="quiet">Loading…</p>
        : notes.length ? <ul className="notes">{notes.map((n) => <Item key={n.id} n={n} onRead={() => !n.read_at && read.mutate(n.id)} />)}</ul>
        : <p className="none">Nothing yet. <Link className="inline-link" to="/app/demo">Run the demo</Link> to see one arrive.</p>}
      {list.hasNextPage && <button type="button" className="btn-small more" disabled={list.isFetchingNextPage} onClick={() => list.fetchNextPage()}>{list.isFetchingNextPage ? "Loading…" : "Show older"}</button>}
    </div>
  );
}

function Item({ n, onRead }: { n: Note; onRead: () => void }) {
  const c = n.check;
  return (
    <li className={n.read_at ? "" : "new"}>
      <div className="note-head">
        <h2>{!n.event || n.event === "answer.incorrect" ? issueText(n.issue) : EVENTS[n.event] || n.event}{!n.read_at && <span className="unread">New</span>}</h2>
        <time dateTime={n.created_at}>{when(n.created_at)}</time>
      </div>
      {n.detail && <p>{n.detail}</p>}
      {c && (
        <dl className="note-body">
          <div><dt>Question</dt><dd>{c.prompt}</dd></div>
          <div><dt>The AI said</dt><dd>{c.outputs[0] || "Nothing"}</dd></div>
          <div><dt>{c.verdict === "corrected" ? "Shown instead" : "Shown"}</dt><dd>{c.show ?? "Nothing. It was blocked."}</dd></div>
          {(c.answer_model || c.app) && <div><dt>From</dt><dd>{[c.answer_model, c.app].filter(Boolean).join(", ")}</dd></div>}
        </dl>
      )}
      {n.check_id ? <Link className="btn-text" to="/app/check" search={{ check: n.check_id }} onClick={onRead}>See the evidence</Link>
        : n.event === "provider.failed" ? <Link className="btn-text" to="/app/providers" onClick={onRead}>See AI services</Link>
        : n.event === "webhook.failed" ? <Link className="btn-text" to="/app/webhooks" onClick={onRead}>See webhooks</Link>
        : n.event && <Link className="btn-text" to="/app/usage" onClick={onRead}>See usage and logs</Link>}
      {!n.read_at && <button type="button" className="btn-text" onClick={onRead}>Mark as read</button>}
    </li>
  );
}
