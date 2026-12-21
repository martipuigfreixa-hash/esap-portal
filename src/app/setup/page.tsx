export default function Setup() {
  return (
    <main className="narrow" style={{ maxWidth: 640 }}>
      <h1>Almost there</h1>
      <p className="lede" style={{ marginTop: 10 }}>The site is running, but it is not connected to its database yet.</p>
      <p style={{ marginTop: 14 }}>In Vercel, open this project, then Settings, Environment Variables, and add:</p>
      <ul>
        <li>NEXT_PUBLIC_SUPABASE_URL</li>
        <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
        <li>SUPABASE_SERVICE_ROLE_KEY</li>
        <li>ANTHROPIC_API_KEY</li>
        <li>OWNER_EMAIL (your own email: you become the first ESG manager)</li>
        <li>FUND_NAME (optional)</li>
      </ul>
      <p>Then redeploy. The README in the repository explains each step.</p>
    </main>
  );
}
