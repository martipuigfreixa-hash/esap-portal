import "server-only";
import { createAdminClient } from "./supabase/server";

const PER_SANDBOX = Number(process.env.DEMO_AI_LIMIT || 6);
const PER_DAY = Number(process.env.DEMO_AI_DAILY_LIMIT || 40);

/**
 * Spending guard for public demo sandboxes. Real funds are never limited.
 * Returns null when Claude may run (and counts the run), or a message explaining why not.
 */
export async function claimAiRun(fundId: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data: fund } = await admin.from("funds").select("is_demo, ai_runs").eq("id", fundId).maybeSingle();
  if (!fund?.is_demo) return null;
  if (fund.ai_runs >= PER_SANDBOX) return `This demo sandbox has used its ${PER_SANDBOX} AI runs. Start a new demo or book a demo to see more.`;
  const since = new Date(Date.now() - 864e5).toISOString();
  const { data: demos } = await admin.from("funds").select("ai_runs").eq("is_demo", true).gte("created_at", since);
  const used = (demos ?? []).reduce((n, d) => n + (d.ai_runs ?? 0), 0);
  if (used >= PER_DAY) return "The public demo has reached today's AI limit. Please try again tomorrow, or book a demo.";
  await admin.from("funds").update({ ai_runs: fund.ai_runs + 1 }).eq("id", fundId);
  return null;
}
