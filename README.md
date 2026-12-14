# ReachInbox — Email Scheduler

A full-stack email scheduling demo built with Express, TypeScript, BullMQ, Redis, PostgreSQL, Elasticsearch, Ethereal SMTP and React/Vite.

## Architecture
- API persists each recipient email in PostgreSQL before enqueueing a BullMQ delayed job.
- Jobs use stable IDs derived from email record IDs. PostgreSQL status transitions and a unique idempotency key prevent duplicate scheduling.
- BullMQ/Redis persists delayed jobs across worker restarts. The worker re-checks the database before sending.
- A Redis Lua script atomically reserves sender/hour capacity across workers. A full window re-delays the job to the next UTC hour; no cron is used.
- BullMQ worker concurrency and minimum inter-send delay are configurable. A shared Redis token bucket enforces the global per-sender hourly cap.
- Elasticsearch indexes email records for search. PostgreSQL remains the source of truth.
- Slack OAuth is tenant-scoped; on the first rate-limit hit in a sender/hour window, a Slack message is sent if connected.
- Google OAuth authenticates dashboard users. The demo uses a single configured Google OAuth client; production should add tenant membership and CSRF/session hardening.

## Run locally
1. Copy `.env.example` to `.env` and fill Google OAuth, Slack OAuth, and session secrets.
2. `docker compose up -d` starts PostgreSQL, Redis and Elasticsearch.
3. `npm install`
4. `npm run db:migrate`
5. `npm run dev` starts API and worker; `npm run dev:web` starts the dashboard.
6. Create Ethereal credentials at https://ethereal.email/create and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.

## Configuration
- `WORKER_CONCURRENCY=5`
- `MIN_SEND_INTERVAL_MS=2000` (minimum spacing per sender)
- `MAX_EMAILS_PER_HOUR_PER_SENDER=100` (atomic Redis-backed quota)
- `SESSION_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_REDIRECT_URI`
- `ELASTICSEARCH_URL`, `DATABASE_URL`, `REDIS_URL`

## API
- `GET /auth/google`, `GET /auth/google/callback`, `POST /auth/logout`, `GET /api/me`
- `POST /api/emails/schedule` (JSON: subject, body, startAt, delayMs, hourlyLimit, recipients[])
- `GET /api/emails?status=scheduled|sent|failed`
- `GET /api/emails/search?q=...`
- `GET /admin/queues` (Bull Board; authenticated in production)
- `GET /auth/slack`, `GET /auth/slack/callback`, `POST /auth/slack/disconnect`

## Load and delivery semantics
A thousand simultaneous schedules are stored in bulk and become independent delayed jobs; workers claim jobs at configured concurrency. Redis serializes per-sender quota reservations. Once the hourly quota is exhausted, jobs are delayed to the next UTC hour, preserving the queue's stable insertion order as far as BullMQ permits. The per-sender send-spacing key prevents parallel workers from violating the minimum interval.

SMTP is not exactly-once capable: a process can crash after the SMTP server accepts a message but before PostgreSQL records success. The implementation uses deterministic job IDs, DB state checks and an explicit `sending` lease to minimize duplicates, but true exactly-once delivery requires provider-side idempotency or reconciliation. This limitation is documented rather than hidden.

## Notes
Ethereal captures messages and provides preview URLs; it does not deliver to real recipients. OAuth credentials and callback URLs must be configured in the provider consoles. For Slack, enable the `incoming-webhook` OAuth scope and set the callback to `SLACK_REDIRECT_URI`; the dashboard supports connect and disconnect. For Google, add the configured callback URL to an OAuth web client and enable the Google identity scopes. Never commit `.env`.

## Known limitations before production
- The repository is scaffolded for the assignment and still needs a local dependency install, typecheck, browser QA against the supplied Figma, and a real OAuth/Ethereal/Slack credential demo.
- SMTP cannot provide strict exactly-once delivery by itself. A crash after provider acceptance but before the database success write can create an ambiguous outcome; provider-side idempotency or reconciliation is required to eliminate that final duplicate window.
- Configure a stable session store and HTTPS in deployment; review OAuth consent, CSRF, rate limiting, secret rotation, tenant authorization and Bull Board access before production exposure.
- Ethereal is a test inbox only. The worker logs preview URLs for verification.
