# Apply Radar

An open-source, mobile-first job application tracker with automatic email forwarding, status detection, 14-day follow-up reminders, and role-specific interview prep—built with Next.js, TypeScript, Tailwind CSS, Supabase, and Resend (with optional Cloudflare Email Worker support).

## Features

- **Automatic email forwarding:** Every user gets a unique personal alias (`name+id@your-domain`). Forwarded job confirmations, interview invites, offers, and rejections are parsed into tracked applications automatically, including in-app Gmail forwarding confirmation (code + link).
- **14-day follow-up reminders:** PostgreSQL automatically schedules a reminder for every `applied` role and cancels it as soon as the status changes.
- **Role-specific prep & rejection learning:** Fetches targeted books, videos, and guides for interviews and rejections.
- **Zero-cost self-hosting:** Runs on free tiers (**Vercel + Supabase + Resend**) with either a free subdomain (such as Dommate `*.net.rich`) or Resend's built-in `*.resend.app` address—no paid domain required.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in your Supabase, Resend, and secret values.
3. For a new Supabase project, run `supabase/schema.sql` once in the SQL editor. For an existing project, run every migration in `supabase/migrations/` in date order, including `20261019_workflow_defaults.sql`.
4. Set Supabase Auth's **Site URL** and **Redirect URLs** to your deployed app origin and its `/welcome` route.
5. Start the app with `npm run dev`.

### Environment values

| Variable | Set in | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel and local `.env.local` | Browser sign-in and user-owned database access |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel and local `.env.local` | Server-only inbound email and reminder database access; never expose to the browser |
| `NEXT_PUBLIC_EMAIL_ALIAS_DOMAIN` | Vercel and local `.env.local` | Domain part of each user's inbound alias, e.g. `apply-radar.net.rich`, `<id>.resend.app`, or `jobs.yourdomain.com` |
| `RESEND_API_KEY` | Vercel and local `.env.local` | Sends follow-up reminders and fetches inbound email bodies from Resend Receiving API |
| `RESEND_WEBHOOK_SECRET` | Vercel | Svix signing secret (`whsec_...`) for `/api/webhooks/resend-inbound` (Option A) |
| `REMINDER_FROM_EMAIL` | Vercel | Verified sender address in Resend, e.g. `Apply Radar <reminders@apply-radar.net.rich>` |
| `CRON_SECRET` | Vercel (and Worker if used) | Authenticates daily calls to `/api/cron/followups` (Vercel Cron sends this automatically) |
| `WEBHOOK_SECRET` | Vercel and Cloudflare Worker (optional) | Only needed if using the Cloudflare Email Worker (Option B) |
| `YOUTUBE_API_KEY` | Vercel (optional) | Adds YouTube view counts to role-specific video ranking |

No sample application records are included. The dashboard reads signed-in users' records from Supabase, and quick-add requires an authenticated Supabase session.

## Automatic email forwarding setup

Apply Radar supports **two** inbound email providers so anyone can self-host it with or without a paid domain:

### Option A (Recommended — Free, works with Dommate `*.net.rich` or zero domain): Resend Inbound

Use this when you do not own a paid domain or when using a free DNS subdomain like `apply-radar.net.rich` from Dommate (which Cloudflare Free does not accept as a root zone).

1. **Choose your receiving domain in Resend:**
   - **With a free Dommate domain (e.g. `apply-radar.net.rich`):** Add `apply-radar.net.rich` in **Resend → Domains**, enable **Receiving**, and copy Resend's `MX`, `SPF`, and `DKIM` records into your Dommate DNS panel.
   - **With zero domain at all:** Enable **Receiving** in Resend and use your auto-assigned `<id>.resend.app` address.
2. **Set `NEXT_PUBLIC_EMAIL_ALIAS_DOMAIN`** in Vercel (and `.env.local`) to that exact domain (`apply-radar.net.rich` or `<id>.resend.app`).
3. **Create the webhook in Resend → Webhooks:**
   - **Endpoint URL:** `https://<your-deployed-app>/api/webhooks/resend-inbound`
   - **Event:** `email.received`
   - Copy the generated signing secret (`whsec_...`) and set it as `RESEND_WEBHOOK_SECRET` in Vercel.
4. **Test automatic forwarding:** Sign up in Apply Radar, open `/dashboard/settings`, copy your personal alias, and add it under **Gmail → Settings → Forwarding and POP/IMAP**. Gmail's confirmation code and link will appear automatically on `/dashboard/settings`.

### Option B (Optional): Cloudflare Email Routing + Worker

If you already manage a registered domain on Cloudflare:

1. Enable **Cloudflare Email Routing** for a subdomain such as `jobs.yourdomain.com` and route its catch-all address to the Worker in `worker/index.ts`.
2. Set `NEXT_PUBLIC_EMAIL_ALIAS_DOMAIN` to `jobs.yourdomain.com`.
3. Set `APP_BASE_URL` in `worker/wrangler.toml` to your deployed app origin, add `WEBHOOK_SECRET` and `CRON_SECRET` as Worker secrets (`npx wrangler secret put ...`), and deploy with Wrangler.
4. The Worker forwards messages to `/api/webhooks/inbound-email`, Google forwarding confirmations to `/api/webhooks/verify-forwarding`, and daily follow-up checks to `/api/cron/followups`.

## Reminder delivery

1. Verify your sending domain in Resend (for Dommate, add Resend's DKIM/SPF TXT records on `apply-radar.net.rich`) and configure `RESEND_API_KEY`, `REMINDER_FROM_EMAIL`, and `CRON_SECRET` in Vercel.
2. `vercel.json` schedules a daily Vercel Cron job (`0 9 * * *`) against `/api/cron/followups`. Vercel automatically attaches `Authorization: Bearer <CRON_SECRET>`.
3. Due reminders are sent to a verified address in `linked_emails` and marked sent only after Resend accepts the message.

## Main routes

- `/dashboard` — application tracker and follow-up overview
- `/dashboard/inbox` — connected reminder email and inbound application messages
- `/dashboard/applications` — edit or delete saved application details and update status
- `/dashboard/followups` — manage scheduled reminders
- `/dashboard/settings` — unique email alias and Gmail/Yahoo forwarding instructions
- `/dashboard/prep` — role-specific interview preparation and rejection learning resources
- `/login` — Supabase email/password sign-up and sign-in
- `/welcome` — first-use guide shown after sign-up

## Data access and validation

The app uses the Supabase client and PostgreSQL Row Level Security directly (no Prisma). The database model is defined in `supabase/schema.sql`. Zod validates inbound email, forwarding verification, auth, and quick-add inputs.

## License

MIT — see [LICENSE](LICENSE).
