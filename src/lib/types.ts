export const STATUSES = ["Open", "Submitted", "Changes requested", "Accepted", "Not accomplished"] as const;
export type Status = (typeof STATUSES)[number];

export const STANDARDS = [
  "PS1 Assessment and management of E&S risks",
  "PS2 Labour and working conditions",
  "PS3 Resource efficiency and pollution prevention",
  "PS4 Community health, safety and security",
  "PS5 Land acquisition and involuntary resettlement",
  "PS6 Biodiversity conservation",
  "PS7 Indigenous peoples",
  "PS8 Cultural heritage",
  "Exclusion list",
  "Client protection",
  "2X gender criteria",
  "Reporting",
  "Other",
] as const;
export const FI_TYPES = ["Microfinance institution", "SME lender", "Bank", "Leasing company", "Agri lender", "Fintech lender", "Other"];
export const CATEGORIES = ["FI-1 (high risk)", "FI-2 (medium risk)", "FI-3 (low risk)"] as const;

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: "manager" | "investee";
  fund_id: string;
  investee_id: string | null;
};

export type Investee = {
  id: string;
  fund_id: string;
  name: string;
  country: string;
  fi_type: string;
  category: string;
};

export type AiReview = {
  verdict: "Meets" | "Partially meets" | "Does not meet" | "Cannot assess";
  recommendation: "Accept" | "Request changes";
  confidence: "high" | "medium" | "low";
  summary: string;
  met: string[];
  gaps: string[];
  message_to_investee: string;
  reviewed_at: string;
  files: string[];
};

export type Item = {
  id: string;
  fund_id: string;
  investee_id: string;
  ref: string;
  action: string;
  standard: string;
  deliverable: string;
  due_date: string | null;
  priority: string;
  status: Status;
  ai_review: AiReview | null;
  ai_sig: string | null;
  ai_error: string | null;
  submitted_at: string | null;
  closed_at: string | null;
};

export type Evidence = {
  id: string;
  item_id: string;
  investee_id: string;
  file_path: string;
  file_name: string;
  size_bytes: number;
  mime: string;
  role: string;
  created_at: string;
};

export type Message = {
  id: string;
  item_id: string;
  role: "fund" | "investee";
  body: string;
  created_at: string;
};

export type Gap = {
  ref: string;
  area: string;
  severity: "High" | "Medium" | "Low";
  title: string;
  finding: string;
  source: string;
};

export type DraftAction = {
  action: string;
  standard: string;
  deliverable: string;
  priority: "High" | "Medium" | "Low";
  due_in_months: number;
  gap_refs: string[];
};

export type AssessmentResult = {
  company_summary: string;
  risk_category: string;
  risk_rationale: string;
  documents: { file: string; summary: string }[];
  strengths: string[];
  red_flags: string[];
  gaps: Gap[];
  esap: DraftAction[];
  missing_information: string[];
  analysed_at: string;
  files: string[];
  /** The E&S manager's reviewed version. When present it replaces the AI draft. */
  manager?: ManagerReview;
};

export type ManagerAction = {
  action: string;
  standard: string;
  deliverable: string;
  priority: "High" | "Medium" | "Low";
  due_date: string;
  include: boolean;
  gap_refs: string[];
  source: "ai" | "manager";
  edited: boolean;
};

export type ManagerReview = {
  risk_category: string;
  note: string;
  esap: ManagerAction[];
  saved_at: string;
  saved_by: string;
};

export type Assessment = {
  id: string;
  fund_id: string;
  company: string;
  country: string;
  fi_type: string;
  status: "Draft" | "Analysing" | "Ready" | "Failed" | "Converted";
  result: AssessmentResult | null;
  error: string | null;
  started_at: string | null;
  investee_id: string | null;
  created_at: string;
};

export type AssessmentFile = {
  id: string;
  assessment_id: string;
  file_path: string;
  file_name: string;
  size_bytes: number;
  mime: string;
  created_at: string;
};
