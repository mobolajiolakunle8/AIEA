# Deploying AIEA to Vercel

Artificial Intelligence Excellence Academy (AIEA) is a Next.js 16 (App Router)
application with a PostgreSQL database accessed through Drizzle ORM. This guide
covers a complete production deployment.

---

## 1. Prerequisites

| Requirement | Notes |
| --- | --- |
| Vercel account | Hobby plan works; Pro is recommended for `maxDuration` above 60s |
| PostgreSQL database | Vercel Postgres, Neon, Supabase or Railway. Must support SSL |
| Domain (optional) | e.g. `aiea.academy`, configured under Vercel → Domains |
| Node.js 20+ | For running scripts locally |

Browser tests additionally need `npx playwright install chromium`.

---

## 2. Create the database

1. Provision a PostgreSQL 15+ instance.
2. Copy the **pooled** connection string (serverless-friendly).
3. Ensure it ends with `?sslmode=require` (or your provider's equivalent).

Push the schema (creates all 26 tables):

```bash
DATABASE_URL="postgresql://…" npx drizzle-kit push
```

The first request to the app seeds sample content automatically (faculties,
programmes, lessons, tutors, certificate template, editable website copy). You
can also trigger it manually:

```bash
curl https://your-domain.com/api/health
```

`/api/health` returns `{"ok":true}` and performs the idempotent seed, so it also
works as an uptime check.

---

## 3. Import the repository into Vercel

1. Push the project to GitHub/GitLab/Bitbucket.
2. In Vercel: **Add New → Project → Import** the repository.
3. Framework preset: **Next.js** (auto-detected).
4. Build command: `npm run build` · Install command: `npm install`
5. **Do not deploy yet** — add the environment variables first (step 4).

`vercel.json` already sets the Frankfurt region (`fra1`), API `maxDuration` of
60 seconds, and an hourly cron for `/api/cron/reminders`.

---

## 4. Environment variables

Add these under **Project → Settings → Environment Variables**. Apply them to
Production, Preview and Development as appropriate. `.env.example` documents
every variable; copy it as your checklist.

### Required

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (with SSL) |
| `SESSION_SECRET` | Random secret ≥ 24 chars. Sign cookies, OTP and media tokens. `openssl rand -base64 48` |
| `NEXT_PUBLIC_SITE_URL` | Public URL, e.g. `https://aiea.academy`. Used in emails, QR codes and verification links |
| `EMAIL_SANDBOX_PREVIEW` | **Set to `false` in production.** `true` returns one-time codes in API responses for testing |

### Recommended

| Variable | Description |
| --- | --- |
| `RESEND_API_KEY` | Enables real email delivery for verification codes, password resets, grading notices and live-class reminders |
| `RESEND_FROM` | Verified sender, e.g. `AIEA Academy <no-reply@aiea.academy>` |
| `CRON_SECRET` | Bearer token protecting `/api/cron/reminders`. `openssl rand -hex 32` |

### Optional integrations

| Variables | Enables |
| --- | --- |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Object storage for lesson files and submissions (50 MB per file, pre-signed downloads) |
| `MUX_SIGNING_KEY_ID`, `MUX_PRIVATE_KEY` | Signed adaptive HLS video streaming |
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`, `NEXT_PUBLIC_LIVEKIT_ENABLED` | Embedded live classrooms with attendance tracking |
| `OPENAI_API_KEY` | LLM-assisted support assistant over the grounded knowledge base |
| `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` | Development-only demo flag. Leave unset in production |

### Generate secrets

```bash
openssl rand -base64 48   # SESSION_SECRET
openssl rand -hex 32      # CRON_SECRET
```

---

## 5. Deploy

1. Click **Deploy**. The first build runs `next build`.
2. Visit your domain — the home page should load.
3. Confirm health: `GET /api/health` → `{"ok":true}`.
4. Sign in as the administrator and immediately change the seeded password.

### Seeded administrator credentials

| Field | Value |
| --- | --- |
| Email | `admin@aiea.academy` |
| Password | `AieaAdmin2026!` |

> **Change this password immediately.** Use `/settings → Change password`, and
> consider rotating the email address in the database after the first sign-in.

---

## 6. Post-deployment checklist

- [ ] `EMAIL_SANDBOX_PREVIEW=false` and `RESEND_API_KEY` set
- [ ] `SESSION_SECRET` is a fresh random value (not the example)
- [ ] Administrator password changed at `/settings`
- [ ] `NEXT_PUBLIC_SITE_URL` matches the live domain (QR codes depend on it)
- [ ] `CRON_SECRET` set; Vercel cron appears under Project → Cron Jobs
- [ ] Uploads working: Admin → Instructor Portal → Curriculum → attach a file
- [ ] Certificate PDF downloads from a verification page as **A4 landscape**
- [ ] Tutors assigned to every programme under `/admin/content`
- [ ] Website copy reviewed under `/admin/content → Website Content`
- [ ] Custom domain + HTTPS active

---

## 7. Database migrations

Schema changes are managed with Drizzle. From your machine:

```bash
# Apply the current schema to the hosted database
DATABASE_URL="postgresql://…" npx drizzle-kit push

# Or generate SQL migration files for review
npx drizzle-kit generate
```

Run this locally against production **before** deploying code that depends on
the new columns or tables.

---

## 8. Scheduled jobs

`vercel.json` registers an hourly cron calling `/api/cron/reminders`, which
notifies enrolled learners 24 hours before a live class. Each session is
reminded once. Vercel sends the request with
`Authorization: Bearer $CRON_SECRET`.

To run it manually:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-domain.com/api/cron/reminders
```

Administrators can also trigger it from `/admin/ops → Audit, Email & Jobs`.

---

## 9. Local development

```bash
cp .env.example .env.local     # then fill in DATABASE_URL and SESSION_SECRET
npm install
npx drizzle-kit push           # create tables
npm run dev                    # http://localhost:3000
```

Quality gates:

```bash
npm run typecheck              # tsc --noEmit
npm run build                  # production build
npx vitest run                 # unit tests
npx playwright install chromium
BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e
```

---

## 10. Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `DATABASE_URL is required` at build or runtime | Variable missing from the Vercel environment. Re-deploy after adding it |
| Registration cannot be completed in production | `RESEND_API_KEY` missing while `EMAIL_SANDBOX_PREVIEW=false`. Add the key or temporarily enable the preview |
| Uploads fail with a size error | No object storage configured → 10 MB per-file database cap. Configure S3/R2 |
| Video shows the studio fallback | Mux playback ID missing on the lesson, or `MUX_*` variables unset |
| Live room says "not connected" | `LIVEKIT_*` unset or `NEXT_PUBLIC_LIVEKIT_ENABLED` not `true` (requires rebuild) |
| Certificate QR points at `localhost` | Set `NEXT_PUBLIC_SITE_URL` to the production domain and redeploy |
| Cron returns 401 | `CRON_SECRET` missing or not matched by the caller |

---

## 11. Architecture notes

- **Runtime**: Node.js serverless functions (required by `sharp`, `pdf-lib` and `crypto`). Do not switch API routes to the Edge runtime.
- **Auth**: HMAC-signed HTTP-only cookies. Password changes rotate `users.session_version` and invalidate older sessions.
- **Rate limiting**: in-memory sliding windows per instance. For multi-instance production, move to Upstash Redis.
- **Media**: uploads are compressed server-side (`sharp` for images, `pdf-lib` for PDFs, `ffmpeg` for video when present). Vercel functions do not ship `ffmpeg`; configure Mux for video instead.
- **Certificates**: single-page A4 **landscape** PDFs with embedded QR code and the founder's signature.
