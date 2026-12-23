import "server-only";
import { after } from "next/server";
import { DEMO } from "@/app/manager/demo";
import { SAMPLE } from "@/app/manager/assessments/sample";
import { reviewItem } from "./ai";
import { createAdminClient, createClient } from "./supabase/server";
import { inDays } from "./util";

const PER_HOUR = Number(process.env.DEMO_SANDBOXES_PER_HOUR || 30);
const LIFETIME_MS = 24 * 3600 * 1000;

// Two demo submissions waiting for review, using the sample evidence on the public website.
const SUBMISSIONS = [
  { investee: 0, item: 4, file: "Lumbre_ESAP-05_Staff_grievance_procedure_DEMO.pdf" },
  { investee: 1, item: 1, file: "Kijani_ESAP-02_ES_training_report_DEMO.pdf" },
];

type Admin = ReturnType<typeof createAdminClient>;

/** Deletes demo sandboxes older than 24 hours: their files, their demo users and the fund itself. */
export async function cleanupSandboxes(admin: Admin) {
  const { data: old } = await admin.from("funds").select("id").eq("is_demo", true)
    .lt("created_at", new Date(Date.now() - LIFETIME_MS).toISOString()).limit(20);
  const ids = (old ?? []).map((f) => f.id);
  if (!ids.length) return;
  const [{ data: ev }, { data: af }, { data: people }] = await Promise.all([
    admin.from("evidence").select("file_path").in("fund_id", ids),
    admin.from("assessment_files").select("file_path").in("fund_id", ids),
    admin.from("profiles").select("id").in("fund_id", ids),
  ]);
  const paths = [...(ev ?? []), ...(af ?? [])].map((x) => x.file_path);
  for (let i = 0; i < paths.length; i += 100) await admin.storage.from("evidence").remove(paths.slice(i, i + 100));
  for (const p of people ?? []) await admin.auth.admin.deleteUser(p.id);
  await admin.from("funds").delete().in("id", ids);
}

async function fetchPdf(origin: string, path: string) {
  const res = await fetch(`${origin}${path}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.arrayBuffer();
}

async function newUser(admin: Admin, email: string) {
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw new Error(error?.message ?? "Could not create the demo user");
  return data.user.id;
}

/** Creates a private sandbox fund with demo investees, two submissions and the Alto Verde data room. Returns the demo manager's email. */
export async function createSandbox(origin: string): Promise<string> {
  const admin = createAdminClient();
  await cleanupSandboxes(admin);
  const { count } = await admin.from("funds").select("id", { count: "exact", head: true })
    .eq("is_demo", true).gte("created_at", new Date(Date.now() - 3600 * 1000).toISOString());
  if ((count ?? 0) >= PER_HOUR) throw new Error("busy");

  const { data: fund, error } = await admin.from("funds").insert({ name: "Demo fund", is_demo: true }).select("id").single();
  if (error) throw new Error(error.message);
  const tag = fund.id.slice(0, 8);

  // Investees and ESAP items, with deadlines spread around today
  const investeeIds: string[] = [];
  const itemIds: string[][] = [];
  for (const d of DEMO) {
    const { data: inv, error: e1 } = await admin.from("investees").insert({ fund_id: fund.id, ...d.investee }).select("id").single();
    if (e1) throw new Error(e1.message);
    investeeIds.push(inv.id);
    const rows = d.items.map(({ due, ...it }, n) => ({
      fund_id: fund.id, investee_id: inv.id, ref: `ESAP-${String(n + 1).padStart(2, "0")}`, ...it, due_date: inDays(due),
      closed_at: it.status === "Accepted" ? new Date().toISOString() : null,
    }));
    const { data: items, error: e2 } = await admin.from("esap_items").insert(rows).select("id, ref").order("ref");
    if (e2) throw new Error(e2.message);
    itemIds.push((items ?? []).map((x) => x.id));
  }

  // Demo users: one fund manager, one portal user for the first investee
  const managerEmail = `demo-${tag}@example.com`;
  const managerId = await newUser(admin, managerEmail);
  const investeeId = await newUser(admin, `demo-${tag}-investee@example.com`);
  const { error: pErr } = await admin.from("profiles").insert([
    { id: managerId, email: managerEmail, full_name: "Demo ESG manager", role: "manager", fund_id: fund.id, investee_id: null },
    { id: investeeId, email: `demo-${tag}-investee@example.com`, full_name: "Demo investee", role: "investee", fund_id: fund.id, investee_id: investeeIds[0] },
  ]);
  if (pErr) throw new Error(pErr.message);

  // Two submissions from investees, waiting for review
  const toReview: string[] = [];
  for (const s of SUBMISSIONS) {
    const invId = investeeIds[s.investee], itemId = itemIds[s.investee][s.item];
    const buf = await fetchPdf(origin, `/sample-evidence/${s.file}`);
    const path = `${fund.id}/${invId}/${itemId}/${crypto.randomUUID()}-${s.file}`;
    const up = await admin.storage.from("evidence").upload(path, buf, { contentType: "application/pdf" });
    if (up.error) throw new Error(up.error.message);
    await admin.from("evidence").insert({ fund_id: fund.id, investee_id: invId, item_id: itemId, file_path: path, file_name: s.file, size_bytes: buf.byteLength, mime: "application/pdf", role: "investee" });
    await admin.from("esap_items").update({ status: "Submitted", submitted_at: new Date().toISOString() }).eq("id", itemId);
    await admin.from("messages").insert({ fund_id: fund.id, investee_id: invId, item_id: itemId, role: "investee", body: `Submitted 1 file for review: ${s.file}` });
    toReview.push(itemId);
  }

  // The Alto Verde data room, with the latest real analysis of it copied in when one exists
  const { data: a, error: aErr } = await admin.from("assessments")
    .insert({ fund_id: fund.id, company: SAMPLE.company, country: SAMPLE.country, fi_type: SAMPLE.fi_type }).select("id").single();
  if (aErr) throw new Error(aErr.message);
  const rows = [];
  for (const name of SAMPLE.files) {
    const buf = await fetchPdf(origin, `/sample-data-room/${name}`);
    const path = `${fund.id}/assessments/${a.id}/${crypto.randomUUID()}-${name}`;
    const up = await admin.storage.from("evidence").upload(path, buf, { contentType: "application/pdf" });
    if (up.error) throw new Error(up.error.message);
    rows.push({ fund_id: fund.id, assessment_id: a.id, file_path: path, file_name: name, size_bytes: buf.byteLength, mime: "application/pdf" });
  }
  await admin.from("assessment_files").insert(rows);
  const { data: real } = await admin.from("funds").select("id").eq("is_demo", false);
  const realIds = (real ?? []).map((f) => f.id);
  if (realIds.length) {
    const { data: done } = await admin.from("assessments").select("result").eq("company", SAMPLE.company)
      .in("status", ["Ready", "Converted"]).in("fund_id", realIds).not("result", "is", null)
      .order("updated_at", { ascending: false }).limit(1).maybeSingle();
    if (done?.result) await admin.from("assessments").update({ status: "Ready", result: done.result }).eq("id", a.id);
  }

  // Claude pre-screens the two submissions in the background (counts towards the sandbox's AI limit)
  after(async () => { for (const id of toReview) await reviewItem(id); });
  return managerEmail;
}

/** Signs the browser in as a demo user, without email or password. Only for demo accounts. */
export async function signInAsDemo(email: string) {
  if (!/^demo-[0-9a-f]{8}(-investee)?@example\.com$/.test(email)) throw new Error("Not a demo account");
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error || !data.properties?.hashed_token) throw new Error(error?.message ?? "Could not sign in to the demo");
  const supabase = await createClient();
  const { error: vErr } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: data.properties.hashed_token });
  if (vErr) throw new Error(vErr.message);
}
