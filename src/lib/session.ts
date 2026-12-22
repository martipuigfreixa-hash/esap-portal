import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createAdminClient, createClient } from "./supabase/server";
import type { Profile } from "./types";

/**
 * Returns the signed-in person's profile. On first sign-in it either
 * accepts a pending invite, or (for OWNER_EMAIL only, when no fund exists yet) creates the fund.
 */
export const getProfile = cache(async function getProfile(): Promise<{ profile: Profile | null; email: string; problem?: string }> {
  const supabase = await createClient();
  const { data: claimData } = await supabase.auth.getClaims();
  const claims = claimData?.claims;
  if (!claims?.sub) redirect("/login");
  const auth = { user: { id: claims.sub as string, email: String(claims.email ?? "") } };
  const email = auth.user.email.toLowerCase();

  const { data: existing } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle();
  if (existing) return { profile: existing as Profile, email };

  let admin;
  try {
    admin = createAdminClient();
  } catch (e) {
    return { profile: null, email, problem: e instanceof Error ? e.message : String(e) };
  }
  const { data: invite, error: inviteErr } = await admin
    .from("invites")
    .select("*")
    .ilike("email", email)
    .is("accepted_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (inviteErr) return { profile: null, email, problem: `Database check failed: ${inviteErr.message}` };
  if (invite) {
    const profile = {
      id: auth.user.id,
      email,
      role: invite.role,
      fund_id: invite.fund_id,
      investee_id: invite.role === "investee" ? invite.investee_id : null,
    };
    const { error } = await admin.from("profiles").insert(profile);
    if (error) return { profile: null, email, problem: `Could not create your profile: ${error.message}` };
    await admin.from("invites").update({ accepted_at: new Date().toISOString() }).eq("id", invite.id);
    return { profile: { ...profile, full_name: "" } as Profile, email };
  }

  const owner = (process.env.OWNER_EMAIL ?? "").toLowerCase().trim();
  if (owner && email === owner) {
    const { count } = await admin.from("funds").select("id", { count: "exact", head: true });
    if (!count) {
      const { data: fund, error } = await admin
        .from("funds")
        .insert({ name: process.env.FUND_NAME || "My fund" })
        .select()
        .single();
      if (error) return { profile: null, email, problem: `Could not create the fund: ${error.message}` };
      const profile = { id: auth.user.id, email, role: "manager" as const, fund_id: fund.id, investee_id: null };
      const { error: pErr } = await admin.from("profiles").insert(profile);
      if (pErr) return { profile: null, email, problem: `Could not create your profile: ${pErr.message}` };
      return { profile: { ...profile, full_name: "" }, email };
    }
  }
  return { profile: null, email };
});

export async function requireRole(role: "manager" | "investee") {
  const { profile } = await getProfile();
  if (!profile) redirect("/app");
  if (profile.role !== role) redirect(profile.role === "manager" ? "/manager" : "/portal");
  return profile;
}
