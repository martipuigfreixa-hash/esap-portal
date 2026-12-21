"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { reviewItem } from "@/lib/ai";
import { getProfile } from "@/lib/session";
import { createAdminClient, createClient } from "@/lib/supabase/server";

type Upload = { itemId: string; path: string; name: string; size: number; mime: string };

/** Called after the browser has uploaded files to storage. Records them, marks the item submitted and starts Claude's review. */
export async function registerEvidence(files: Upload[]): Promise<{ error?: string }> {
  const { profile } = await getProfile();
  if (!profile || !files.length) return { error: "Not allowed" };
  const supabase = await createClient();
  const itemId = files[0].itemId;
  const { data: item } = await supabase.from("esap_items").select("id, investee_id, fund_id, status").eq("id", itemId).maybeSingle();
  if (!item) return { error: "Item not found" };
  if (profile.role === "investee" && item.investee_id !== profile.investee_id) return { error: "Not allowed" };
  const prefix = `${item.fund_id}/${item.investee_id}/${item.id}/`;
  if (files.some((f) => f.itemId !== itemId || !f.path.startsWith(prefix))) return { error: "Unexpected file location" };

  const role = profile.role === "investee" ? "investee" : "fund";
  const { error } = await supabase.from("evidence").insert(
    files.map((f) => ({
      fund_id: item.fund_id, investee_id: item.investee_id, item_id: item.id, file_path: f.path,
      file_name: f.name.slice(0, 200), size_bytes: f.size, mime: f.mime, uploaded_by: profile.id, role: role === "fund" ? "fund" : "investee",
    })),
  );
  if (error) return { error: error.message };

  const admin = createAdminClient();
  if (item.status !== "Accepted") {
    await admin.from("esap_items").update({ status: "Submitted", submitted_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", item.id);
  }
  if (role === "investee") {
    await supabase.from("messages").insert({
      fund_id: item.fund_id, investee_id: item.investee_id, item_id: item.id, author_id: profile.id, role: "investee",
      body: `Submitted ${files.length} file${files.length > 1 ? "s" : ""} for review: ${files.map((f) => f.name).join(", ")}`,
    });
  }
  after(() => reviewItem(item.id));
  revalidatePath("/portal");
  revalidatePath(`/manager/items/${item.id}`);
  revalidatePath("/manager");
  return {};
}

export async function sendInvesteeMessage(f: FormData) {
  const { profile } = await getProfile();
  const body = String(f.get("body") ?? "").trim();
  const itemId = String(f.get("id") ?? "");
  if (!profile || profile.role !== "investee" || !body) return;
  const supabase = await createClient();
  const { data: item } = await supabase.from("esap_items").select("investee_id, fund_id").eq("id", itemId).maybeSingle();
  if (!item || item.investee_id !== profile.investee_id) return;
  await supabase.from("messages").insert({ fund_id: item.fund_id, investee_id: item.investee_id, item_id: itemId, author_id: profile.id, role: "investee", body });
  revalidatePath("/portal");
}
