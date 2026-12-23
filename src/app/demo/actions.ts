"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/session";
import { createSandbox, signInAsDemo } from "@/lib/sandbox";
import { createAdminClient } from "@/lib/supabase/server";

export async function startDemo() {
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  let email: string;
  try {
    email = await createSandbox(origin);
    await signInAsDemo(email);
  } catch (e) {
    const busy = e instanceof Error && e.message === "busy";
    console.error("demo sandbox failed", e);
    redirect(`/demo?e=${busy ? "busy" : "failed"}`);
  }
  redirect("/manager");
}

/** Inside a demo sandbox: switch between the fund manager and the investee portal user. */
export async function switchDemoView() {
  const { profile } = await getProfile();
  if (!profile) redirect("/demo");
  const admin = createAdminClient();
  const { data: fund } = await admin.from("funds").select("is_demo").eq("id", profile.fund_id).single();
  if (!fund?.is_demo) redirect("/app");
  const other = profile.role === "manager" ? "investee" : "manager";
  const { data: target } = await admin.from("profiles").select("email").eq("fund_id", profile.fund_id).eq("role", other).limit(1).single();
  if (!target) redirect("/app");
  await signInAsDemo(target.email);
  redirect(other === "manager" ? "/manager" : "/portal");
}
