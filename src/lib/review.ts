import type { Assessment, ManagerAction } from "./types";
import { inDays } from "./util";

/** The AI's draft ESAP as editable actions, with "due in N months" turned into dates. */
export function draftActions(a: Pick<Assessment, "result">): ManagerAction[] {
  return (a.result?.esap ?? []).map((x) => ({
    action: x.action, standard: x.standard, deliverable: x.deliverable, priority: x.priority,
    due_date: inDays(Math.max(1, Math.round(x.due_in_months * 30.4))), include: true, gap_refs: x.gap_refs, source: "ai", edited: false,
  }));
}
