# LUMEINE API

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

`CHECKOUT_ENABLED` and `SHIPMENT_CREATION_ENABLED` are explicit operational
kill switches. They default on outside production and off in production.

The Shiprocket mock implements serviceability, AWB, label, pickup, tracking and
reverse shipping. The live HTTP adapter remains fail-closed until the merchant
pickup identity and account-specific request mapping are configured.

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
