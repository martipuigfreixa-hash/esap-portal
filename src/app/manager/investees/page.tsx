import { TopBar } from "@/components/ui";
import { requireRole } from "@/lib/session";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, FI_TYPES, STANDARDS } from "@/lib/types";
import { createInvestee, createItem, inviteUser, loadDemoData, removeInvite } from "../actions";
import { loadFund } from "../data";

export default async function Investees() {
  await requireRole("manager");
  const supabase = await createClient();
  const { investees, items } = await loadFund();
  const [{ data: invites }, { data: people }] = await Promise.all([
    supabase.from("invites").select("*").order("created_at"),
    supabase.from("profiles").select("id, email, role, investee_id").order("email"),
  ]);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <>
      <TopBar role="manager" />
      <header className="hero"><div className="wrap">
        <h1>Investees and access</h1>
        <p className="lede">Add investees and their ESAP items, and invite people. An invited person signs in at {site || "this site"} with the same email address and sees only their own investee.</p>
      </div></header>

      <section className="band"><div className="wrap">
        <div className="cards">
          {investees.map((v) => {
            const users = (people ?? []).filter((p) => p.investee_id === v.id);
            const pend = (invites ?? []).filter((i) => i.investee_id === v.id && !i.accepted_at);
            return (
              <div className="card" key={v.id}>
                <h3>{v.name}</h3>
                <p className="small muted">{v.country} · {v.fi_type} · {v.category} · {items.filter((i) => i.investee_id === v.id).length} items</p>
                <p className="small muted" style={{ marginTop: 6 }}>Portal users</p>
                {users.map((u) => <p key={u.id} className="small">{u.email}</p>)}
                {pend.map((i) => (
                  <form key={i.id} action={removeInvite} className="row">
                    <span className="small">{i.email} <span className="muted">· invited, not signed in yet</span></span>
                    <input type="hidden" name="id" value={i.id} /><button>Cancel</button>
                  </form>
                ))}
                {!users.length && !pend.length && <p className="small muted">Nobody yet.</p>}
                <form action={inviteUser} className="row" style={{ marginTop: 6 }}>
                  <input type="hidden" name="role" value="investee" /><input type="hidden" name="investee_id" value={v.id} />
                  <input name="email" type="email" required placeholder="name@investee.com" aria-label={`Invite to ${v.name}`} style={{ flex: "1 1 180px", width: "auto" }} />
                  <button>Invite</button>
                </form>
              </div>
            );
          })}
        </div>
        <form action={loadDemoData} style={{ marginTop: 16 }}>
          {!investees.length && <p className="sub">No investees yet.</p>}
          <button>{investees.length ? "Reset the three demo investees" : "Load three invented demo investees"}</button>
        </form>
      </div></section>

      <section className="band"><div className="wrap split">
        <form action={createItem} id="add-item">
          <h2>Add ESAP item</h2>
          <label htmlFor="i-inv">Investee</label>
          <select id="i-inv" name="investee_id" required>{investees.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
          <label htmlFor="i-act">Action</label><textarea id="i-act" name="action" required placeholder="What the investee must do" />
          <label htmlFor="i-std">Standard</label><select id="i-std" name="standard">{STANDARDS.map((s) => <option key={s}>{s}</option>)}</select>
          <label htmlFor="i-del">Evidence that closes it</label><textarea id="i-del" name="deliverable" placeholder="The document or proof you expect. Claude checks submissions against this." />
          <div className="grid2">
            <div><label htmlFor="i-due">Due date</label><input id="i-due" type="date" name="due_date" /></div>
            <div><label htmlFor="i-pri">Priority</label><select id="i-pri" name="priority" defaultValue="Medium"><option>High</option><option>Medium</option><option>Low</option></select></div>
          </div>
          <div className="btns"><button className="pri" disabled={!investees.length}>Add item</button></div>
        </form>

        <div>
          <form action={createInvestee}>
            <h2>Add investee</h2>
            <label htmlFor="v-name">Name</label><input id="v-name" name="name" required />
            <div className="grid2">
              <div><label htmlFor="v-c">Country</label><input id="v-c" name="country" /></div>
              <div><label htmlFor="v-t">Type</label><select id="v-t" name="fi_type">{FI_TYPES.map((s) => <option key={s}>{s}</option>)}</select></div>
            </div>
            <label htmlFor="v-cat">E&amp;S risk category</label><select id="v-cat" name="category" defaultValue="FI-2 (medium risk)">{CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select>
            <div className="btns"><button className="pri">Add investee</button></div>
          </form>

          <form action={inviteUser} style={{ marginTop: 30 }}>
            <h2>Invite a colleague</h2>
            <p className="small muted">Another ESG manager at your fund, with full access.</p>
            <input type="hidden" name="role" value="manager" />
            <label htmlFor="m-email">Email</label><input id="m-email" name="email" type="email" required />
            <div className="btns"><button>Invite as manager</button></div>
          </form>
        </div>
      </div></section>
    </>
  );
}
