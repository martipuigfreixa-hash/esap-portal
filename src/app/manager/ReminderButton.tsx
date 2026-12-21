"use client";
import { useRef, useState } from "react";
import { draftReminderAction, logFollowup } from "./actions";

export function ReminderButton({ investeeId, name }: { investeeId: string; name: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "drafting" | "ready" | "error" | "logged">("idle");
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  async function open() {
    ref.current?.showModal();
    setState("drafting");
    setCopied(false);
    const r = await draftReminderAction(investeeId);
    if (r.error) { setErr(r.error); setState("error"); } else { setText(r.text ?? ""); setState("ready"); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch { /* user can select the text */ }
  }
  async function log() {
    await logFollowup(investeeId, text);
    setState("logged");
    ref.current?.close();
  }

  return (
    <>
      <button onClick={open}>Draft reminder with Claude</button>
      <dialog ref={ref} aria-label={`Reminder to ${name}`}>
        <h2>Reminder to {name}</h2>
        {state === "drafting" && <p className="muted" style={{ marginTop: 10 }}>Claude is drafting…</p>}
        {state === "error" && <p className="err" style={{ marginTop: 10 }}>{err}</p>}
        {(state === "ready" || state === "logged") && (
          <>
            <p className="small muted" style={{ marginTop: 6 }}>Edit it, copy it into your email, then log it as sent.</p>
            <textarea aria-label="Reminder text" style={{ minHeight: 300, marginTop: 10 }} value={text} onChange={(e) => setText(e.target.value)} />
          </>
        )}
        <div className="btns">
          {state === "ready" && <button className="pri" onClick={copy}>{copied ? "Copied" : "Copy"}</button>}
          {state === "ready" && <button onClick={log}>Log as sent</button>}
          <button onClick={() => ref.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
