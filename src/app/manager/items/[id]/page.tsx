import Link from "next/link";
import { notFound } from "next/navigation";
import { AiChip, StatusChip, TopBar } from "@/components/ui";
import { Refresher } from "@/components/Refresher";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { STANDARDS, STATUSES, type Evidence, type Investee, type Item, type Message } from "@/lib/types";
import { evidenceSig, fmtDate, fmtTime, isLate, kb } from "@/lib/util";
import { acceptItem, deleteEvidence, deleteItem, requestChanges, rerunReview, sendFundMessage, updateItem } from "../../actions";
import { UploadBox } from "@/components/UploadBox";

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole("manager");
  const { id } = await params;
  const supabase = await createClient();
  const { data: item } = await supabase.from("esap_items").select("*").eq("id", id).maybeSingle<Item>();
  if (!item) notFound();
  const [{ data: inv }, { data: evData }, { data: msgData }] = await Promise.all([
    supabase.from("investees").select("*").eq("id", item.investee_id).single<Investee>(),
    supabase.from("evidence").select("*").eq("item_id", id).order("created_at", { ascending: false }),
    supabase.from("messages").select("*").eq("item_id", id).order("created_at"),
  ]);
  const evs = (evData ?? []) as Evidence[];
  const msgs = (msgData ?? []) as Message[];
  const urls = evs.length
    ? (await supabase.storage.from("evidence").createSignedUrls(evs.map((e) => e.file_path), 3600)).data ?? []
    : [];
  const sig = evidenceSig(evs.map((e) => e.id));
  const reviewing = evs.length > 0 && item.ai_sig !== sig;
  const r = item.ai_review;
  const stale = r && item.ai_sig === sig ? false : !!r;
  const accept = r?.recommendation === "Accept";
  const canDecide = evs.length > 0 && item.status !== "Accepted";

  return (
    <>
      <TopBar role="manager" />
      <Refresher active={reviewing} />
      <section className="band"><div className="wrap">
        <p className="ref"><Link href="/manager">Review</Link> · {inv?.name} · {item.ref}</p>
        <div className="row" style={{ marginTop: 8 }}>
          <h1 style={{ fontSize: "clamp(26px,4vw,38px)" }}>{item.action}</h1>
          <StatusChip item={item} />
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>{item.standard} · {item.priority} priority · due {fmtDate(item.due_date)}{isLate(item) && <span className="late"> · overdue</span>}</p>
      </div></section>

      <section className="band"><div className="wrap split">
        <div>
          <div className="box"><span className="small muted">Evidence that closes this item</span><p>{item.deliverable || "Not specified"}</p></div>

          <h2 style={{ marginTop: 26 }}>Claude’s pre-screen</h2>
          <div style={{ marginTop: 10 }}>
            {reviewing ? (
              <p className="muted"><AiChip item={item} evidenceIds={evs.map((e) => e.id)} /> This page updates when the review is ready.</p>
            ) : item.ai_error && !stale ? (
              <p className="err">{item.ai_error}</p>
            ) : r ? (
              <div className={`rv ${accept ? "" : "bad"}`}>
                <p><b>{r.verdict} · suggests: {accept ? "accept and close" : "ask for changes"}</b> <span className="small muted">· {r.confidence} confidence · {fmtTime(r.reviewed_at)}</span></p>
                <p style={{ marginTop: 6 }}>{r.summary}</p>
                {r.met.length > 0 && <><p className="small muted" style={{ marginTop: 8 }}>What the evidence shows</p><ul>{r.met.map((x, n) => <li key={n}>{x}</li>)}</ul></>}
                {r.gaps.length > 0 && <><p className="small muted">Gaps</p><ul>{r.gaps.map((x, n) => <li key={n}>{x}</li>)}</ul></>}
              </div>
            ) : (
              <p className="muted">{evs.length ? "Not reviewed yet." : "No files submitted yet."}</p>
            )}
          </div>

          {canDecide && !reviewing && (
            <div className="box" style={{ marginTop: 18 }}>
              <h3>Your decision</h3>
              <form action={acceptItem}>
                <input type="hidden" name="id" value={item.id} />
                <label htmlFor="acc-body">Note to the investee when accepting</label>
                <textarea id="acc-body" name="body" defaultValue={accept ? r?.message_to_investee : "Thank you. We reviewed the evidence and closed this item."} />
                <div className="btns"><button className="pri">Accept and close</button></div>
              </form>
              <form action={requestChanges} style={{ marginTop: 14 }}>
                <input type="hidden" name="id" value={item.id} />
                <label htmlFor="chg-body">What the investee still needs to send</label>
                <textarea id="chg-body" name="body" required defaultValue={!accept ? r?.message_to_investee : ""} />
                <div className="btns"><button>Request changes</button></div>
              </form>
            </div>
          )}

          <h2 style={{ marginTop: 26 }}>Submitted files</h2>
          {evs.map((e, n) => (
            <div className="ev" key={e.id}>
              <span>{urls[n]?.signedUrl ? <a href={urls[n].signedUrl} target="_blank" rel="noopener">{e.file_name}</a> : <b>{e.file_name}</b>} <span className="small muted">{kb(e.size_bytes)} · {fmtTime(e.created_at)} · {e.role === "investee" ? "from investee" : "added by fund"}</span></span>
              <form action={deleteEvidence}><input type="hidden" name="id" value={e.id} /><button>Remove</button></form>
            </div>
          ))}
          {!evs.length && <p className="muted" style={{ marginTop: 8 }}>Nothing yet.</p>}
          <div style={{ marginTop: 10 }}><UploadBox itemId={item.id} fundId={profile.fund_id} investeeId={item.investee_id} label="Add a file yourself" /></div>
          {evs.length > 0 && !reviewing && (
            <form action={rerunReview} className="btns"><input type="hidden" name="id" value={item.id} /><button>Ask Claude to check again</button></form>
          )}
        </div>

        <div>
          <h2>Conversation</h2>
          <p className="small muted">The investee sees everything posted here.</p>
          {msgs.map((m) => (
            <div key={m.id} className={`cm ${m.role === "investee" ? "inv" : ""}`}>
              <div className="who">{m.role === "investee" ? "Investee" : "Fund"} · {fmtTime(m.created_at)}</div>
              <p>{m.body}</p>
            </div>
          ))}
          {!msgs.length && <p className="muted small" style={{ marginTop: 8 }}>No messages yet.</p>}
          <form action={sendFundMessage}>
            <input type="hidden" name="id" value={item.id} />
            <label htmlFor="msg">Message to the investee</label>
            <textarea id="msg" name="body" required />
            <div className="btns"><button>Send message</button></div>
          </form>

          <details style={{ marginTop: 28 }}>
            <summary>Edit item</summary>
            <form action={updateItem}>
              <input type="hidden" name="id" value={item.id} />
              <label htmlFor="e-action">Action</label><textarea id="e-action" name="action" defaultValue={item.action} />
              <label htmlFor="e-std">Standard</label>
              <select id="e-std" name="standard" defaultValue={item.standard}>{STANDARDS.map((s) => <option key={s}>{s}</option>)}</select>
              <label htmlFor="e-del">Evidence that closes it</label><textarea id="e-del" name="deliverable" defaultValue={item.deliverable} />
              <div className="grid2">
                <div><label htmlFor="e-due">Due date</label><input id="e-due" type="date" name="due_date" defaultValue={item.due_date ?? ""} /></div>
                <div><label htmlFor="e-st">Status</label><select id="e-st" name="status" defaultValue={item.status}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
              </div>
              <div className="btns"><button className="pri">Save changes</button></div>
            </form>
            <form action={deleteItem} style={{ marginTop: 20 }}><input type="hidden" name="id" value={item.id} /><button className="warn">Delete this item</button></form>
          </details>
        </div>
      </div></section>
    </>
  );
}

export const maxDuration = 300;
