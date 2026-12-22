"use server";
import { createAdminClient } from "@/lib/supabase/server";

export type DemoState = { ok?: boolean; error?: string };

export async function requestDemo(_prev: DemoState, f: FormData): Promise<DemoState> {
  const v = (k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max);
  if (v("website")) return { ok: true }; // hidden field: filled in only by spam bots
  const name = v("name", 120), email = v("email", 200).toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please give your name and a valid work email." };
  try {
    const { error } = await createAdminClient().from("demo_requests").insert({
      name, email, organization: v("organization", 200), job_title: v("job_title", 120), message: v("message", 2000),
    });
    if (error) return { error: "Something went wrong. Please try again in a minute." };
  } catch {
    return { error: "Something went wrong. Please try again in a minute." };
  }
  return { ok: true };
}
