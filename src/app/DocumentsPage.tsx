import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addDocument, deleteDocument, listDocuments, MAX_DOCUMENT_CHARS, MAX_DOCUMENTS, type Doc } from "./api";
import { ConfirmButton, message, Notice, useTitle, when } from "./parts";
import { AdminOnly, useWorkspace } from "./workspace";

const count = (n: number) => n.toLocaleString("en");

export default function DocumentsPage() {
  useTitle("Documents");
  const { place, admin } = useWorkspace();
  const queryClient = useQueryClient();
  const key = ["documents", place.id];
  const docs = useQuery({ queryKey: key, queryFn: listDocuments });
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [fileError, setFileError] = useState("");
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });
  const add = useMutation({
    mutationFn: () => addDocument(title.trim(), content.trim()),
    onSuccess: () => { setTitle(""); setContent(""); refresh(); },
  });
  const full = (docs.data?.length || 0) >= MAX_DOCUMENTS;
  const over = content.length - MAX_DOCUMENT_CHARS;
  const ready = !!title.trim() && !!content.trim() && over <= 0 && !add.isPending;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready) add.mutate();
  };
  const open = async (file?: File) => {
    if (!file) return;
    setFileError("");
    if (!/\.(txt|md)$/i.test(file.name) || file.size > 1_000_000) {
      setFileError("Choose a .txt or .md file under 1 MB. For a PDF or Word file, copy its text and paste it here.");
      return;
    }
    setContent(await file.text());
    if (!title.trim()) setTitle(file.name.replace(/\.\w+$/, "").slice(0, 120));
  };

  return (
    <div className="col documents">
      <header>
        <h1>Documents</h1>
        <p className="lead">Add your refund rules, prices and policies. Stable compares every answer with them and shows the line that proves it right or wrong.</p>
      </header>

      <section className="setup">
        <h2>Add a document</h2>
        {!admin ? <AdminOnly /> : full ? <Notice>You have {MAX_DOCUMENTS} documents, the most you can have. Delete one to add another.</Notice> : (
          <form className="doc-form" onSubmit={submit}>
            <label className="field">
              <span>Name</span>
              <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Refund policy" disabled={add.isPending} />
            </label>
            <label className="field">
              <span>Text</span>
              <textarea rows={10} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste the text here" disabled={add.isPending} aria-describedby="doc-size" />
            </label>
            <p id="doc-size" className={over > 0 ? "notice error" : "quiet"}>
              {over > 0 ? `${count(over)} characters too long. Split it into two documents.` : `${count(content.length)} of ${count(MAX_DOCUMENT_CHARS)} characters`}
            </p>
            <div className="doc-end">
              <button type="submit" className="btn-red" disabled={!ready}>{add.isPending ? "Adding…" : "Add document"}</button>
              <label className="btn-small doc-file">
                Open a text file
                <input type="file" accept=".txt,.md,text/plain,text/markdown" className="sr-only" onChange={(e) => { open(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
          </form>
        )}
        {fileError && <Notice tone="error">{fileError}</Notice>}
        {add.isError && <Notice tone="error">{message(add.error)}</Notice>}
      </section>

      <section className="setup">
        <h2>Your documents</h2>
        {docs.isError ? (
          <Notice tone="error">{message(docs.error)} <button type="button" className="btn-text" onClick={() => docs.refetch()}>Try again</button></Notice>
        ) : docs.isPending ? <p className="quiet">Loading…</p> : !docs.data.length ? (
          <p className="quiet">None yet. Until you add one, Stable cannot confirm what an answer says about your company.</p>
        ) : (
          <>
            <ul className="docs">{docs.data.map((d) => <Item key={d.id} doc={d} canDelete={admin} onDeleted={refresh} />)}</ul>
            <Link className="btn-text" to="/app/check">Check an answer</Link>
          </>
        )}
        <ul className="doc-notes">
          <li>Only your workspace can see these documents. The parts that fit a question are sent to the AI that checks the answer.</li>
          <li>Emails and phone, card and ID numbers are removed first, so Stable cannot confirm those.</li>
          <li>They are sent to free AI plans only if you allow that under <Link className="inline-link" to="/app/providers">AI services</Link>.</li>
          <li>While you have documents, Stable uses only them and does not look anything up on Wikipedia or the web.</li>
        </ul>
      </section>
    </div>
  );
}

function Item({ doc, canDelete, onDeleted }: { doc: Doc; canDelete: boolean; onDeleted: () => void }) {
  const remove = useMutation({ mutationFn: () => deleteDocument(doc.id), onSuccess: onDeleted });
  return (
    <li>
      <details>
        <summary>{doc.title}</summary>
        <p className="doc-text">{doc.content}</p>
      </details>
      <div className="doc-foot">
        <span className="quiet">{count(doc.content.length)} characters, added {when(doc.created_at)}</span>
        {canDelete && <ConfirmButton label="Delete" question="Delete this document?" confirm="Delete" onConfirm={() => remove.mutate()} busy={remove.isPending} />}
      </div>
      {remove.isError && <Notice tone="error">{message(remove.error)}</Notice>}
    </li>
  );
}
