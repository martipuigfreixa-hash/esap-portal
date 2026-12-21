// Invented demo investees and ESAP items, based only on public standards.
export const DEMO = [
  {
    investee: { name: "Lumbre Microfinanzas (demo)", country: "Peru", fi_type: "Microfinance institution", category: "FI-2 (medium risk)" },
    items: [
      { action: "Adopt a board-approved E&S policy as part of an ESMS", standard: "PS1 Assessment and management of E&S risks", deliverable: "E&S policy approved by the board, with scope, responsibilities, exclusion list and review cycle", due_date: "2026-09-30", priority: "High", status: "Open" },
      { action: "Screen all new loans against the IFC Exclusion List", standard: "Exclusion list", deliverable: "Screening step in the credit procedure and a sample of 10 completed screening checklists", due_date: "2026-11-30", priority: "High", status: "Open" },
      { action: "Set up a client complaints mechanism with tracked resolution times", standard: "Client protection", deliverable: "Complaints procedure, channels shown to clients, and quarterly complaints log summary", due_date: "2027-03-31", priority: "Medium", status: "Open" },
      { action: "Appoint an E&S coordinator with time allocated", standard: "PS1 Assessment and management of E&S risks", deliverable: "Appointment letter or org chart showing the E&S role and reporting line", due_date: "2026-06-30", priority: "Medium", status: "Accepted" },
      { action: "Adopt a staff grievance mechanism open to all employees", standard: "PS2 Labour and working conditions", deliverable: "HR grievance procedure and evidence it was communicated to staff", due_date: "2027-02-28", priority: "Medium", status: "Open" },
    ],
  },
  {
    investee: { name: "Kijani SME Finance (demo)", country: "Kenya", fi_type: "SME lender", category: "FI-2 (medium risk)" },
    items: [
      { action: "Develop E&S risk categorisation for SME loans above USD 100k", standard: "PS1 Assessment and management of E&S risks", deliverable: "Categorisation methodology (high, medium, low) and list of current portfolio by category", due_date: "2026-10-31", priority: "High", status: "Open" },
      { action: "Train credit officers on E&S risk screening", standard: "PS1 Assessment and management of E&S risks", deliverable: "Training materials and attendance list covering at least 80% of credit officers", due_date: "2027-01-31", priority: "Medium", status: "Open" },
      { action: "Adopt an occupational health and safety policy for branches", standard: "PS2 Labour and working conditions", deliverable: "OHS policy and fire safety checklist for each branch", due_date: "2026-08-31", priority: "Medium", status: "Accepted" },
      { action: "Report women-led SME lending against 2X criteria", standard: "2X gender criteria", deliverable: "Annual data on share of portfolio to women-owned or women-led SMEs, with definition used", due_date: "2027-04-30", priority: "Low", status: "Open" },
    ],
  },
  {
    investee: { name: "Mekong Rural Credit (demo)", country: "Cambodia", fi_type: "Agri lender", category: "FI-1 (high risk)" },
    items: [
      { action: "Exclude loans that finance land clearing in protected areas", standard: "PS6 Biodiversity conservation", deliverable: "Credit policy clause and screening question on land use and protected areas", due_date: "2026-07-31", priority: "High", status: "Not accomplished" },
      { action: "Assess over-indebtedness risk before disbursing agri loans", standard: "Client protection", deliverable: "Repayment capacity analysis in loan file and cap on number of active loans per client", due_date: "2026-12-15", priority: "High", status: "Changes requested" },
      { action: "Guidance for clients on safe pesticide use and storage", standard: "PS3 Resource efficiency and pollution prevention", deliverable: "Client leaflet in Khmer and record of distribution with agri loans", due_date: "2027-05-31", priority: "Medium", status: "Open" },
      { action: "Submit an annual E&S performance report to lenders", standard: "Reporting", deliverable: "Annual E&S report covering ESMS implementation, portfolio categories and incidents", due_date: "2027-03-31", priority: "Medium", status: "Open" },
    ],
  },
];
