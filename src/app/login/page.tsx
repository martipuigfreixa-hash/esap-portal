"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setState("error");
      setMsg(error.message);
    } else setState("sent");
  }

  return (
    <main className="narrow">
      <h1>ESAP portal</h1>
      <p className="lede" style={{ marginTop: 10 }}>Sign in with your work email. We send you a link, no password needed.</p>
      {state === "sent" ? (
        <p className="box" style={{ marginTop: 20 }}>Check your inbox for a sign-in link from us. You can close this page.</p>
      ) : (
        <form onSubmit={submit} style={{ marginTop: 16 }}>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <div className="btns"><button className="pri" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send sign-in link"}</button></div>
          {state === "error" && <p className="err" style={{ marginTop: 10 }}>{msg}</p>}
        </form>
      )}
    </main>
  );
}
