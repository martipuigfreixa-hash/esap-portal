"use server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { analyseAssessment } from "@/lib/assess";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import type { Assessment } from "@/lib/types";
import { inDays } from "@/lib/util";
import { SAMPLE } from "./sample";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function ctx() {
  const profile = await requireRole("manager");
  return { profile, supabase: await createClient() };
}


export async function createAssessment(f: FormData) {
  const { profile, supabase } = await ctx();
  if (!s(f, "company")) return;
  const { data, error } = await supabase.from("assessments")
    .insert({ fund_id: profile.fund_id, company: s(f, "company"), country: s(f, "country"), fi_type: s(f, "fi_type") })
    .select("id").single();
  if (error) throw new Error(error.message);
  redirect(`/manager/assessments/${data.id}`);
}

/** Creates an assessment for the fictitious Alto Verde data room, copying its 8 PDFs from the public website. */
export async function createSampleAssessment() {
  const { profile, supabase } = await ctx();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const { data: a, error } = await supabase.from("assessments")
    .insert({ fund_id: profile.fund_id, company: SAMPLE.company, country: SAMPLE.country, fi_type: SAMPLE.fi_type })
    .select("id").single();
  if (error) throw new Error(error.message);
  const rows = [];
  for (const name of SAMPLE.files) {
    const res = await fetch(`${origin}/sample-data-room/${name}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`Could not load the sample file ${name}.`);
    const buf = await res.arrayBuffer();
    const path = `${profile.fund_id}/assessments/${a.id}/${crypto.randomUUID()}-${name}`;
    const up = await supabase.storage.from("evidence").upload(path, buf, { contentType: "application/pdf" });
    if (up.error) throw new Error(up.error.message);
    rows.push({ fund_id: profile.fund_id, assessment_id: a.id, file_path: path, file_name: name, size_bytes: buf.byteLength, mime: "application/pdf" });
  }
  const { error: e2 } = await supabase.from("assessment_files").insert(rows);
  if (e2) throw new Error(e2.message);
  redirect(`/manager/assessments/${a.id}`);
}

export async function registerDataRoomFiles(assessmentId: string, files: { path: string; name: string; size: number; mime: string }[]) {
  const { profile, supabase } = await ctx();
  const prefix = `${profile.fund_id}/assessments/${assessmentId}/`;
  if (files.some((f) => !f.path.startsWith(prefix))) return { error: "Unexpected file location." };
  const { error } = await supabase.from("assessment_files").insert(
    files.map((f) => ({ fund_id: profile.fund_id, assessment_id: assessmentId, file_path: f.path, file_name: f.name, size_bytes: f.size, mime: f.mime })),
  );
  revalidatePath(`/manager/assessments/${assessmentId}`);
  return error ? { error: error.message } : {};
}

export async function removeDataRoomFile(f: FormData) {
  const { supabase } = await ctx();
  const { data } = await supabase.from("assessment_files").select("file_path, assessment_id").eq("id", s(f, "id")).single();
  if (!data) return;
  await supabase.storage.from("evidence").remove([data.file_path]);
  await supabase.from("assessment_files").delete().eq("id", s(f, "id"));
  revalidatePath(`/manager/assessments/${data.assessment_id}`);
}

export async function runAnalysis(f: FormData) {
  const { supabase } = await ctx();
  const id = s(f, "id");
  const { error } = await supabase.from("assessments")
    .update({ status: "Analysing", error: null, started_at: new Date().toISOString() }).eq("id", id);
  if (error) throw new Error(error.message);
  after(() => analyseAssessment(id));
  revalidatePath(`/manager/assessments/${id}`);
}

export async function deleteAssessment(f: FormData) {
  const { supabase } = await ctx();
  const id = s(f, "id");
  const { data: files } = await supabase.from("assessment_files").select("file_path").eq("assessment_id", id);
  if (files?.length) await supabase.storage.from("evidence").remove(files.map((x) => x.file_path));
  await supabase.from("assessments").delete().eq("id", id);
  revalidatePath("/manager/assessments");
  redirect("/manager/assessments");
}

/** Turns the selected draft ESAP actions into a live investee with its ESAP items. */
export async function convertToEsap(f: FormData) {
  const { profile, supabase } = await ctx();
  const id = s(f, "id");
  const { data: a } = await supabase.from("assessments").select("*").eq("id", id).single<Assessment>();
  if (!a?.result) return;
  const picked = a.result.esap.filter((_, n) => f.get(`pick_${n}`) === "on");
  if (!picked.length) return;
  const { data: inv, error } = await supabase.from("investees")
    .insert({ fund_id: profile.fund_id, name: a.company, country: a.country, fi_type: a.fi_type, category: a.result.risk_category })
    .select("id").single();
  if (error) throw new Error(error.message);
  const rows = picked.map((x, n) => ({
    fund_id: profile.fund_id, investee_id: inv.id, ref: `ESAP-${String(n + 1).padStart(2, "0")}`,
    action: x.action, standard: x.standard, deliverable: x.deliverable, priority: x.priority,
    due_date: inDays(Math.max(1, Math.round(x.due_in_months * 30.4))), status: "Open",
  }));
  const { error: e2 } = await supabase.from("esap_items").insert(rows);
  if (e2) throw new Error(e2.message);
  await supabase.from("assessments").update({ status: "Converted", investee_id: inv.id, updated_at: new Date().toISOString() }).eq("id", id);
  for (const p of ["/manager", "/manager/items", "/manager/investees", "/manager/assessments"]) revalidatePath(p);
  redirect(`/manager/items?investee=${inv.id}`);
}
