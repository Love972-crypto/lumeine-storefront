# LUMEINE commerce foundation — Day 1 to Day 10

## Scope boundary

This release preserves the current cinematic storefront while establishing the
separate local applications and backend capabilities required through Day 10.

- Storefront: the existing root Next.js/Vinext application on port 3000.
- Admin: the separate Next.js application in `apps/admin` on port 3001.
- API: the separate Fastify application in `apps/api` on port 4000.
- Contracts: shared validation and API types in `packages/contracts`.
- Database: MySQL/Drizzle schema, migrations, and seed tooling in
  `packages/database`.

The storefront intentionally remains at the repository root for this phase so
the extensive existing visual work and Sites deployment stay intact. It is
already an independently runnable and deployable application.

## Day-by-day implementation ledger

| Day | Delivered locally |
| --- | --- |
| 1 | Split the system into independently runnable storefront, admin, API, contracts, and database packages; defined the browser/API/database authority boundary and environment contract. |
| 2 | Added strict shared schemas, request/response envelopes, error contracts, route constants, and generated OpenAPI metadata for catalogue and commerce operations. |
| 3 | Modelled MySQL/Drizzle tables, constraints, indexes, audit records, idempotency records, provider events, outbox jobs, and the first reviewed migrations. |
| 4 | Converted the 48-piece storefront catalogue into a deterministic backend seed with 660 size/colour variants, stable IDs, integer-paise prices, media metadata, and opening inventory. |
| 5 | Implemented guest sessions, versioned Bag and Wishlist persistence, server-priced checkout quotes, reservation-backed order creation, expiry, cancellation, and replay-safe submission. |
| 6 | Added mock and Razorpay adapters, signed callback/webhook validation, monotonic payment transitions, stable provider idempotency, refunds, late-event reconciliation, and failure fencing. |
| 7 | Added serviceability, forward/reverse shipment claims, AWB/label/pickup/tracking lifecycle, Shiprocket adapter boundaries, duplicate-worker recovery, and cancellation/refund shipment fences. |
| 8 | Added separate admin authentication with encrypted TOTP data, secure sessions, CSRF, role permissions, session revocation, inventory adjustments, and immutable audit events. |
| 9 | Added durable notifications/outbox processing, manual retry and reconciliation hooks, item-level return requests, approval, reverse shipping, receipt, inspection/QC, and provider-confirmed restock/refund workflows. |
| 10 | Completed concurrency and provider-failure hardening, memory/MySQL parity review, production configuration fail-closed rules, full automated builds/tests/audit, responsive browser QA, LAN smoke tests, documentation, and screenshot evidence. |

## Authority boundaries

- Storefront and admin never access MySQL or provider secrets.
- The API is authoritative for price, stock, delivery charge, and order state.
- Browser code sends variant IDs and quantities, never a trusted total.
- Product media bytes live outside MySQL; only media metadata and URLs are
  relational records.
- Browser storage may hold transient presentation preferences only. Durable Bag,
  Wishlist, orders, and inventory belong to the API/database.
- Razorpay Checkout owns card and UPI credential collection. LUMEINE never
  receives or stores card data, CVV, UPI PIN, or bank credentials.
- Authentication and authorization decisions are made by the API, not hidden
  buttons or other client-side checks.

## Local ports

| Surface | URL |
| --- | --- |
| Storefront | `http://localhost:3000` |
| Admin | `http://localhost:3001` |
| API | `http://localhost:4000` |
| MySQL | `127.0.0.1:3307` |
| Local Mailpit-compatible preview | `http://localhost:8025` |

The preview receives local messages over SMTP on `127.0.0.1:1025`. The official
Mailpit container/binary is preferred. On guarded Windows native
launch/readiness failure, the launcher uses a disclosed Node-hosted Mailpit API
subset on the same loopback ports and records that provider identity in
verification evidence; enforced application control is the observed host cause.
Live SMTP credentials remain deferred until production cutover.

## Runtime configuration contract

The environment names below match `apps/api/src/config.ts` and are the canonical
names for local and hosted configuration.

| Variable | Current format or accepted values |
| --- | --- |
| `NODE_ENV` | `development`, `test`, or `production` |
| `HOST` | Bind host; local default `0.0.0.0` |
| `PORT` | Integer; local default `4000` |
| `STORE_DRIVER` | `memory` or `mysql`; production forbids `memory` |
| `CORS_ORIGINS` | Comma-separated exact storefront/admin origins |
| `MEDIA_ORIGIN` | Absolute asset origin; local default `http://localhost:3000`, HTTPS in production |
| `COOKIE_SECRET` | At least 32 characters in production |
| `ADMIN_DATA_ENCRYPTION_KEY` | Separate 32+ character key for encrypted admin TOTP/CSRF data |
| `ADMIN_BOOTSTRAP_EMAIL` | Initial owner email |
| `ADMIN_BOOTSTRAP_PASSWORD` | Initial owner password; never keep the development default |
| `ADMIN_BOOTSTRAP_TOTP_SECRET` | Initial owner TOTP secret |
| `PAYMENT_DRIVER` | `mock`, `razorpay_test`, or `razorpay_live` |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signing secret |
| `SHIPPING_DRIVER` | `mock` or `shiprocket` |
| `SHIPROCKET_TOKEN` | Required when `SHIPPING_DRIVER=shiprocket` |
| `SHIPROCKET_WEBHOOK_SECRET` | Shiprocket webhook signing secret |
| `EMAIL_DRIVER` | `console`, `memory`, `mailpit`, or `smtp` |
| `SMTP_HOST` | SMTP host; Mailpit default `127.0.0.1` |
| `SMTP_PORT` | SMTP port; Mailpit default `1025` |
| `SMTP_SECURE` | `true` or `false` |
| `SMTP_USER` | SMTP username; empty for local Mailpit |
| `SMTP_PASSWORD` | SMTP password; empty for local Mailpit |
| `SMTP_FROM` | Sender name and address |
| `INTERNAL_JOB_SECRET` | Secret for protected background-job endpoints |
| `CHECKOUT_ENABLED` | `true` or `false` |
| `SHIPMENT_CREATION_ENABLED` | `true` or `false` |
| `RESERVATION_MINUTES` | Positive integer; default `15` |
| `QUOTE_MINUTES` | Positive integer; default `15` |
| `SESSION_DAYS` | Positive integer; default `30` |
| `ADMIN_SESSION_HOURS` | Positive integer; default `8` |

MySQL tooling additionally reads `DATABASE_URL`, `DATABASE_SSL`, and
`DATABASE_POOL_SIZE`. Catalogue seeding optionally reads
an explicit `loadCatalogFixture(path)` input and `SEED_INITIAL_STOCK`.

## Current provider modes

Development uses zero-cost adapters and can later switch without changing the
checkout or order domain logic.

```text
PAYMENT_DRIVER=mock | razorpay_test | razorpay_live
SHIPPING_DRIVER=mock | shiprocket
EMAIL_DRIVER=console | memory | mailpit | smtp
CHECKOUT_ENABLED=true | false
SHIPMENT_CREATION_ENABLED=true | false
```

- `mock` payment and shipping modes are safe local/test adapters.
- `razorpay_test` uses provider test credentials; `razorpay_live` is reserved
  for the controlled production pilot.
- `shiprocket` is the single current Shiprocket adapter. Sandbox/live behavior
  depends on the supplied token and account, not a different driver name.
- `console` logs notification delivery, `memory` captures notifications for
  tests, `mailpit` sends to the local preview inbox, and `smtp` uses hosted SMTP
  credentials supplied at production cutover.

## State model

Order, payment, and fulfilment use independent state fields so provider events
cannot accidentally advance the wrong workflow.

```text
Order:       draft | payment_pending | confirmed | processing | completed | cancelled
Payment:     not_required | pending | authorized | captured | failed |
             partially_refunded | refunded
Fulfilment:  unfulfilled | reserved | picking | packed | shipped | delivered |
             cancelled | return_requested | return_in_transit | returned | rto
Return:      requested | approved | in_transit | received | inspected |
             refund_pending | refunded | closed
```

Cancellation releases reserved inventory. A returned item is not restocked
until an administrator records a successful quality check.

Customer return requests are durable item-level records (`returns` plus
`return_items`) with requested quantities, reasons, optional notes, and a
deterministic request fingerprint. V1 allows one active return workflow per
order; identical retries replay the existing request. Operations then approve
the request, create a reverse shipment bound to its `returnId`, receive the
parcel, record immutable item-level QC, and initiate a Razorpay refund. Refunded
item quantities and resellable stock advance transactionally and exactly once
only after the provider reports the refund as processed. COD orders have no
Razorpay Payment row, so their accepted refund resolutions require an explicit
administrator-confirmed manual payout reference before the same atomic quantity
and restock transition can run. An all-rejected inspection can instead close
without payout or restock and no longer blocks a later eligible return request.

Every refund claim stores its exact Razorpay idempotency token. A replacement
refund also stores the failed refund it supersedes. This relationship is unique
and durable, so a late `processed` callback for the old refund is quarantined
and sent to reconciliation even when the combined refund amount is still below
the original payment. Provider truth is recorded, but the late superseded event
cannot restock goods, cancel fulfilment, or send a duplicate customer message.

`POST /v1/admin/refunds/{refundId}/resolve` is the bounded recovery action for
`created` or `pending` outcomes and for a `failed` outcome that already has a
provider refund ID. It queries Razorpay when that provider ID is known;
otherwise it replays the identical request with the stored provider idempotency
token. A definitive failed refund with no provider ID remains terminal. Live
refund claims renew their idempotency lease, and return refunds use the same
resolver before any item quantity or stock is advanced.

Every administrator-triggered refund claim, provider outcome, resolver outcome,
return refund, and COD manual payout carries a deterministic financial operation
ID. Its audit row is inserted idempotently inside the same repository transaction
as the durable mutation, so a crash cannot commit the money/stock transition
without its audit and a replay cannot manufacture duplicate audit history.
If a processed webhook wins before a stale synchronous provider result returns,
the monotonic guard retains the processed state and commits one deterministic
`stale_provider_result_ignored` audit in that same transaction.

## Non-negotiable commerce rules

1. Money is stored as integer paise.
2. Every variant has a unique SKU.
3. Available inventory equals on-hand minus reserved stock.
4. Stock mutation and order transitions are transactional and auditable.
5. Order items retain immutable product, SKU, size, colour, and price snapshots.
6. Order creation requires an idempotency key.
7. Provider event IDs are unique; replayed webhooks cannot duplicate work.
8. Shipment creation is manual until live pilot orders have been reconciled.
9. Admin has no public registration and uses server-side sessions and TOTP 2FA.
10. Secrets belong in environment/hosting secret storage, never source code.
11. Payment, refund, shipment, webhook, and outbox transitions are monotonic and
    use durable claims so provider retries cannot duplicate financial work.
12. Cart, Wishlist, and inventory mutations use version checks; inventory
    adjustment and its admin audit event commit in one transaction.
13. A failed refund replacement retains an explicit supersession edge; late
    provider success is always reconciled independently of aggregate overflow.
14. COD return payout, rejected-return closure, item quantity advancement, and
    resellable stock restoration are explicit, idempotent, audited transitions.
15. Administrator-triggered financial mutations and their deterministic audit
    events commit in the same transaction; replays cannot duplicate the audit.

## Production foundation

- Production uses `STORE_DRIVER=mysql`; the API rejects the memory store in
  `NODE_ENV=production`.
- Production `CORS_ORIGINS` contains only the final HTTPS storefront and admin
  domains.
- Provider credentials and webhook secrets are injected through the hosting
  secret store and never committed to `.env`.
- Production SMTP credentials are injected only during cutover; local
  development uses Mailpit without credentials.
- `CHECKOUT_ENABLED=false` and `SHIPMENT_CREATION_ENABLED=false` remain the safe
  deployment defaults until the controlled payment/refund and shipment pilot.
- Database backups, a restore rehearsal, webhook replay tests, and a previous
  deploy rollback are required before enabling checkout.
- Media files belong in managed object storage; MySQL retains their durable
  metadata and URLs.

## Completion evidence expected for Day 10

- Three applications can be started independently.
- Schema and reviewed migration cover the complete Day 1–10 domain.
- Existing catalogue can be seeded deterministically.
- API validation rejects client-supplied prices and invalid variants/quantity.
- Inventory cannot go negative and reservations can expire or release.
- Bag and Wishlist persist behind a guest session boundary.
- Checkout returns a server-computed quote with ₹149 shipping below ₹2,999.
- Duplicate order submission returns the original order.
- Payment signatures and webhook replay protection are tested.
- Shipping mock produces serviceability, AWB, label, and tracking events.
- Admin login, permissions, session revocation, and audit events are tested.
