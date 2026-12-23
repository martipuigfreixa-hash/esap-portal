// The fictitious data room shipped with the website (public/sample-data-room), for demos.
export const SAMPLE = {
  company: "Alto Verde Microfinanzas S.A.",
  country: "Ecuador",
  fi_type: "Microfinance institution",
  files: [
    "01_Company_profile_2026.pdf",
    "02_Loan_portfolio_by_sector_Sep2026.pdf",
    "03_Environmental_and_Social_Policy_2019.pdf",
    "04_Credit_manual_extract.pdf",
    "05_HR_policies_and_staff_data.pdf",
    "06_Client_protection_and_complaints.pdf",
    "07_Board_minutes_extract_2026.pdf",
    "08_Annual_report_2025_social_performance.pdf",
  ],
};

/** Fetches one of the sample PDFs shipped with the website and checks it really is a PDF. */
export async function fetchSamplePdf(url: string) {
  const res = await fetch(url, { cache: "no-store", redirect: "manual" });
  const buf = res.ok ? await res.arrayBuffer() : new ArrayBuffer(0);
  if (new TextDecoder().decode(buf.slice(0, 4)) !== "%PDF") throw new Error(`Could not load the sample file ${url.split("/").pop()}.`);
  return buf;
}
