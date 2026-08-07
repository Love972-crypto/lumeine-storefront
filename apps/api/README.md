# LUMIÈRE API

Fastify/TypeScript commerce API for the customer storefront and the separate
admin application. The default development adapter is deterministic and
in-memory so the full flow can run without paid infrastructure.

## Local use

From the repository root, run `npm install` once and then `npm run dev:api`.

The server listens on `http://localhost:4000`. `GET /health` and `GET /ready`
are unauthenticated probes. `GET /v1/sessions/guest` creates the signed guest
cookie plus the readable `lumeine_csrf` cookie whose value is sent in
`x-lumeine-csrf` for customer writes.

Default local admin credentials are intentionally development-only:

- email: `owner@lumeine.local`
- password: `ChangeMe!123`
- TOTP seed: `JBSWY3DPEHPK3PXP`

Override all three outside tests. Successful 2FA creates signed admin session
and `lumeine_admin_csrf` cookies; the latter is sent in
`x-lumeine-admin-csrf` for protected mutations.

## Store drivers

`STORE_DRIVER=memory` powers local development and integration tests and mirrors
the complete 48-product/660-variant catalogue. `STORE_DRIVER=mysql` uses the
transactional Drizzle repository from `@lumeine/database`. Production refuses
to start with the memory driver, preventing accidental ephemeral orders.

Notifications use a transactional outbox. Development can use the deterministic
memory adapter, console previews, or `EMAIL_DRIVER=mailpit` against local SMTP
port 1025. `EMAIL_DRIVER=smtp` supports authenticated delivery through the
`SMTP_*` settings.

Run the durable scheduler separately from the repository root with `npm run
dev:worker` (or use `npm run build:api` and then `npm run worker --workspace
@lumeine/api`). The root development command first builds the shared contracts
and database package, so a fresh install cannot start against missing generated
workspace exports. It
expires unpaid stock reservations, claims/retries outbox messages with stale
lease recovery, moves exhausted messages to `dead_letter`, and removes expired
session/challenge/idempotency plus terminal webhook retention data. The worker
health server binds only to `127.0.0.1`; `GET /health` and `GET /ready` use
`WORKER_HEALTH_PORT` (4001 locally). For Day-10 verification only, a fresh
`LUMEINE_CLOSURE_SHUTDOWN_SECRET` enables
`POST /__lumeine/closure/shutdown` with the
`x-lumeine-closure-secret` header on the loopback API and worker. The setting is
empty in ordinary local use, forbidden in production, and deliberately separate
from `INTERNAL_JOB_SECRET`; ordinary internal-job credentials cannot stop either
process. The control requests the same resource/pool drain used by
`SIGINT`/`SIGTERM` and is absent when the closure secret is unset.

`npm run test:mailpit --workspace @lumeine/api` sends real branded HTML/text
order, cancellation, payment, refund and return messages through the active
local Mailpit-compatible capture provider and reads them back through its HTTP
API. Native Mailpit is preferred; the guarded Windows launcher discloses when a
native launch/readiness failure requires the loopback-only persistent Node
fallback (the observed host cause is Smart App Control). No hosted SMTP account
is needed.

`CHECKOUT_ENABLED` and `SHIPMENT_CREATION_ENABLED` are explicit operational
kill switches. They default on outside production and off in production.

The Shiprocket mock implements serviceability, AWB, label, pickup, tracking and
reverse shipping. The live HTTP adapter remains fail-closed until the merchant
pickup identity and account-specific request mapping are configured. Selecting
`SHIPPING_DRIVER=shiprocket` together with `SHIPMENT_CREATION_ENABLED=true`
therefore stops startup with a configuration error instead of exposing runtime
`501` responses.

The API emits structured logs in a real server process and drains Fastify on
`SIGINT`/`SIGTERM`. `SERVICE_VERSION`, `RELEASE_COMMIT`, `LUMEINE_BUILD_ID`, and
`DATABASE_MIGRATION_VERSION` identify the release, exact Git commit, candidate source
fingerprint, and expected migration in readiness evidence.
See `docs/environment-contract.md` for the canonical variable contract.

## Money and payment safety

All amounts are integer paise. Product price, shipping and stock are read and
recalculated on the server. Razorpay checkout verification uses HMAC-SHA256,
while a signed `payment.captured` webhook is authoritative for marking prepaid
orders paid. No card details pass through this API.

Refunds retain a provider-safe idempotency token and explicit replacement
linkage. Operations can resolve an indeterminate refund with
`POST /v1/admin/refunds/:refundId/resolve`; the endpoint queries a known refund
or safely replays the original idempotent provider request. Superseded late
refunds are recorded and quarantined for reconciliation without restocking or
duplicating the customer notification.
