import Link from "next/link";
import { notFound } from "next/navigation";
import { DataRoomUpload } from "@/components/DataRoomUpload";
import { Refresher } from "@/components/Refresher";
import { TopBar } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Assessment, AssessmentFile } from "@/lib/types";
import { fmtTime, kb } from "@/lib/util";
import { convertToEsap, deleteAssessment, removeDataRoomFile, runAnalysis } from "../actions";

const short = (std: string) => (/^PS\d/.test(std) ? std.split(" ")[0] : std);
const sev = (l: string) => `chip sev-${l.toLowerCase()}`;

export default async function AssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireRole("manager");
  const { id } = await params;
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
            <div className={`risk ${r.risk_category.startsWith("FI-1") ? "hi" : r.risk_category.startsWith("FI-2") ? "md" : "lo"}`}>
              <span>E&amp;S risk category</span><b>{r.risk_category}</b>
            </div>
            <div className="kpi"><b>{r.files.length}</b><span>documents read</span></div>
            <div className="kpi"><b>{r.gaps.length}</b><span>gaps found: {count("High")} high, {count("Medium")} medium, {count("Low")} low</span></div>
            <div className="kpi"><b>{r.esap.length}</b><span>ESAP actions drafted</span></div>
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
        <section className="band"><div className="wrap">
          <h2>Draft ESAP</h2>
          {a.status === "Converted" ? (
            <p className="sub">This ESAP is live. <Link href={`/manager/items?investee=${a.investee_id}`}>Open the investee&apos;s ESAP items</Link>.</p>
          ) : (
            <p className="sub">Untick any action you don&apos;t want. Creating the ESAP adds {a.company} as an investee with these items and deadlines, ready to invite them to the portal. You can edit each item afterwards.</p>
          )}
          <form action={convertToEsap}>
            <input type="hidden" name="id" value={a.id} />
            <table className="stack esap">
              <thead><tr><th></th><th>Action and evidence that closes it</th><th>Standard</th><th>Priority</th><th>Due in</th><th>Closes</th></tr></thead>
              <tbody>
                {r.esap.map((x, n) => (
                  <tr key={n}>
                    <td><input type="checkbox" name={`pick_${n}`} defaultChecked aria-label={`Include action ${n + 1}`} disabled={a.status === "Converted"} /></td>
                    <td><b>{x.action}</b><br /><span className="small muted">Evidence: {x.deliverable}</span></td>
                    <td className="small">{short(x.standard)}</td>
                    <td><span className={sev(x.priority)}>{x.priority}</span></td>
                    <td className="small">{x.due_in_months} months</td>
                    <td className="small">{x.gap_refs.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {a.status !== "Converted" && <div className="btns"><button className="pri">Create investee and ESAP</button></div>}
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
