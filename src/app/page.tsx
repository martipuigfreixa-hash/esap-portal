import Link from "next/link";
import { DemoForm } from "@/components/DemoForm";
import { Logo } from "@/components/Logo";
import { PromoVideo } from "@/components/PromoVideo";
import { BRAND } from "@/lib/brand";
import { createClient } from "@/lib/supabase/server";
import { isConfigured } from "@/lib/supabase/env";

const STEPS = [
  ["Set the plan", "Load each investee's ESAP items with the evidence that closes them, or import them from your due diligence."],
  ["Investees upload", "Each investee gets its own secure portal. They see only their actions, deadlines and your feedback."],
  ["AI pre-screens", "Every document is read against the item's acceptance criteria: what is shown, what is missing, and a draft reply."],
  ["You decide", "Accept and close, or send it back with one click. Overdue items get a drafted reminder."],
];
const FEATURES = [
  ["Investee portal", "One place per investee for documents, deadlines and messages. No more email chains and shared folders."],
  ["Evidence review by AI", "Reads PDFs, Word files, text and scanned images, and explains what the evidence shows and what is still missing."],
  ["Review inbox", "Every new submission arrives pre-screened, with a suggested decision and the gaps listed."],
  ["Follow-ups", "See who is overdue or was sent back, and send a reminder drafted for you."],
  ["Portfolio view", "Progress per investee at a glance: accepted, under review, sent back, overdue."],
  ["Audit trail", "Every file, decision and message is kept with a date, ready for your investment committee or LPs."],
];
const STANDARDS = ["IFC Performance Standards", "IFC and EDFI exclusion lists", "2X Criteria", "Client Protection Standards", "Your own ESMS"];

function Preview() {
  const bars: [string, number[]][] = [["Microfinance, Peru", [40, 20, 0, 10]], ["SME lender, Kenya", [50, 25, 0, 0]], ["Agri lender, Cambodia", [0, 0, 25, 25]]];
  return (
    <div className="preview" aria-hidden="true">
      <div className="pv-top"><Logo light size={22} /><span>Review · All items · Investees</span></div>
      <div className="pv-body">
        <p className="pv-h">ESAP review</p>
        <div className="pv-k"><div><b>2</b>to review</div><div><b className="r">3</b>overdue</div><div><b>58%</b>accepted</div></div>
        {bars.map(([n, w]) => (
          <div className="pv-bar" key={n}><span>{n}</span><span className="track">
            <i style={{ width: `${w[0]}%`, background: "var(--s-acc)" }} /><i style={{ width: `${w[1]}%`, background: "var(--s-sub)" }} />
            <i style={{ width: `${w[2]}%`, background: "var(--s-chg)" }} /><i style={{ width: `${w[3]}%`, background: "var(--s-fail)" }} />
          </span></div>
        ))}
        <div className="pv-ib"><span><b>ESAP-02 · Staff training</b><br />61% of credit officers trained, target 80%</span><span className="chip ai no">AI: ask for changes</span></div>
        <div className="pv-ib"><span><b>ESAP-05 · Grievance mechanism</b><br />Procedure approved, shared with all staff</span><span className="chip ai">AI: accept</span></div>
      </div>
    </div>
  );
}

export default async function Home() {
  let signedIn = false;
  if (isConfigured()) {
    const { data } = await (await createClient()).auth.getClaims();
    signedIn = !!data?.claims;
  }
  return (
    <div className="site">
      <header className="site-nav"><div className="wrap">
        <Link href="/" aria-label={BRAND}><Logo size={34} /></Link>
        <nav><a href="#how">How it works</a><a href="#features">Features</a><a href="#security">Security</a></nav>
        <div className="row" style={{ gap: 8 }}>
          {signedIn ? <Link className="btn" href="/app">Open {BRAND}</Link> : <Link className="btn" href="/login">Sign in</Link>}
          <a className="btn pri" href="#demo">Book a demo</a>
        </div>
      </div></header>

      <section className="site-hero"><div className="wrap hero-grid">
        <div>
          <p className="eyebrow">AI-driven E&amp;S action plan management</p>
          <h1>Close environmental and social action plans faster, with every investee.</h1>
          <p className="lede">{BRAND} gives impact debt funds one place to agree ESAP items, collect evidence from investees and review it with AI, so your E&amp;S team spends its time on judgement, not on chasing documents.</p>
          <div className="btns"><a className="btn pri" href="#demo">Book a demo</a><a className="btn" href="#video">Watch the video</a></div>
        </div>
        <Preview />
      </div></section>

      <section className="site-sec alt" id="video"><div className="wrap">
        <h2>See {BRAND} in 50 seconds</h2>
        <PromoVideo brand={BRAND} />
        <p className="muted" style={{ marginTop: 12 }}>Illustrative data. Turn your sound on.</p>
      </div></section>

      <section className="site-sec" id="how"><div className="wrap">
        <h2>How it works</h2>
        <ol className="steps">{STEPS.map(([t, d], i) => <li key={t}><span className="num">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </div></section>

      <section className="site-sec alt" id="features"><div className="wrap">
        <h2>Built for the way E&amp;S teams work</h2>
        <div className="feat">{FEATURES.map(([t, d]) => <div className="card" key={t}><h3>{t}</h3><p className="muted">{d}</p></div>)}</div>
        <p className="muted" style={{ marginTop: 26 }}>Works with the frameworks you already use:</p>
        <div className="std">{STANDARDS.map((s) => <span key={s}>{s}</span>)}</div>
      </div></section>

      <section className="site-sec" id="who"><div className="wrap split">
        <div><h2>Who it is for</h2><p className="lede" style={{ marginTop: 10 }}>Impact and emerging-market debt funds, microfinance investors, development finance institutions and the E&amp;S consultants who support them.</p></div>
        <ul className="ticks">
          <li>Tens of investees, each with its own action plan</li>
          <li>Evidence arriving by email in many formats and languages</li>
          <li>Small E&amp;S teams that need to report progress to LPs and investment committees</li>
        </ul>
      </div></section>

      <section className="site-sec alt" id="security"><div className="wrap">
        <h2>Your investees&apos; data stays protected</h2>
        <div className="feat">
          <div className="card"><h3>Hosted in the EU</h3><p className="muted">Data and files are stored in Frankfurt.</p></div>
          <div className="card"><h3>Strict separation</h3><p className="muted">Each investee can only ever see its own items, files and messages, enforced in the database.</p></div>
          <div className="card"><h3>Not used for training</h3><p className="muted">Documents are processed through a business AI service that does not train models on your data.</p></div>
        </div>
      </div></section>

      <section className="site-sec demo" id="demo"><div className="wrap split">
        <div>
          <h2>Book a demo</h2>
          <p className="lede" style={{ marginTop: 10 }}>A 30-minute walkthrough with sample investees: the portal, an AI review of real-looking evidence, and the follow-up flow.</p>
        </div>
        <DemoForm />
      </div></section>

      <footer className="site-foot"><div className="wrap row">
        <Logo light size={26} />
        <span>© {new Date().getFullYear()} {BRAND}</span>
      </div></footer>
    </div>
  );
}
