import { redirect } from "next/navigation";
import { getProfile } from "@/lib/session";

export default async function Home() {
  const { profile, email, problem } = await getProfile();
  if (profile?.role === "manager") redirect("/manager");
  if (profile?.role === "investee") redirect("/portal");
  if (problem)
    return (
      <main className="narrow">
        <h1>Setup problem</h1>
        <p className="lede" style={{ marginTop: 10 }}>Signed in as {email}. The site could not finish setting up your account:</p>
        <p className="box err" style={{ marginTop: 12 }}>{problem}</p>
        <p className="small muted" style={{ marginTop: 12 }}>Usually this means a Vercel environment variable is missing or mistyped, or the database file was not run in Supabase.</p>
      </main>
    );
  return (
    <main className="narrow">
      <h1>No access yet</h1>
      <p className="lede" style={{ marginTop: 10 }}>
        You are signed in as {email}, but this email has not been invited. Ask your contact at the fund to give you access to the ESAP portal.
      </p>
      <form action="/auth/signout" method="post" className="btns"><button>Sign out</button></form>
    </main>
  );
}
