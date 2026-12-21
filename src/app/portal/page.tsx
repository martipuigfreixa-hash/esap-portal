import { ProgressBar, StatusChip, TopBar } from "@/components/ui";
import { UploadBox } from "@/components/UploadBox";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Evidence, Investee, Item, Message } from "@/lib/types";
import { fmtDate, fmtTime, isLate, waiting } from "@/lib/util";
import { sendInvesteeMessage } from "../evidence-actions";

export default async function Portal() {
  const profile = await requireRole("investee");
  const supabase = await createClient();
  const [{ data: inv }, { data: itemData }, { data: evData }, { data: msgData }] = await Promise.all([
    supabase.from("investees").select("*").eq("id", profile.investee_id!).single<Investee>(),
    supabase.from("esap_items").select("id, fund_id, investee_id, ref, action, standard, deliverable, due_date, priority, status").order("due_date"),
    supabase.from("evidence").select("id, item_id, file_name, created_at"),
    supabase.from("messages").select("*").order("created_at"),
  ]);
  const items = (itemData ?? []) as Item[];
  const evs = (evData ?? []) as Pick<Evidence, "id" | "item_id" | "file_name" | "created_at">[];
  const msgs = (msgData ?? []) as Message[];
  const groups: [string, Item[]][] = [
    ["Action needed", items.filter(waiting)],
    ["With the fund for review", items.filter((i) => i.status === "Submitted")],
    ["Closed", items.filter((i) => i.status === "Accepted" || i.status === "Not accomplished")],
  ];

  return (
    <>
      <TopBar role="investee" name={profile.email} />
      <header className="hero"><div className="wrap">
        <h1>{inv?.name} · ESAP portal</h1>
        <p className="lede">Upload the evidence for each action in your environmental and social action plan. The fund’s E&amp;S team reviews it and replies here.</p>
      </div></header>
      <section className="band"><div className="wrap">
        <ProgressBar name={inv?.name ?? ""} sub={`${items.length} actions in your plan`} items={items} />
      </div></section>
      <section className="band"><div className="wrap">
        {groups.map(([title, list]) => (
          <div key={title} style={{ marginBottom: 30 }}>
            <h2 style={{ marginBottom: 14 }}>{title} <span className="muted" style={{ fontWeight: 400 }}>{list.length}</span></h2>
            <div className="cards">
              {list.map((it) => {
                const its = msgs.filter((m) => m.item_id === it.id);
                const lastFund = [...its].reverse().find((m) => m.role === "fund");
                const files = evs.filter((e) => e.item_id === it.id);
                const open = waiting(it) || it.status === "Submitted";
                return (
                  <div key={it.id} className={`card ${it.status === "Changes requested" || isLate(it) ? "need" : ""}`}>
                    <div className="row"><span className="ref">{it.ref} · due {fmtDate(it.due_date)}</span><StatusChip item={it} /></div>
                    <h3>{it.action}</h3>
                    <p className="small"><span className="muted">What to provide: </span>{it.deliverable}</p>
                    {lastFund && it.status !== "Accepted" && (
                      <div className="box small"><span className="muted">From the fund · {fmtTime(lastFund.created_at)}</span><p>{lastFund.body}</p></div>
                    )}
                    {files.length > 0 && <p className="small muted">Files sent: {files.map((f) => f.file_name).join(", ")}</p>}
                    {open && <UploadBox itemId={it.id} fundId={it.fund_id} investeeId={it.investee_id} label={it.status === "Submitted" ? "Add another file" : "Upload evidence"} />}
                    <details>
                      <summary>Messages{its.length ? ` · ${its.length}` : ""}</summary>
                      {its.map((m) => (
                        <div key={m.id} className={`cm ${m.role === "investee" ? "inv" : ""}`}>
                          <div className="who">{m.role === "investee" ? "You" : "Fund"} · {fmtTime(m.created_at)}</div><p>{m.body}</p>
                        </div>
                      ))}
                      <form action={sendInvesteeMessage}>
                        <input type="hidden" name="id" value={it.id} />
                        <label htmlFor={`m-${it.id}`}>Message to the fund</label>
                        <textarea id={`m-${it.id}`} name="body" required />
                        <div className="btns"><button>Send</button></div>
                      </form>
                    </details>
                  </div>
                );
              })}
              {!list.length && <p className="empty">None.</p>}
            </div>
          </div>
        ))}
      </div></section>
    </>
  );
}

export const maxDuration = 300;
