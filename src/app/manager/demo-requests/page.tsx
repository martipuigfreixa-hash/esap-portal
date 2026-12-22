import { redirect } from "next/navigation";
import { TopBar } from "@/components/ui";
import { isOwner } from "@/lib/owner";
import { requireRole } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/server";
import { fmtTime } from "@/lib/util";

export default async function DemoRequests() {
  await requireRole("manager");
  if (!(await isOwner())) redirect("/manager");
  const { data, error } = await createAdminClient().from("demo_requests").select("*").order("created_at", { ascending: false });
  return (
    <>
      <TopBar role="manager" />
      <section className="band"><div className="wrap">
        <h1 style={{ marginBottom: 6 }}>Demo requests</h1>
        <p className="sub">People who asked for a demo on the public website. Only you can see this page.</p>
        {error && <p className="err">Could not load requests: {error.message}. Did you run the demo requests SQL in Supabase?</p>}
        <table className="stack">
          <thead><tr><th>When</th><th>Name</th><th>Organisation</th><th>Email</th><th>Message</th></tr></thead>
          <tbody>
            {(data ?? []).map((r) => (
              <tr key={r.id}>
                <td className="small">{fmtTime(r.created_at)}</td>
                <td>{r.name}<br /><span className="small muted">{r.job_title}</span></td>
                <td>{r.organization}</td>
                <td><a href={`mailto:${r.email}`}>{r.email}</a></td>
                <td className="small">{r.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!error && !data?.length && <p className="empty">No requests yet.</p>}
      </div></section>
    </>
  );
}
