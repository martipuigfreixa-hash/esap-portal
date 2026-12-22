"use client";
import { useActionState } from "react";
import { requestDemo, type DemoState } from "@/app/demo-actions";

export function DemoForm() {
  const [state, action, pending] = useActionState<DemoState, FormData>(requestDemo, {});
  if (state.ok)
    return (
      <div className="box" style={{ padding: 22 }}>
        <h3>Thank you</h3>
        <p style={{ marginTop: 6 }}>We received your request and will reply by email within two working days to find a time.</p>
      </div>
    );
  return (
    <form action={action} className="demo-form">
      <div className="grid2">
        <div><label htmlFor="d-name">Name</label><input id="d-name" name="name" required autoComplete="name" /></div>
        <div><label htmlFor="d-email">Work email</label><input id="d-email" name="email" type="email" required autoComplete="email" /></div>
        <div><label htmlFor="d-org">Organisation</label><input id="d-org" name="organization" autoComplete="organization" /></div>
        <div><label htmlFor="d-role">Role</label><input id="d-role" name="job_title" placeholder="For example ESG manager" /></div>
      </div>
      <label htmlFor="d-msg">What would you like to see? (optional)</label>
      <textarea id="d-msg" name="message" placeholder="Portfolio size, number of investees, how you track ESAPs today" />
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
      <div className="btns"><button className="pri" disabled={pending}>{pending ? "Sending…" : "Request a demo"}</button></div>
      {state.error && <p className="err" style={{ marginTop: 8 }}>{state.error}</p>}
      <p className="small muted" style={{ marginTop: 10 }}>We only use your details to arrange the demo.</p>
    </form>
  );
}
