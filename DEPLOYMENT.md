# Eirady — Production Deployment Runbook

This runbook covers deploying Eirady on the recommended low-cost production stack:

| Layer | Provider | Subdomain / Endpoint |
|---|---|---|
| **Web (Next.js 15)** | Vercel | `https://app.eirady.com` (and `https://eirady.com`) |
| **API (NestJS + BullMQ)** | Render (via `render.yaml`) | `https://api.eirady.com` |
| **PostgreSQL** | Neon | Pooled URL for runtime, Direct URL for migrations |
| **Redis (BullMQ)** | Upstash Redis (TLS `rediss://`) | BullMQ tuned (`drainDelay: 30`, `stalledInterval: 300s`) |
| **Object Storage (S3)** | Cloudflare R2 (10 GB free) | Private bucket `eirady-attachments` |
| **Transactional Email** | Brevo SMTP (300/day free) | `no-reply@eirady.com` (SPF/DKIM/DMARC verified) |
| **Support Inbox** | Zoho Mail Free / Cloudflare Email Routing | `support@eirady.com` |
| **Monitoring** | Sentry (opt-in) + UptimeRobot | `/api/v1/health/live` & `/api/v1/health/ready` |

---

## 1. Domain & DNS Configuration

Use Cloudflare DNS (free) for your domain (`eirady.com`):

1. **Web (`app.eirady.com`)**: `CNAME` → `cname.vercel-dns.com` (DNS only / gray cloud while Vercel issues SSL).
2. **API (`api.eirady.com`)**: `CNAME` → `<your-service>.onrender.com`.
3. **Cookie Sharing**: Because `app.eirady.com` and `api.eirady.com` share the same registrable site (`eirady.com`), setting `COOKIE_DOMAIN=.eirady.com` with `SameSite=Lax` + `Secure` + `HttpOnly` allows session cookies to work cleanly without third-party cookie restrictions.
4. **Email Authentication (Brevo + Zoho/Cloudflare)**:
   - Add Brevo's SPF include (`include:spf.brevo.com`), DKIM TXT records, and DMARC (`v=DMARC1; p=quarantine; rua=mailto:support@eirady.com`).
   - Verify `no-reply@eirady.com` as a sender in Brevo.

---

## 2. Environment Variable Matrix

### Backend (`apps/api` on Render)

| Variable | Example / Requirement |
|---|---|
| `NODE_ENV` | `production` (enables strict startup fail-fast validation) |
| `API_PORT` | `4000` |
| `DATABASE_URL` | Neon pooled connection string (`?sslmode=require`) |
| `REDIS_URL` | Upstash TLS URI (`rediss://default:...@...upstash.io:6379`) |
| `ENABLE_NOTIFICATIONS_WORKER` | `true` |
| `CORS_ORIGIN` | `https://app.eirady.com` |
| `APP_PUBLIC_URL` | `https://app.eirady.com` |
| `API_PUBLIC_URL` | `https://api.eirady.com` |
| `COOKIE_DOMAIN` | `.eirady.com` |
| `JWT_ACCESS_SECRET` | Random 64-char hex secret |
| `JWT_REFRESH_SECRET` | Different random 64-char hex secret |
| `S3_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
| `S3_REGION` | `auto` |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY` | Cloudflare R2 API token (Object Read & Write on bucket) |
| `S3_BUCKET` | `eirady-attachments` |
| `S3_FORCE_PATH_STYLE` | `true` |
| `BILLING_PROVIDER` | `paymob` (note: `mock` is blocked in `NODE_ENV=production`) |
| `PAYMOB_BASE_URL` | `https://accept.paymob.com` |
| `PAYMOB_SECRET_KEY` | Paymob Intention API live secret key |
| `PAYMOB_PUBLIC_KEY` | Paymob live public key |
| `PAYMOB_HMAC_SECRET` | Paymob transaction callback HMAC secret |
| `PAYMOB_INTEGRATION_IDS` | Comma-separated numeric IDs (Card, Wallet, Fawry) |
| `MAIL_PROVIDER` | `smtp` (`mock` is blocked in `NODE_ENV=production`) |
| `MAIL_FROM` | `Eirady <no-reply@eirady.com>` |
| `SMTP_HOST` / `SMTP_PORT` | `smtp-relay.brevo.com` / `587` (`SMTP_SECURE=false`) |
| `SMTP_USER` / `SMTP_PASS` | Brevo SMTP login & SMTP key |
| `SENTRY_DSN` | *(Optional)* Sentry NestJS project DSN |

### Frontend (`apps/web` on Vercel)

| Variable | Example |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.eirady.com/api/v1` |
| `NEXT_PUBLIC_SENTRY_DSN` | *(Optional)* Sentry Next.js project DSN |

> **Vercel Root Directory**: Set Root Directory to `apps/web` (Vercel automatically detects pnpm monorepo workspaces).

---

## 3. Paymob Webhook & Callback Registration

In the **Paymob Dashboard → Developers → Payment Integrations** (for each integration ID: Card, Wallet, Fawry):

1. **Transaction Processed Callback (Webhook URL)**:
   `https://api.eirady.com/api/v1/billing/webhooks/paymob`
2. **Transaction Response Callback (Redirect URL)**:
   `https://app.eirady.com/billing/return`

Verify HMAC signature verification by completing a small EGP test payment in Paymob Test/Sandbox mode first, confirming:
- `BillingWebhookEvent` row is recorded with `hmacValid = true`
- Invoice transitions to `PAID`
- Subscription moves to `ACTIVE`
- Payment receipt email arrives in inbox

---

## 4. Health Checks & Keep-Alive

- **Render Health Check Path**: `/api/v1/health/live` (fast process liveness check)
- **External Monitoring (UptimeRobot — free 5-min checks)**:
  - Point monitor to `https://api.eirady.com/api/v1/health/ready` (verifies PostgreSQL, Redis, and R2 connectivity; also keeps Render Free instances warm during active hours—upgrade to Render Starter $7/mo when serving paying landlords).

---

## 5. Rollback Procedure

1. **Application Rollback**:
   - **Vercel**: Deployments → select previous green deployment → **Promote to Production**.
   - **Render**: Deploys → select previous release → **Rollback to this deploy**.
2. **Database Migrations**:
   - All Prisma migrations are additive where possible. Never run `prisma migrate reset` in production.
   - Before major schema changes, take a Neon branch snapshot so you can point-in-time recover in seconds.
