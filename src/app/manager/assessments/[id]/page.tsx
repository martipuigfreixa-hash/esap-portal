import Link from "next/link";
import { notFound } from "next/navigation";
import { DataRoomUpload } from "@/components/DataRoomUpload";
import { Refresher } from "@/components/Refresher";
import { TopBar } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, STANDARDS, type Assessment, type AssessmentFile, type ManagerAction } from "@/lib/types";
import { draftActions } from "@/lib/review";
import { fmtDate, fmtTime, kb } from "@/lib/util";
import { convertToEsap, deleteAssessment, removeDataRoomFile, runAnalysis, saveReview } from "../actions";

const short = (std: string) => (/^PS\d/.test(std) ? std.split(" ")[0] : std);
const sev = (l: string) => `chip sev-${l.toLowerCase()}`;

export default async function AssessmentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; empty?: string }> }) {
  const profile = await requireRole("manager");
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: a } = await supabase.from("assessments").select("*").eq("id", id).single<Assessment>();
  if (!a) notFound();
  const { data: fl } = await supabase.from("assessment_files").select("*").eq("assessment_id", id).order("file_name");
  const files = (fl ?? []) as AssessmentFile[];
  const { data: urls } = files.length ? await supabase.storage.from("evidence").createSignedUrls(files.map((f) => f.file_path), 3600) : { data: [] };
  const url = Object.fromEntries((urls ?? []).map((u) => [u.path, u.signedUrl]));
  const r = a.result;
  const analysing = a.status === "Analysing";
  const stuck = analysing && a.started_at && Date.now() - new Date(a.started_at).getTime() > 6 * 60 * 1000;
  const count = (l: string) => r?.gaps.filter((g) => g.severity === l).length ?? 0;
  const mgr = r?.manager;
  const category = mgr?.risk_category || r?.risk_category || "";
  const actions: ManagerAction[] = mgr?.esap ?? (r ? draftActions(a) : []);
  const locked = a.status === "Converted";

  return (
    <>
      <TopBar role="manager" />
      <Refresher active={analysing && !stuck} />
      <header className="hero"><div className="wrap">
        <p className="eyebrow"><Link href="/manager/assessments">Assessments</Link> · E&amp;S due diligence</p>
        <h1>{a.company}</h1>
        <p className="lede">{[a.fi_type, a.country].filter(Boolean).join(" · ")}</p>
      </div></header>

      {r && (
        <section className="band"><div className="wrap">
          <div className="summary">
            <div className={`risk ${category.startsWith("FI-1") ? "hi" : category.startsWith("FI-2") ? "md" : "lo"}`}>
              <span>E&amp;S risk category{mgr ? " · your decision" : " · AI suggestion"}</span><b>{category}</b>
              {mgr && mgr.risk_category !== r.risk_category && <span className="small">Claude suggested {r.risk_category}</span>}
            </div>
            <div className="kpi"><b>{r.files.length}</b><span>documents read</span></div>
            <div className="kpi"><b>{r.gaps.length}</b><span>gaps found: {count("High")} high, {count("Medium")} medium, {count("Low")} low</span></div>
            <div className="kpi"><b>{actions.filter((x) => x.include).length}</b><span>ESAP actions {mgr ? "in your version" : "drafted"}</span></div>
          </div>
          <div className="split" style={{ marginTop: 20 }}>
            <div>
              <h2>Summary for the investment committee</h2>
              <p className="lede" style={{ marginTop: 8 }}>{r.company_summary}</p>
              <p className="muted" style={{ marginTop: 10 }}>{r.risk_rationale}</p>
              <p className="small muted" style={{ marginTop: 10 }}>Analysed by Claude on {fmtTime(r.analysed_at)}. Review the findings before relying on them.</p>
            </div>
            <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
              {r.red_flags.length > 0 && (
                <div className="flag"><h3>Red flags</h3><ul>{r.red_flags.map((x, n) => <li key={n}>{x}</li>)}</ul></div>
              )}
              {r.strengths.length > 0 && (
                <div className="good"><h3>Strengths</h3><ul>{r.strengths.map((x, n) => <li key={n}>{x}</li>)}</ul></div>
              )}
            </div>
          </div>
        </div></section>
      )}

      {r && (
        <section className="band"><div className="wrap">
          <h2>E&amp;S gaps</h2>
          <p className="sub">Each gap is checked against the reference standards and linked to the document it comes from.</p>
          <div className="gaps">
            {r.gaps.map((g) => (
              <div className={`gap g-${g.severity.toLowerCase()}`} key={g.ref}>
                <div className="row"><span className="ref">{g.ref} · {short(g.area)}</span><span className={sev(g.severity)}>{g.severity}</span></div>
                <h3>{g.title}</h3>
                <p>{g.finding}</p>
                <p className="small muted">Source: {g.source}</p>
              </div>
            ))}
          </div>
        </div></section>
      )}

      {r && (
        <section className="band" id="esap"><div className="wrap">
          <h2>Your review and ESAP</h2>
          {locked ? (
            <p className="sub">This ESAP is live. <Link href={`/manager/items?investee=${a.investee_id}`}>Open the investee&apos;s ESAP items</Link>.</p>
          ) : (
            <p className="sub">Claude&apos;s analysis is a first draft. Confirm or change the risk category, rewrite any action, set exact deadlines, add your own actions and untick the ones you don&apos;t want. Save as often as you like; nothing goes to the investee until you create the ESAP.</p>
          )}
          {sp.saved && !locked && <p className="ok" role="status">Your changes are saved{mgr ? ` (${fmtTime(mgr.saved_at)})` : ""}.</p>}
          {sp.empty && <p className="err">Tick at least one action to create the ESAP.</p>}
          <form action={saveReview}>
            <input type="hidden" name="id" value={a.id} />
            <input type="hidden" name="rows" value={actions.length + 1} />
            <fieldset className="decision" disabled={locked}>
              <legend>Risk category</legend>
              <div className="grid2">
                <div>
                  <label htmlFor="cat">Your decision (Claude suggested {r.risk_category})</label>
                  <select id="cat" name="risk_category" defaultValue={category}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
                </div>
                <div>
                  <label htmlFor="note">Reason or note for the file (optional)</label>
                  <textarea id="note" name="note" defaultValue={mgr?.note ?? ""} placeholder="For example: agri exposure in the Amazon justifies FI-1" style={{ minHeight: 44 }} />
                </div>
              </div>
            </fieldset>

            <div className="acts">
              {actions.map((x, n) => (
                <fieldset className={`act ${x.include ? "" : "off"}`} key={n} disabled={locked}>
                  <div className="row">
                    <label className="inc"><input type="checkbox" name={`pick_${n}`} defaultChecked={x.include} /> Include in the ESAP · action {n + 1}</label>
                    <span className="small muted">
                      {x.source === "manager" ? "Added by you" : x.edited ? "Drafted by Claude, edited by you" : "Drafted by Claude"}
                      {x.gap_refs.length ? ` · closes ${x.gap_refs.join(", ")}` : ""}
                    </span>
                  </div>
                  <label htmlFor={`a${n}`}>Action</label>
                  <textarea id={`a${n}`} name={`action_${n}`} defaultValue={x.action} rows={2} style={{ minHeight: 60 }} />
                  <label htmlFor={`d${n}`}>Evidence that closes it</label>
                  <textarea id={`d${n}`} name={`deliverable_${n}`} defaultValue={x.deliverable} rows={2} style={{ minHeight: 60 }} />
                  <div className="act-grid">
                    <div><label htmlFor={`s${n}`}>Standard</label><select id={`s${n}`} name={`standard_${n}`} defaultValue={x.standard}>{STANDARDS.map((o) => <option key={o}>{o}</option>)}</select></div>
                    <div><label htmlFor={`p${n}`}>Priority</label><select id={`p${n}`} name={`priority_${n}`} defaultValue={x.priority}>{["High", "Medium", "Low"].map((o) => <option key={o}>{o}</option>)}</select></div>
                    <div><label htmlFor={`u${n}`}>Deadline</label><input id={`u${n}`} type="date" name={`due_${n}`} defaultValue={x.due_date} /></div>
                  </div>
                  {locked && <p className="small muted">Due {fmtDate(x.due_date)}</p>}
                </fieldset>
              ))}
              {!locked && (
                <details className="act add">
                  <summary>+ Add your own action</summary>
                  <input type="hidden" name={`pick_${actions.length}`} value="on" />
                  <label htmlFor="a-new">Action</label>
                  <textarea id="a-new" name={`action_${actions.length}`} rows={2} style={{ minHeight: 60 }} placeholder="Leave empty if you don't need a new action" />
                  <label htmlFor="d-new">Evidence that closes it</label>
                  <textarea id="d-new" name={`deliverable_${actions.length}`} rows={2} style={{ minHeight: 60 }} />
                  <div className="act-grid">
                    <div><label htmlFor="s-new">Standard</label><select id="s-new" name={`standard_${actions.length}`} defaultValue="PS1 Assessment and management of E&S risks">{STANDARDS.map((o) => <option key={o}>{o}</option>)}</select></div>
                    <div><label htmlFor="p-new">Priority</label><select id="p-new" name={`priority_${actions.length}`} defaultValue="Medium">{["High", "Medium", "Low"].map((o) => <option key={o}>{o}</option>)}</select></div>
                    <div><label htmlFor="u-new">Deadline</label><input id="u-new" type="date" name={`due_${actions.length}`} /></div>
                  </div>
                </details>
              )}
            </div>
            {!locked && (
              <div className="btns sticky-actions">
                <button>Save draft</button>
                <button className="pri" formAction={convertToEsap}>Create investee and ESAP</button>
              </div>
            )}
          </form>
        </div></section>
      )}

      <section className="band"><div className="wrap">
        <h2>Data room</h2>
        {analysing && !stuck && (
          <div className="working">
            <span className="spin" aria-hidden="true" />
            <div><b>Claude is reading {files.length} documents</b><br /><span className="muted">Checking them against the IFC Performance Standards, exclusion lists, Client Protection Standards and 2X. This usually takes 1 to 3 minutes; the page updates by itself.</span></div>
          </div>
        )}
        {stuck && <p className="err">The analysis is taking unusually long. Run it again.</p>}
        {a.status === "Failed" && <p className="err">The analysis failed: {a.error}</p>}
        <div style={{ display: "grid", gap: 8, margin: "12px 0" }}>
          {files.map((f) => (
            <div className="ev" key={f.id}>
              <span>
                {url[f.file_path] ? <a href={url[f.file_path]} target="_blank" rel="noreferrer">{f.file_name}</a> : f.file_name} <span className="small muted">{kb(f.size_bytes)}</span>
                {r?.documents.find((d) => d.file === f.file_name) && <><br /><span className="small muted">{r.documents.find((d) => d.file === f.file_name)?.summary}</span></>}
              </span>
              {!analysing && a.status !== "Converted" && (
                <form action={removeDataRoomFile}><input type="hidden" name="id" value={f.id} /><button className="small">Remove</button></form>
              )}
            </div>
          ))}
          {!files.length && <p className="empty">No documents yet.</p>}
        </div>
        {!analysing && a.status !== "Converted" && <DataRoomUpload assessmentId={a.id} fundId={profile.fund_id} />}
        {(!analysing || stuck) && a.status !== "Converted" && files.length > 0 && (
          <form action={runAnalysis} className="btns">
            <input type="hidden" name="id" value={a.id} />
            <button className="pri">{r ? "Analyse again" : `Analyse ${files.length} documents with Claude`}</button>
          </form>
        )}
        {r && r.missing_information.length > 0 && (
          <div className="box" style={{ marginTop: 18 }}>
            <h3>Information to request from the company</h3>
            <ul>{r.missing_information.map((x, n) => <li key={n}>{x}</li>)}</ul>
          </div>
        )}
      </div></section>

      <section className="band"><div className="wrap">
        <form action={deleteAssessment}><input type="hidden" name="id" value={a.id} /><button className="warn">Delete this assessment</button></form>
      </div></section>
    </>
  );
}

export const maxDuration = 300;
