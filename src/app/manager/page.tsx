import Link from "next/link";
import { AiChip, isDemo, Legend, ProgressBar, TopBar } from "@/components/ui";
import { DemoGuide } from "@/components/DemoGuide";
import { Refresher } from "@/components/Refresher";
import { requireRole } from "@/lib/session";
import { BUCKETS, bucket, fmtTime, inDays, isLate, waiting } from "@/lib/util";
import { loadFund } from "./data";
import { ReminderButton } from "./ReminderButton";
import { loadDemoData } from "./actions";

export default async function Manager() {
  await requireRole("manager");
  const { investees, items, evByItem, lastFollowup, pending } = await loadFund();
  const inbox = items.filter((i) => i.status === "Submitted").sort((a, b) => (a.submitted_at ?? "").localeCompare(b.submitted_at ?? ""));
  const acc = items.filter((i) => i.status === "Accepted").length;
  const soon = inDays(30);
  const invName = Object.fromEntries(investees.map((v) => [v.id, v.name]));

  return (
    <>
      <TopBar role="manager" />
      <Refresher active={pending} />
      <header className="hero"><div className="wrap">
        <h1>ESAP review</h1>
        <p className="lede">Investees upload evidence for each action plan item. Claude pre-screens every submission and suggests whether to accept it or ask for changes. You confirm.</p>
      </div></header>

      {(await isDemo()) && <DemoGuide />}

      {!investees.length && (
        <section className="band"><div className="wrap">
          <h2>Start here</h2>
          <p className="sub">Add your first investee under <Link href="/manager/investees">Investees and access</Link>, or load three invented demo investees to try the platform.</p>
          <form action={loadDemoData}><button className="pri">Load demo data</button></form>
        </div></section>
      )}

      <section className="band"><div className="wrap">
        <div className="kpis">
          <div className={`kpi ${inbox.length ? "hot" : ""}`}><b>{inbox.length}</b><span>submissions to review</span></div>
          <div className="kpi"><b>{items.length}</b><span>ESAP actions in total</span></div>
          <div className="kpi"><b>{items.length ? Math.round((acc / items.length) * 100) + "%" : "–"}</b><span>of items accepted</span></div>
          <div className="kpi"><b>{investees.length}</b><span>investees</span></div>
        </div>
        <h2>Open actions by deadline</h2>
        <p className="dl-head"><span><b>{items.length}</b> actions</span><span><b>{acc}</b> completed</span><span><b>{items.length - acc}</b> ongoing or not started</span></p>
        <div className="dl">
          {BUCKETS.map((b) => (
            <Link key={b.key} className={b.key === "over" ? "over" : b.key === "1m" ? "m1" : b.key === "3m" ? "m3" : "later"} href={`/manager/items?due=${b.key}`}>
              <b>{items.filter((i) => bucket(i) === b.key).length}</b><span>{b.label}</span>
            </Link>
          ))}
        </div>
        <h2 style={{ marginTop: 28 }}>Progress per investee</h2>
        <div className="bars">
          {investees.map((v) => (
            <ProgressBar key={v.id} name={v.name} sub={`${v.country} · ${v.category}`} items={items.filter((i) => i.investee_id === v.id)} href={`/manager/items?investee=${v.id}`} />
          ))}
        </div>
        <Legend />
      </div></section>

      <section className="band"><div className="wrap">
        <h2 id="inbox">Review inbox</h2>
        <p className="sub">New submissions from investees, pre-screened by Claude. Open one to accept it or send it back.</p>
        <div style={{ display: "grid", gap: 10 }}>
          {inbox.length ? inbox.map((it) => (
            <Link className="ib" key={it.id} href={`/manager/items/${it.id}`}>
              <span><span className="t">{invName[it.investee_id]} · {it.ref}</span><br /><span className="m">{it.action}</span></span>
              <span><AiChip item={it} evidenceIds={evByItem[it.id] ?? []} /></span>
              {it.ai_review && it.ai_sig && <span className="s">{it.ai_review.summary}</span>}
            </Link>
          )) : <p className="empty">Nothing to review. New submissions appear here.</p>}
        </div>
      </div></section>

      <section className="band"><div className="wrap">
        <h2>Follow-ups</h2>
        <p className="sub">Who to chase: overdue items, items sent back for changes and deadlines in the next 30 days.</p>
        <div className="cards">
          {investees.map((v) => {
            const its = items.filter((i) => i.investee_id === v.id);
            const l = its.filter(isLate).length, chg = its.filter((i) => i.status === "Changes requested").length;
            const due = its.filter((i) => waiting(i) && !isLate(i) && i.due_date && i.due_date <= soon).length;
            return (
              <div className={`card ${l ? "need" : ""}`} key={v.id}>
                <div className="row"><h3>{v.name}</h3><span className="small muted">{lastFollowup[v.id] ? "Last reminder " + fmtTime(lastFollowup[v.id]) : "No reminder yet"}</span></div>
                <div className="fig">
                  <div><b className={l ? "late" : ""}>{l}</b><span>overdue</span></div>
                  <div><b>{chg}</b><span>sent back</span></div>
                  <div><b>{due}</b><span>due in 30 days</span></div>
                </div>
                {l + chg + due ? <div><ReminderButton investeeId={v.id} name={v.name} /></div> : <p className="small muted">Nothing to chase.</p>}
              </div>
            );
          })}
        </div>
      </div></section>
    </>
  );
}

export const maxDuration = 300;
