"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";
import { BRAND } from "@/lib/brand";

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
    <main className="login">
      <section className="side">
        <Logo light size={40} />
        <div style={{ display: "grid", gap: 18 }}>
          <h2>Environmental and social action plans, closed faster.</h2>
          <p>Investees upload their evidence in one place. AI checks it against each ESAP item, and your E&amp;S team only confirms.</p>
          <ul>
            <li>One portal per investee</li>
            <li>AI pre-screen of every document</li>
            <li>Automatic follow-ups on overdue items</li>
          </ul>
        </div>
        <p className="small">Based on IFC Performance Standards, exclusion lists, Client Protection and 2X.</p>
      </section>
      <section className="form"><div>
        <h1 style={{ fontSize: 32 }}>Sign in to {BRAND}</h1>
        <p className="muted" style={{ marginTop: 8 }}>Use your work email. We send you a link, no password needed.</p>
        {state === "sent" ? (
          <p className="box" style={{ marginTop: 20 }}>Check your inbox for a sign-in link. You can close this page.</p>
        ) : (
          <form onSubmit={submit} style={{ marginTop: 16 }}>
            <label htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <div className="btns"><button className="pri" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send sign-in link"}</button></div>
            {state === "error" && <p className="err" style={{ marginTop: 10 }}>{msg}</p>}
          </form>
        )}
      </div></section>
    </main>
  );
}
