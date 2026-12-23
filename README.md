# Esapia (ESAP portal)

A web platform for impact debt funds to track Environmental and Social Action Plans (ESAPs) with their investees.

- **Investee portal**: each investee signs in with an email link, sees only its own ESAP items, uploads evidence per item and messages the fund.
- **AI pre-screen**: when evidence arrives, Claude reads the files (PDF, Word, text, images) and checks them against the item's acceptance criteria. It suggests "accept" or "request changes", lists what is shown and what is missing, and drafts the reply.
- **Manager review**: the ESG manager sees a review inbox, accepts or sends back with one click, and drafts reminders for overdue items.

Built with Next.js, Supabase (database, sign-in, private file storage with row level security) and the Claude API. Demo data is invented and based only on public standards (IFC Performance Standards, exclusion lists, Client Protection, 2X).

## Set-up (about 30 minutes, all in the browser)

### 1. Supabase
1. Create a free account at supabase.com and a **new project**. Choose region **EU (Frankfurt)** and save the database password somewhere safe.
2. Open **SQL Editor**, click **New query**, paste the whole of `supabase/schema.sql` and click **Run**.
3. Open **Authentication → URL Configuration** and set **Site URL** to your Vercel address (step 3), for example `https://esap-portal.vercel.app`. Add `https://esap-portal.vercel.app/**` under Redirect URLs.
4. Open **Project Settings → API keys** (or **API**). You need: the Project URL, the anon or publishable key, and the service_role or secret key.

### 2. Claude API key
1. Sign in at console.anthropic.com, add a payment method and set a **monthly spend limit** (for example 20 EUR).
2. Create an API key.

### 3. Vercel
1. Sign in at vercel.com with GitHub and **import** this repository.
2. Before deploying, open **Environment Variables** and add:
   - `NEXT_PUBLIC_SUPABASE_URL`: Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: anon / publishable key
   - `SUPABASE_SERVICE_ROLE_KEY`: service_role / secret key (keep this secret)
   - `ANTHROPIC_API_KEY`: the Claude API key
   - `OWNER_EMAIL`: your email. The first time you sign in with it, you become the fund's first ESG manager.
   - `FUND_NAME`: your fund's name (optional)
   - `NEXT_PUBLIC_SITE_URL`: the site address, once you know it
3. Click **Deploy**.

### 4. First use
1. Open the site and sign in with `OWNER_EMAIL`. You get a sign-in link by email.
2. Click **Load demo data**, or add your own investees and ESAP items.
3. Invite an investee user under **Investees and access**. They sign in on the same site with that email.

Supabase's built-in email sender is limited to a few sign-in emails per hour. For real use, add your own email sender under Authentication → Emails → SMTP.

## How security works
- Every table has row level security: managers see their own fund, investee users see only their own investee's items, files and messages.
- Files are in a private storage bucket. Links expire after one hour.
- The service role key and the Claude API key are only used on the server.

## Run it on your own computer (optional)
Install Node.js 20+, then `npm install`, copy `.env.example` to `.env.local`, fill it in, and run `npm run dev`.

## Public demo sandboxes

`/demo` gives every visitor a private sandbox fund with fictitious data, deleted after 24 hours.
AI spending in sandboxes is capped (real funds are never capped):

- `DEMO_AI_LIMIT`: Claude runs per sandbox (default 6)
- `DEMO_AI_DAILY_LIMIT`: Claude runs across all sandboxes per 24 hours (default 40)
- `DEMO_SANDBOXES_PER_HOUR`: new sandboxes per hour (default 30)
