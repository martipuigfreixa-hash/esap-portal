import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient, createClient } from "./supabase/server";
import type { Profile } from "./types";

/**
 * Returns the signed-in person's profile. On first sign-in it either
 * accepts a pending invite, or (for OWNER_EMAIL only, when no fund exists yet) creates the fund.
 */
export async function getProfile(): Promise<{ profile: Profile | null; email: string }> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const email = (auth.user.email ?? "").toLowerCase();

  const { data: existing } = await supabase.from("profiles").select("*").eq("id", auth.user.id).maybeSingle();
  if (existing) return { profile: existing as Profile, email };

  const admin = createAdminClient();
  const { data: invite } = await admin
    .from("invites")
    .select("*")
    .ilike("email", email)
    .is("accepted_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (invite) {
    const profile = {
      id: auth.user.id,
      email,
      role: invite.role,
      fund_id: invite.fund_id,
      investee_id: invite.role === "investee" ? invite.investee_id : null,
    };
    const { error } = await admin.from("profiles").insert(profile);
    if (error) throw new Error(error.message);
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
      if (error) throw new Error(error.message);
      const profile = { id: auth.user.id, email, role: "manager" as const, fund_id: fund.id, investee_id: null };
      await admin.from("profiles").insert(profile);
      return { profile: { ...profile, full_name: "" }, email };
    }
  }
  return { profile: null, email };
}

export async function requireRole(role: "manager" | "investee") {
  const { profile } = await getProfile();
  if (!profile) redirect("/");
  if (profile.role !== role) redirect(profile.role === "manager" ? "/manager" : "/portal");
  return profile;
}
