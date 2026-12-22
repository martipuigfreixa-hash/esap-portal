"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { draftReminder, reviewItem } from "@/lib/ai";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Investee, Item } from "@/lib/types";
import { inDays, isLate, waiting } from "@/lib/util";
import { DEMO } from "./demo";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function ctx() {
  const profile = await requireRole("manager");
  const supabase = await createClient();
  return { profile, supabase };
}
function done(...paths: string[]) {
  for (const p of ["/manager", "/manager/items", "/manager/investees", ...paths]) revalidatePath(p);
}

export async function createInvestee(f: FormData) {
  const { profile, supabase } = await ctx();
  if (!s(f, "name")) return;
  const { error } = await supabase.from("investees").insert({
    fund_id: profile.fund_id, name: s(f, "name"), country: s(f, "country"), fi_type: s(f, "fi_type"), category: s(f, "category"),
  });
  if (error) throw new Error(error.message);
  done();
}

export async function inviteUser(f: FormData) {
  const { profile, supabase } = await ctx();
  const email = s(f, "email").toLowerCase();
  const role = s(f, "role") === "manager" ? "manager" : "investee";
  const investee_id = role === "investee" ? s(f, "investee_id") : null;
  if (!email.includes("@")) return;
  const { error } = await supabase.from("invites").upsert(
    { fund_id: profile.fund_id, email, role, investee_id, accepted_at: null },
    { onConflict: "fund_id,email" },
  );
  if (error) throw new Error(error.message);
  done();
}

export async function removeInvite(f: FormData) {
  const { supabase } = await ctx();
  await supabase.from("invites").delete().eq("id", s(f, "id"));
  done();
}

export async function createItem(f: FormData) {
  const { profile, supabase } = await ctx();
  const investee_id = s(f, "investee_id");
  if (!s(f, "action") || !investee_id) return;
  const { count } = await supabase.from("esap_items").select("id", { count: "exact", head: true }).eq("investee_id", investee_id);
  const { error } = await supabase.from("esap_items").insert({
    fund_id: profile.fund_id, investee_id, ref: `ESAP-${String((count ?? 0) + 1).padStart(2, "0")}`,
    action: s(f, "action"), standard: s(f, "standard"), deliverable: s(f, "deliverable"),
    due_date: s(f, "due_date") || null, priority: s(f, "priority") || "Medium",
  });
  if (error) throw new Error(error.message);
  done();
}

export async function updateItem(f: FormData) {
  const { supabase } = await ctx();
  const id = s(f, "id");
  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  for (const k of ["action", "standard", "deliverable", "priority", "status"]) if (f.has(k)) patch[k] = s(f, k);
  if (f.has("due_date")) patch.due_date = s(f, "due_date") || null;
  if (patch.status === "Accepted" || patch.status === "Not accomplished") patch.closed_at = new Date().toISOString();
  const { error } = await supabase.from("esap_items").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  done(`/manager/items/${id}`);
}

async function postMessage(itemId: string, body: string) {
  const { profile, supabase } = await ctx();
  const { data: item } = await supabase.from("esap_items").select("investee_id").eq("id", itemId).single();
  if (!item) throw new Error("Item not found");
  const { error } = await supabase.from("messages").insert({
    fund_id: profile.fund_id, investee_id: item.investee_id, item_id: itemId, author_id: profile.id, role: "fund", body,
  });
  if (error) throw new Error(error.message);
}

export async function acceptItem(f: FormData) {
  const { supabase } = await ctx();
  const id = s(f, "id");
  await postMessage(id, s(f, "body") || "Thank you. We reviewed the evidence and closed this item.");
  await supabase.from("esap_items").update({ status: "Accepted", closed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id);
  done(`/manager/items/${id}`);
}

export async function requestChanges(f: FormData) {
  const { supabase } = await ctx();
  const id = s(f, "id");
  if (!s(f, "body")) return;
  await postMessage(id, s(f, "body"));
  await supabase.from("esap_items").update({ status: "Changes requested", updated_at: new Date().toISOString() }).eq("id", id);
  done(`/manager/items/${id}`);
}

export async function sendFundMessage(f: FormData) {
  if (!s(f, "body")) return;
  await postMessage(s(f, "id"), s(f, "body"));
  done(`/manager/items/${s(f, "id")}`);
}

export async function rerunReview(f: FormData) {
  const { supabase } = await ctx();
  const id = s(f, "id");
  await supabase.from("esap_items").update({ ai_sig: null, ai_error: null }).eq("id", id);
  after(() => reviewItem(id));
  done(`/manager/items/${id}`);
}

export async function deleteEvidence(f: FormData) {
  const { supabase } = await ctx();
  const { data: ev } = await supabase.from("evidence").select("file_path, item_id").eq("id", s(f, "id")).single();
  if (!ev) return;
  await supabase.storage.from("evidence").remove([ev.file_path]);
  await supabase.from("evidence").delete().eq("id", s(f, "id"));
  done(`/manager/items/${ev.item_id}`);
}

export async function deleteItem(f: FormData) {
  const { supabase } = await ctx();
  await supabase.from("esap_items").delete().eq("id", s(f, "id"));
  done();
  redirect("/manager/items");
}

export async function draftReminderAction(investeeId: string): Promise<{ text?: string; error?: string }> {
  const { supabase } = await ctx();
  const { data: inv } = await supabase.from("investees").select("*").eq("id", investeeId).single<Investee>();
  const { data: items } = await supabase.from("esap_items").select("*").eq("investee_id", investeeId);
  if (!inv) return { error: "Investee not found" };
  const soon = inDays(30);
  const chase = ((items ?? []) as Item[]).filter((i) => isLate(i) || i.status === "Changes requested" || (waiting(i) && i.due_date && i.due_date <= soon));
  if (!chase.length) return { error: "Nothing to chase for this investee." };
  const { data: msgs } = await supabase.from("messages").select("item_id, body, role, created_at").in("item_id", chase.map((i) => i.id)).eq("role", "fund").order("created_at");
  const last: Record<string, string> = {};
  for (const m of msgs ?? []) last[m.item_id] = m.body;
  try {
    return { text: await draftReminder(inv, chase, last) };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export async function logFollowup(investeeId: string, body: string) {
  const { profile, supabase } = await ctx();
  await supabase.from("followups").insert({ fund_id: profile.fund_id, investee_id: investeeId, body, sent_by: profile.id });
  done();
}

/** Loads (or reloads) the three demo investees. Earlier demo copies are removed first, so it never duplicates. */
export async function loadDemoData() {
  const { profile, supabase } = await ctx();
  const names = DEMO.flatMap((d) => [d.investee.name, `${d.investee.name} (demo)`]);
  const { data: old } = await supabase.from("investees").select("id").eq("fund_id", profile.fund_id).in("name", names);
  const oldIds = (old ?? []).map((o) => o.id);
  if (oldIds.length) {
    const { data: files } = await supabase.from("evidence").select("file_path").in("investee_id", oldIds);
    if (files?.length) await supabase.storage.from("evidence").remove(files.map((f) => f.file_path));
    const { error } = await supabase.from("investees").delete().in("id", oldIds);
    if (error) throw new Error(error.message);
  }
  for (const d of DEMO) {
    const { data: inv, error } = await supabase.from("investees").insert({ fund_id: profile.fund_id, ...d.investee }).select().single();
    if (error) throw new Error(error.message);
    const rows = d.items.map(({ due, ...it }, n) => ({
      fund_id: profile.fund_id, investee_id: inv.id, ref: `ESAP-${String(n + 1).padStart(2, "0")}`, ...it, due_date: inDays(due),
      closed_at: it.status === "Accepted" ? new Date().toISOString() : null,
    }));
    const { error: e2 } = await supabase.from("esap_items").insert(rows);
    if (e2) throw new Error(e2.message);
  }
  done();
}
