import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SubmitButton } from "@/components/SubmitButton";
import { BRAND } from "@/lib/brand";
import { startDemo } from "./actions";

export const metadata = { title: `Try the live demo · ${BRAND}` };

const ERR: Record<string, string> = {
  busy: "Many people are trying the demo right now. Please try again in a few minutes.",
  failed: "The demo could not be started. Please try again.",
};

export default async function Demo({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e } = await searchParams;
  return (
    <div className="login">
      <div className="side">
        <Link href="/" aria-label={BRAND}><Logo light size={40} /></Link>
        <div>
          <h2>See {BRAND} with your own sample fund.</h2>
          <p style={{ marginTop: 14 }}>You get a private copy with three invented investees, two documents waiting for review and a full sample data room. Nothing you do affects anyone else.</p>
        </div>
        <ul>
          <li>Review evidence with an AI pre-screen</li>
          <li>Turn a data room into E&amp;S gaps and a draft ESAP</li>
          <li>Switch to the investee portal and upload a document</li>
        </ul>
      </div>
      <div className="form"><div>
        <h1 style={{ fontSize: 34 }}>Try the live demo</h1>
        <p className="muted" style={{ margin: "10px 0 20px" }}>No sign-up needed. Your sandbox is deleted after 24 hours. All companies and documents in the demo are fictitious.</p>
        <form action={startDemo}><SubmitButton pending="Preparing your sandbox…">Start the demo</SubmitButton></form>
        {e && ERR[e] && <p className="err" style={{ marginTop: 12 }}>{ERR[e]}</p>}
        <p className="small muted" style={{ marginTop: 24 }}>Already have an account? <Link href="/login">Sign in</Link></p>
      </div></div>
    </div>
  );
}
