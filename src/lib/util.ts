import type { Item } from "./types";

export const today = () => {
  const d = new Date();
  return d.toISOString().slice(0, 10);
};
export const waiting = (i: Pick<Item, "status">) => i.status === "Open" || i.status === "Changes requested";
export const isLate = (i: Pick<Item, "status" | "due_date">) => !!i.due_date && i.due_date < today() && waiting(i);
export const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export const fmtDate = (s: string | null) =>
  s ? new Date(s + (s.length === 10 ? "T12:00:00Z" : "")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
export const fmtTime = (s: string) =>
  new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const kb = (n: number) => (n > 1e6 ? (n / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB");

/** Signature of the evidence set: when files change, the AI review is out of date. */
export const evidenceSig = (ids: string[]) => [...ids].sort().join(",");

/** Deadline bucket of an item that is not yet accepted: overdue, due within 1 month, within 3 months, or later. */
export type Bucket = "over" | "1m" | "3m" | "later";
export const BUCKETS: { key: Bucket; label: string; short: string }[] = [
  { key: "over", label: "Overdue", short: "Overdue" },
  { key: "1m", label: "Due in 1 month or less", short: "≤ 1 month" },
  { key: "3m", label: "Due in 1 to 3 months", short: "1–3 months" },
  { key: "later", label: "Due in more than 3 months", short: "> 3 months" },
];
export const bucket = (i: Pick<Item, "status" | "due_date">): Bucket | null => {
  if (i.status === "Accepted") return null;
  if (!i.due_date) return "later";
  if (i.due_date < today()) return "over";
  if (i.due_date <= inDays(30)) return "1m";
  if (i.due_date <= inDays(91)) return "3m";
  return "later";
};
