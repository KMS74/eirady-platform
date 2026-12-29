# Eirady — Production Deployment Runbook (No Custom Domain)

This runbook covers deploying Eirady on the free/low-cost stack **without owning a custom domain**, using Vercel's default `*.vercel.app` URL and Render's default `*.onrender.com` URL:

| Layer | Provider | Endpoint |
|---|---|---|
| **Web (Next.js 16)** | Vercel | `https://<project>.vercel.app` (e.g. `https://eirady.vercel.app`) |
| **API (NestJS + BullMQ)** | Render (Docker via `render.yaml`) | `https://<service>.onrender.com` (e.g. `https://eirady-api.onrender.com`) |
| **PostgreSQL** | Neon (eu-central-1) | `DATABASE_URL` (pooled) for runtime, `DIRECT_URL` (direct) for migrations |
| **Redis (BullMQ)** | Upstash Redis (eu-central-1, TLS `rediss://`) | Eviction policy set to `noeviction` |
| **Object Storage (S3)** | Backblaze B2 (10 GB free, no card) | Private S3-compatible bucket (also works with Cloudflare R2) |
| **Transactional Email** | Gmail App Password / Brevo / Resend SMTP | Verified sender address (`CONTACT_RECIPIENT_EMAIL` for Contact Us inbox) |
| **Billing** | Paymob | Sandbox first, live after domain/KYC |
| **Monitoring** | Sentry (opt-in) + UptimeRobot | `/api/v1/health/live` (5-min keep-alive) & `/api/v1/health/ready` (60-min check) |

> **Why there is a Vercel rewrite proxy:** `vercel.app` and `onrender.com` are both on the Public Suffix List, so browsers treat them as unrelated sites and block cross-site `SameSite=Lax` auth cookies. `apps/web/next.config.mjs` rewrites `/api/v1/:path*` to `API_PROXY_TARGET` so the browser only talks to `https://<project>.vercel.app`. Render's `Set-Cookie` headers pass through as **first-party, host-only cookies** (`Secure; HttpOnly; SameSite=Lax`, no `Domain` attribute).

---

## 0. First-Time Provisioning Checklist

Run these steps in order:

1. **GitHub repository**: Push the deployment-ready branch to `main` (Render deploys from `main` after GitHub CI passes).
2. **Neon (PostgreSQL)** — region **AWS `eu-central-1` (Frankfurt)** to match Render `frankfurt`:
   - `DATABASE_URL`: **Pooled** connection string (`-pooler` host) + `?sslmode=require&connect_timeout=15` (timeout allows auto-suspended compute to wake).
   - `DIRECT_URL`: **Direct (non-pooler)** connection string + `?sslmode=require`.
   - **Never run `prisma db seed` against production** — it inserts demo data. SaaS plans are defined in code, so production needs no seed.
3. **Upstash Redis** — region **AWS `eu-central-1`**, TLS enabled:
   - Set eviction policy to **`noeviction`** (BullMQ loses jobs if keys are evicted).
   - Copy the `rediss://default:<password>@<host>:6379` URI as `REDIS_URL`.
4. **Backblaze B2 (S3-compatible, no credit card required)**:
   - Create a **Private** bucket (e.g. `eirady-attachments` or a globally unique variant).
   - Note the bucket's **Endpoint** (e.g. `s3.eu-central-003.backblazeb2.com`) and region (`eu-central-003`).
   - Under **Application Keys**, create a key scoped to that bucket only with **Read and Write** access.
   - Save `S3_ENDPOINT=https://<endpoint>`, `S3_REGION=<region>`, `S3_BUCKET=<bucket-name>`, `S3_ACCESS_KEY=<keyID>`, `S3_SECRET_KEY=<applicationKey>`.
   - *(Cloudflare R2 also works with the same `S3_*` variables using `S3_REGION=auto`, if you later link a card for unlimited egress.)*
5. **Brevo SMTP**:
   - Verify a single sender email address (e.g. your Gmail) under **Senders & IP**.
   - Generate an SMTP key. Set `MAIL_FROM="Eirady <your-verified-sender>"`.
   - Optional local verification: `pnpm --filter @eirady/api mail:test`.
6. **Paymob (start with Sandbox/Test keys)**:
   - Collect `PAYMOB_SECRET_KEY`, `PAYMOB_PUBLIC_KEY`, `PAYMOB_HMAC_SECRET`, and comma-separated `PAYMOB_INTEGRATION_IDS`.
7. **Vercel (create project first so you know your final `*.vercel.app` URL)**:
   - Import the repo, set **Root Directory** to `apps/web`, and choose your project name (e.g. `eirady`).
   - Disable Preview Deployments (or enable Deployment Protection) so previews don't hit production data.
   - Note your URL (e.g. `https://eirady.vercel.app`). The first build may wait until env vars are added in step 9.
8. **Render (Blueprints)**:
   - Dashboard → **New → Blueprint** → select the GitHub repo (reads `render.yaml`).
   - Fill every `sync: false` variable using the matrix below (including the Vercel URL from step 7).
   - `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are auto-generated.
   - Confirm first deploy logs show `[entrypoint] Running Prisma migrations...` and both BullMQ workers starting cleanly.
9. **Finish Vercel env vars & redeploy**:
   - Set `API_PROXY_TARGET=https://<service>.onrender.com` and `NEXT_PUBLIC_API_URL=/api/v1`.
   - Trigger a production redeploy so the rewrite rule compiles.
10. **Paymob callback URLs** (Sandbox first, repeat for each integration ID):
    - **Transaction Processed Callback (Webhook)**: `https://<service>.onrender.com/api/v1/billing/webhooks/paymob`
    - **Transaction Response Callback (Redirect)**: `https://<project>.vercel.app/billing/return`
11. **UptimeRobot & Sentry**:
    - Monitor A (required keep-alive on Free): `https://<service>.onrender.com/api/v1/health/live` every **5 minutes**.
    - Monitor B (dependency alerts): `https://<service>.onrender.com/api/v1/health/ready` every **60 minutes**.
    - Optional: set `SENTRY_DSN` on Render and `NEXT_PUBLIC_SENTRY_DSN` on Vercel.
12. **Run the post-deploy smoke test**:
    ```bash
    pnpm --filter @eirady/api smoke -- --api https://<service>.onrender.com --web https://<project>.vercel.app
    ```
    Optionally pass `SMOKE_EMAIL` and `SMOKE_PASSWORD` to verify cookie attributes (`HttpOnly; Secure; SameSite=Lax`, no `Domain`).

---

## 1. Environment Variable Matrix

### Backend (`apps/api` on Render)

| Variable | Example / Requirement |
|---|---|
| `NODE_ENV` | `production` (enables strict startup fail-fast validation) |
| `PORT` / `API_PORT` | `4000` |
| `NODE_OPTIONS` | `--max-old-space-size=384` (fits Render Free 512 MB RAM) |
| `RUN_MIGRATIONS_ON_BOOT` | `true` on Free; set `false` on Starter+ with `preDeployCommand` |
| `TRUST_PROXY_HOPS` | `2` (Vercel edge + Render edge; verify `audit_log.ipAddress` after deploy) |
| `DATABASE_URL` | Neon pooled URL (`-pooler` host, `?sslmode=require&connect_timeout=15`) |
| `DIRECT_URL` | Neon direct URL (non-pooler host, `?sslmode=require`) — required in production |
| `REDIS_URL` | Upstash TLS URI (`rediss://default:...@...upstash.io:6379`) |
| `ENABLE_NOTIFICATIONS_WORKER` | `true` |
| `CORS_ORIGIN` | `https://<project>.vercel.app` |
| `APP_PUBLIC_URL` | `https://<project>.vercel.app` (used in email links & Paymob redirect) |
| `API_PUBLIC_URL` | `https://<service>.onrender.com` (used in Paymob webhook URL) |
| `COOKIE_DOMAIN` | **Omit / leave empty** (public suffixes `vercel.app` and `onrender.com` are rejected by validation) |
| `JWT_ACCESS_SECRET` | Auto-generated by Render (64+ char secret) |
| `JWT_REFRESH_SECRET` | Auto-generated by Render (different 64+ char secret) |
| `S3_ENDPOINT` | Backblaze B2: `https://s3.<region>.backblazeb2.com` (or R2 endpoint) |
| `S3_REGION` | Backblaze B2: `<region>` (e.g. `eu-central-003`); R2: `auto` |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | Backblaze B2 `keyID` & `applicationKey` (or R2 API token) |
| `S3_BUCKET` | Exact private bucket name (e.g. `eirady-attachments`) |
| `S3_FORCE_PATH_STYLE` | `true` |
| `BILLING_PROVIDER` | `paymob` (`mock` is blocked in production) |
| `PAYMOB_BASE_URL` | `https://accept.paymob.com` |
| `PAYMOB_SECRET_KEY` | Paymob Intention API key (sandbox first) |
| `PAYMOB_PUBLIC_KEY` | Paymob public key |
| `PAYMOB_HMAC_SECRET` | Paymob transaction callback HMAC secret |
| `PAYMOB_INTEGRATION_IDS` | Comma-separated numeric IDs (Card, Wallet, Fawry) |
| `MAIL_PROVIDER` | `smtp` (`mock` is blocked in production) |
| `MAIL_FROM` | `Eirady <your-verified-sender@gmail.com>` |
| `CONTACT_RECIPIENT_EMAIL` | *(Recommended)* Destination inbox for `/contact` inquiries and sandbox trial extension founder notifications (falls back to `MAIL_FROM`) |
| `SMTP_HOST` / `SMTP_PORT` | Gmail: `smtp.gmail.com` / `465` (`SMTP_SECURE=true`); Brevo: `smtp-relay.brevo.com` / `587` (`SMTP_SECURE=false`); Resend: `smtp.resend.com` / `465` (`SMTP_SECURE=true`) |
| `SMTP_USER` / `SMTP_PASS` | SMTP username & App Password / API key |
| `BILLING_MODE` / `TRIAL_DAYS_OVERRIDE` | *(Optional)* `'sandbox' \| 'live'` and trial length override during early-access pilot |
| `SENTRY_DSN` | *(Optional)* Sentry NestJS project DSN |

### Frontend (`apps/web` on Vercel)

| Variable | Example |
|---|---|
| `NEXT_PUBLIC_API_URL` | `/api/v1` (relative URL hits the Vercel rewrite proxy) |
| `API_PROXY_TARGET` | `https://<service>.onrender.com` |
| `NEXT_PUBLIC_APP_URL` | `https://<project>.vercel.app` (used in `/sitemap.xml` and `/robots.txt`) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | *(Optional)* Direct support email card on `/contact` and Organization SEO `contactPoint` metadata |
| `NEXT_PUBLIC_SUPPORT_WHATSAPP` | *(Optional)* Direct WhatsApp link/number on `/contact` |
| `NEXT_PUBLIC_SENTRY_DSN` | *(Optional)* Sentry Next.js project DSN |

---

## 2. Health Checks & Free-Tier Constraints

- **Render Health Check Path**: `/api/v1/health/live` (fast liveness check, no DB/Redis queries).
- **UptimeRobot Monitor A (5 min)**: `/api/v1/health/live` — keeps Render Free awake so BullMQ daily cron jobs (`06:30` Africa/Cairo subscription lifecycle + alerts) actually execute, without burning Neon compute hours or Upstash commands.
- **UptimeRobot Monitor B (60 min)**: `/api/v1/health/ready` — verifies PostgreSQL, Redis, and S3/B2 connectivity with email alerts.
- **Free-tier limits to monitor after week 1** (check providers' current quotas):
  - **Render Free**: sleeps after 15 min idle; 750 free instance-hours/month; 512 MB RAM; cold start ~30–60 s.
  - **Neon Free**: compute hours/month — keep-alive must hit `/health/live`, not `/health/ready`.
  - **Upstash Free**: daily/monthly command limit — watch BullMQ polling (`drainDelay: 30`, `stalledInterval: 300s`).
  - **Backblaze B2 Free**: 10 GB storage, 1 GB/day download egress (keep bucket **private**).
  - **Vercel Rewrite Proxy**: 120 s initial response timeout. Test a 9 MB attachment upload after deploy; if the proxy caps uploads below 10 MB, reduce `MAX_ATTACHMENT_SIZE_BYTES` to 4 MB.
  - **Brevo single sender (no domain)**: emails may land in spam until a custom domain with SPF/DKIM/DMARC is authenticated.

---

## 3. Upgrading to Render Starter ($7/mo)

When serving paying landlords:
1. Change `plan: free` to `plan: starter` in `render.yaml`.
2. Set `RUN_MIGRATIONS_ON_BOOT` to `"false"`.
3. Uncomment `preDeployCommand: ./node_modules/.bin/prisma migrate deploy`.
4. Commit and push — migrations now run once before the new container swaps in, and UptimeRobot is no longer needed for keep-alive.

---

## 4. Adding a Custom Domain Later

When you buy `eirady.com`:
1. Add `app.eirady.com` on Vercel and `api.eirady.com` on Render (CNAME records, DNS-only while issuing TLS).
2. **Option A (simplest):** Keep the Vercel rewrite proxy (`NEXT_PUBLIC_API_URL=/api/v1`, no `COOKIE_DOMAIN`). Update `CORS_ORIGIN` and `APP_PUBLIC_URL` to `https://app.eirady.com`.
3. **Option B (direct API):** Point `NEXT_PUBLIC_API_URL` to `https://api.eirady.com/api/v1`, remove `API_PROXY_TARGET`, set `COOKIE_DOMAIN=.eirady.com`, and lower `TRUST_PROXY_HOPS` to `1`.
4. Authenticate `eirady.com` in Brevo (SPF, DKIM, DMARC) and switch `MAIL_FROM` to `Eirady <no-reply@eirady.com>`.
5. Update Paymob webhook/redirect URLs and complete live KYC activation.

---

## 5. Rollback Procedure

1. **Application Rollback**:
   - **Vercel**: Deployments → select previous green deployment → **Promote to Production**.
   - **Render**: Deploys → select previous release → **Rollback to this deploy**.
2. **Database Migrations**:
   - All Prisma migrations are additive where possible. Never run `prisma migrate reset` in production.
   - Before major schema changes, take a Neon branch snapshot so you can point-in-time recover in seconds.

---

## 6. Alternative: Deploying `apps/api` on Vercel Serverless (Zero Credit Card)

If you don't have an international credit/debit card for Render, you can host **both** `apps/web` and `apps/api` as two separate Vercel projects from the same pnpm monorepo (`$0/mo`, no card, never expires):

1. **Create a second Vercel project (`eirady-api`)** from the same GitHub repository:
   - **Framework Preset:** `Other`
   - **Root Directory:** `apps/api`
   - **Build Command (Override ON):**
     ```bash
     cd ../.. && pnpm --filter @eirady/shared build && pnpm --filter @eirady/api prisma:generate && pnpm --filter @eirady/api prisma:deploy && pnpm --filter @eirady/api build
     ```
2. **Environment variables on `eirady-api` (Production):**
   - `NODE_ENV=production`
   - `ENABLE_NOTIFICATIONS_WORKER=false` *(disables BullMQ/Redis cleanly; emails fall back to direct SMTP)*
   - `TRUST_PROXY_HOPS=2`
   - `DATABASE_URL` (Neon pooled + `&connect_timeout=15`) & `DIRECT_URL` (Neon direct)
   - `CORS_ORIGIN=https://<web-project>.vercel.app`, `APP_PUBLIC_URL=https://<web-project>.vercel.app`, `API_PUBLIC_URL=https://<api-project>.vercel.app`
   - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
   - `CRON_SECRET` (random 32+ char hex — automatically sent by Vercel Cron to `/api/v1/internal/cron/daily` at `04:30 UTC` daily via `apps/api/vercel.json`)
   - Backblaze B2 `S3_*`, SMTP (`MAIL_PROVIDER=smtp`, `MAIL_FROM`, `CONTACT_RECIPIENT_EMAIL`, `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_SECURE=true`, `SMTP_USER`, `SMTP_PASS` — or Resend/Brevo), and Paymob `PAYMOB_*` variables.
   - Omit `COOKIE_DOMAIN`.
3. **Update the web project (`eirady`)** on Vercel:
   - Set `API_PROXY_TARGET=https://<api-project>.vercel.app` and `NEXT_PUBLIC_API_URL=/api/v1`, then redeploy.
4. **Update Paymob Webhook URL** to `https://<api-project>.vercel.app/api/v1/billing/webhooks/paymob`.
5. **Known Hobby limit:** Vercel Serverless Functions cap request bodies at **4.5 MB** (attachments ≤ 4 MB upload cleanly; larger files return `413` until moved to direct presigned uploads or a container host).

