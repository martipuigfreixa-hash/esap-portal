import Link from "next/link";
import { Logo } from "./Logo";
import { isOwner } from "@/lib/owner";
import { getProfile } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { switchDemoView } from "@/app/demo/actions";
import type { Item } from "@/lib/types";
import { BUCKETS, bucket, evidenceSig, isLate } from "@/lib/util";

export async function TopBar({ role, name }: { role: "manager" | "investee"; name?: string }) {
  const owner = role === "manager" && (await isOwner());
  const demo = await isDemo();
  return (
    <>
    {demo && (
      <div className="demobar"><div className="wrap">
        <span><b>Demo sandbox.</b> Your own copy with fictitious data, deleted after 24 hours.</span>
        <form action={switchDemoView}><button>{role === "manager" ? "Switch to investee view" : "Switch to fund view"}</button></form>
        <Link href="/#demo">Book a real demo</Link>
      </div></div>
    )}
    <div className="top">
      <div className="wrap">
        <Link className="brand" href="/app" aria-label="Home"><Logo light size={34} /></Link>
        <nav>
          {role === "manager" ? (
            <>
              <Link href="/manager">Review</Link>
              <Link href="/manager/assessments">Assessments</Link>
              <Link href="/manager/items">All items</Link>
              <Link href="/manager/investees">Investees and access</Link>
              {owner && <Link href="/manager/demo-requests">Demo requests</Link>}
            </>
          ) : (
            <span className="muted">{name}</span>
          )}
        </nav>
        <form action="/auth/signout" method="post"><button>{demo ? "Leave demo" : "Sign out"}</button></form>
      </div>
    </div>
    </>
  );
}

/** True when the signed-in person belongs to a public demo sandbox. */
export async function isDemo() {
  const { profile } = await getProfile();
  if (!profile) return false;
  const { data } = await (await createClient()).from("funds").select("is_demo").eq("id", profile.fund_id).maybeSingle();
  return !!data?.is_demo;
}

export function StatusChip({ item }: { item: Pick<Item, "status" | "due_date"> }) {
  if (isLate(item)) return <span className="chip fail">Overdue · {item.status}</span>;
  const k = { Accepted: "acc", Submitted: "sub", "Changes requested": "chg", "Not accomplished": "fail", Open: "open" }[item.status];
  return <span className={`chip ${k}`}>{item.status}</span>;
}

export function AiChip({ item, evidenceIds }: { item: Item; evidenceIds: string[] }) {
  const current = item.ai_sig === evidenceSig(evidenceIds);
  if (!evidenceIds.length) return null;
  if (!current) return <span className="chip ai">Claude is reviewing…</span>;
  if (item.ai_error && (!item.ai_review)) return <span className="chip fail">Review failed</span>;
  if (!item.ai_review) return null;
  const ok = item.ai_review.recommendation === "Accept";
  return <span className={`chip ai ${ok ? "" : "no"}`}>Claude: {ok ? "accept" : "ask for changes"} · {item.ai_review.confidence}</span>;
}

export function ProgressBar({ name, sub, items, href }: { name: string; sub: string; items: Item[]; href?: string }) {
  const n = items.length || 1;
  const c = { acc: 0, sub: 0, chg: 0, fail: 0 };
  for (const i of items) {
    if (isLate(i) || i.status === "Not accomplished") c.fail++;
    else if (i.status === "Accepted") c.acc++;
    else if (i.status === "Submitted") c.sub++;
    else if (i.status === "Changes requested") c.chg++;
  }
  const inner = (
    <>
      <span className="nm">{name}<small>{sub}</small></span>
      <span className="track">
        {(["acc", "sub", "chg", "fail"] as const).map((k) => c[k] ? <i key={k} style={{ width: `${(c[k] / n) * 100}%`, background: `var(--s-${k})` }} /> : null)}
      </span>
      <span className="pct">{items.length ? `${c.acc} of ${items.length}` : "no items"}</span>
    </>
  );
  return href ? <Link className="bar" href={href}>{inner}</Link> : <div className="bar">{inner}</div>;
}

export function Legend() {
  return (
    <div className="legend">
      <span style={{ ["--c" as string]: "var(--s-acc)" }}>Accepted</span>
      <span style={{ ["--c" as string]: "var(--s-sub)" }}>Under review</span>
      <span style={{ ["--c" as string]: "var(--s-chg)" }}>Changes requested</span>
      <span style={{ ["--c" as string]: "var(--s-open)" }}>Open</span>
      <span style={{ ["--c" as string]: "var(--s-fail)" }}>Overdue or not accomplished</span>
    </div>
  );
}

export function DeadlineChip({ item }: { item: Pick<Item, "status" | "due_date"> }) {
  const b = bucket(item);
  if (!b) return <span className="chip acc">Completed</span>;
  return <span className={`chip d-${b}`}>{BUCKETS.find((x) => x.key === b)?.short}</span>;
}
