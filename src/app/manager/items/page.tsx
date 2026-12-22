import Link from "next/link";
import { DeadlineChip, StatusChip, TopBar } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { STATUSES } from "@/lib/types";
import { BUCKETS, bucket, fmtDate, isLate } from "@/lib/util";
import { loadFund } from "../data";

export default async function Items({ searchParams }: { searchParams: Promise<{ investee?: string; status?: string; q?: string; due?: string }> }) {
  await requireRole("manager");
  const sp = await searchParams;
  const { investees, items, evByItem } = await loadFund();
  const invName = Object.fromEntries(investees.map((v) => [v.id, v.name]));
  const q = (sp.q ?? "").toLowerCase();
  const list = items.filter(
    (i) =>
      (!sp.investee || i.investee_id === sp.investee) &&
      (!sp.due || bucket(i) === sp.due) &&
      (!sp.status || (sp.status === "late" ? isLate(i) : i.status === sp.status)) &&
      (!q || [i.ref, i.action, i.standard, i.deliverable].join(" ").toLowerCase().includes(q)),
  );
  return (
    <>
      <TopBar role="manager" />
      <section className="band"><div className="wrap">
        <h1 style={{ marginBottom: 16 }}>All ESAP items</h1>
        <form className="row" style={{ justifyContent: "flex-start", marginBottom: 16 }}>
          <input name="q" defaultValue={sp.q} placeholder="Search actions, standards, refs" aria-label="Search" style={{ flex: "1 1 220px", width: "auto" }} />
          <select name="investee" defaultValue={sp.investee ?? ""} aria-label="Investee" style={{ width: "auto" }}>
            <option value="">All investees</option>
            {investees.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" style={{ width: "auto" }}>
            <option value="">All statuses</option><option value="late">Overdue</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select name="due" defaultValue={sp.due ?? ""} aria-label="Deadline" style={{ width: "auto" }}>
            <option value="">All deadlines</option>
            {BUCKETS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
          </select>
          <button>Filter</button>
          <Link className="btn pri" href="/manager/investees#add-item">Add ESAP item</Link>
        </form>
        <table className="stack">
          <thead><tr><th>Ref</th><th>Action</th><th>Standard</th><th>Due</th><th>Deadline</th><th>Status</th><th>Files</th></tr></thead>
          <tbody>
            {list.map((i) => (
              <tr key={i.id}>
                <td className="ref">{i.ref}<br />{invName[i.investee_id]}</td>
                <td><Link href={`/manager/items/${i.id}`}>{i.action}</Link></td>
                <td className="small">{/^PS\d/.test(i.standard) ? i.standard.split(" ")[0] : i.standard}</td>
                <td className={`small ${isLate(i) ? "late" : ""}`}>{fmtDate(i.due_date)}</td>
                <td><DeadlineChip item={i} /></td>
                <td><StatusChip item={i} /></td>
                <td className="small">{evByItem[i.id]?.length || ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <p className="empty">No items match.</p>}
      </div></section>
    </>
  );
}
