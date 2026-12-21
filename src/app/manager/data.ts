import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Investee, Item } from "@/lib/types";
import { evidenceSig } from "@/lib/util";

export async function loadFund() {
  const supabase = await createClient();
  const [inv, items, ev, fu] = await Promise.all([
    supabase.from("investees").select("*").order("name"),
    supabase.from("esap_items").select("*").order("due_date", { nullsFirst: false }),
    supabase.from("evidence").select("id, item_id"),
    supabase.from("followups").select("investee_id, created_at").order("created_at", { ascending: false }),
  ]);
  const investees = (inv.data ?? []) as Investee[];
  const allItems = (items.data ?? []) as Item[];
  const evByItem: Record<string, string[]> = {};
  for (const e of ev.data ?? []) (evByItem[e.item_id] ??= []).push(e.id);
  const lastFollowup: Record<string, string> = {};
  for (const f of fu.data ?? []) lastFollowup[f.investee_id] ??= f.created_at;
  const pending = allItems.some((i) => i.status === "Submitted" && (evByItem[i.id]?.length ?? 0) > 0 && i.ai_sig !== evidenceSig(evByItem[i.id]));
  return { investees, items: allItems, evByItem, lastFollowup, pending };
}
