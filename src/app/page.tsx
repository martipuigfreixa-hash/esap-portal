import { redirect } from "next/navigation";
import { getProfile } from "@/lib/session";

export default async function Home() {
  const { profile, email } = await getProfile();
  if (profile?.role === "manager") redirect("/manager");
  if (profile?.role === "investee") redirect("/portal");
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
