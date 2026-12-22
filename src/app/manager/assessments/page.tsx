import Link from "next/link";
import { TopBar } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { FI_TYPES, type Assessment } from "@/lib/types";
import { fmtTime } from "@/lib/util";
import { createAssessment, createSampleAssessment } from "./actions";

const LABEL: Record<Assessment["status"], string> = {
  Draft: "Collecting documents", Analysing: "Claude is analysing", Ready: "Ready for review", Failed: "Analysis failed", Converted: "ESAP created",
};

export default async function Assessments() {
  await requireRole("manager");
  const supabase = await createClient();
  const { data, error } = await supabase.from("assessments").select("*").order("created_at", { ascending: false });
  const list = (data ?? []) as Assessment[];
  return (
    <>
      <TopBar role="manager" />
      <header className="hero"><div className="wrap">
        <p className="eyebrow">E&amp;S due diligence</p>
        <h1>From data room to ESAP in minutes</h1>
        <p className="lede">Upload a prospective investee&apos;s data room. Claude reads every document against the IFC Performance Standards, the exclusion lists, the Client Protection Standards and 2X, finds the E&amp;S gaps and drafts the action plan. You review it and turn it into a live ESAP with one click.</p>
      </div></header>

      <section className="band"><div className="wrap split">
        <div>
          <h2>Start a new assessment</h2>
          <form action={createAssessment} className="card" style={{ marginTop: 12 }}>
            <div><label htmlFor="a-co">Company</label><input id="a-co" name="company" required placeholder="Name of the financial institution" /></div>
            <div className="grid2">
              <div><label htmlFor="a-c">Country</label><input id="a-c" name="country" /></div>
              <div><label htmlFor="a-t">Type</label><select id="a-t" name="fi_type">{FI_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
            </div>
            <div className="btns"><button className="pri">Create and upload documents</button></div>
          </form>
        </div>
        <div className="card sample">
          <h3>Try it with a sample data room</h3>
          <p className="muted">Alto Verde Microfinanzas is a fictitious microfinance institution in Ecuador. Its data room has 8 documents: company profile, loan portfolio by sector, E&amp;S policy, credit manual, HR data, client protection report, board minutes and annual report.</p>
          <form action={createSampleAssessment}><button className="pri">Load the sample data room</button></form>
          <a className="small" href="/sample-data-room/01_Company_profile_2026.pdf" target="_blank" rel="noreferrer">Preview a sample document</a>
        </div>
      </div></section>

      <section className="band"><div className="wrap">
        <h2>Assessments</h2>
        {error && <p className="err">Could not load assessments: {error.message}. Did you run the assessments SQL in Supabase?</p>}
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          {list.map((a) => (
            <Link className="ib" key={a.id} href={`/manager/assessments/${a.id}`}>
              <span><span className="t">{a.company}</span><br /><span className="m">{[a.fi_type, a.country].filter(Boolean).join(" · ")} · started {fmtTime(a.created_at)}</span></span>
              <span className={`chip st-${a.status.toLowerCase()}`}>{LABEL[a.status]}</span>
              {a.result && <span className="s">{a.result.risk_category} · {a.result.gaps.length} gaps · {a.result.esap.length} draft actions</span>}
            </Link>
          ))}
          {!error && !list.length && <p className="empty">No assessments yet. Load the sample data room to see how it works.</p>}
        </div>
      </div></section>
    </>
  );
}
