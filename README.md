# Apply Radar

An open-source, mobile-first job application tracker with automatic email forwarding, status detection, 14-day follow-up reminders, and role-specific interview prep—built with Next.js, TypeScript, Tailwind CSS, PostgreSQL (Prisma), Auth.js, and Resend (with optional Cloudflare Email Worker support).

## Features

- **Automatic email forwarding:** Every user gets a unique personal alias (`name+id@your-domain`). Forwarded job confirmations, interview invites, offers, and rejections are parsed into tracked applications automatically, including in-app Gmail forwarding confirmation (code + link).
- **14-day follow-up reminders:** the app schedules a reminder for every `applied` role and cancels it as soon as the status changes. Reminder email goes only to an address its owner has confirmed.
- **Role-specific prep & rejection learning:** Fetches targeted books, videos, and guides for interviews and rejections.
- **Zero-cost self-hosting:** Runs on free tiers (**Vercel + any PostgreSQL + Resend**) with either a free subdomain (such as Dommate `*.net.rich`) or Resend's built-in `*.resend.app` address—no paid domain required.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in your database URL, `AUTH_SECRET`, Resend and other values.
3. Create the tables with `npm run db:push` (Prisma reads `.env`, so set `DATABASE_URL` there or in your shell).
4. Start the app with `npm run dev`.

### Environment values

| Variable | Set in | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Vercel and local | PostgreSQL connection string (Neon, Supabase, Railway and so on) |
| `AUTH_SECRET` | Vercel and local | Signs sessions and email confirmation links |
| `APP_BASE_URL` | Outside Vercel | Deployed address used in confirmation links |
| `SMTP_USER`, `SMTP_PASS` | Optional | Send mail through SMTP instead of Resend |
| `NEXT_PUBLIC_EMAIL_ALIAS_DOMAIN` | Vercel and local `.env.local` | Domain part of each user's inbound alias, e.g. `apply-radar.net.rich`, `<id>.resend.app`, or `jobs.yourdomain.com` |
| `RESEND_API_KEY` | Vercel and local `.env.local` | Sends follow-up reminders and fetches inbound email bodies from Resend Receiving API |
| `RESEND_WEBHOOK_SECRET` | Vercel | Svix signing secret (`whsec_...`) for `/api/webhooks/resend-inbound` (Option A) |
| `REMINDER_FROM_EMAIL` | Vercel | Verified sender address in Resend, e.g. `Apply Radar <reminders@apply-radar.net.rich>` |
| `CRON_SECRET` | Vercel (and Worker if used) | Authenticates daily calls to `/api/cron/followups` (Vercel Cron sends this automatically) |
| `WEBHOOK_SECRET` | Vercel and Cloudflare Worker (optional) | Only needed if using the Cloudflare Email Worker (Option B) |
| `YOUTUBE_API_KEY` | Vercel (optional) | Adds YouTube view counts to role-specific video ranking |

No sample application records are included. The dashboard shows only the signed-in user's records, and quick-add requires signing in.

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
3. Due reminders are sent to a verified address in `linked_emails` (confirmed by its owner) and marked sent only after Resend accepts the message.

## Main routes

- `/dashboard` — application tracker and follow-up overview
- `/dashboard/inbox` — connected reminder email and inbound application messages
- `/dashboard/applications` — edit or delete saved application details and update status
- `/dashboard/followups` — manage scheduled reminders
- `/dashboard/settings` — unique email alias and Gmail/Yahoo forwarding instructions
- `/dashboard/prep` — role-specific interview preparation and rejection learning resources
- `/login` — email/password sign-up and sign-in
- `/welcome` — first-use guide shown after sign-up

## Data access and validation

Data is read and written through Prisma, and every query is scoped to the signed-in user (Auth.js). The model is in `prisma/schema.prisma`; the `supabase/` folder is from an earlier version and is not used. Zod validates inbound email, forwarding verification, sign-up and quick-add input. Inbound email bodies are read to fill in the application and are not stored. Rate limits are held in memory, so on serverless hosting they apply per instance.

## License

MIT — see [LICENSE](LICENSE).
