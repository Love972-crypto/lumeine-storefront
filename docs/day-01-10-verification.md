# LUMEINE Day 1–10 verification record

Updated on 4 August 2026.

## Verification verdict

The Day 1–10 local commerce foundation passes its automated and localhost
verification gate. This proves the shared contracts, deterministic catalogue,
API domain behavior, mock-provider flows, database package, separate admin
shell, and application builds within the boundaries below.

It is not evidence of a production launch or a real transaction with Razorpay,
Shiprocket, or hosted SMTP. Real local MySQL 8.4 is covered; external provider
and physical-iPhone acceptance boundaries remain explicit below.

## Exact automated evidence

| Check | Result | Verified boundary |
| --- | --- | --- |
| `npm run test:day10` — contracts | 13/13 passing | Shared API schemas, route/OpenAPI parity, envelopes, RBAC, return-QC contracts, and validation behavior |
| `npm run test:day10` — database | 6/6 passing | Schema, deterministic seed plan, generated migration shape, derived RBAC seed, and connection safeguards |
| `npm run test:day10` — API | 63/63 passing | Fastify routes, security rules, provider normalization, concurrency fences, operational returns, worker recovery, failed-refund recovery, atomic financial auditing, and commerce behavior |
| Storefront rendered-HTML suite | 9/9 passing | Existing storefront routes, cinematic markup, mobile/tablet motion, catalogue, and short-landscape safeguards render successfully |
| Local SMTP/process-safety harness | 5/5 passing | SMTP/API persistence, disk-failure recovery, shutdown-drain recovery, malformed input, authenticated shutdown, stale-PID protection and mail-only lifecycle isolation |
| Storefront production build | Passing | Root Next.js/Vinext storefront compiles |
| Admin production build | Passing | Separate admin shell compiles |
| API build | Passing | Separate Fastify API compiles |
| Database build | Passing | MySQL/Drizzle database package compiles |
| ESLint | 0 errors, 0 warnings | Repository-wide zero-warning policy |
| `npm audit --audit-level=low` | 0 vulnerabilities | Complete production/development dependency tree |

The stable non-browser suites above total 96/96 passing. Browser, real-MySQL,
shared-inbox and performance counts are recorded directly by each timestamped
`verify:day10` report so this document cannot silently drift from the candidate.

## Hardening regressions covered

The API suite now exercises the failure paths that can corrupt money, stock, or
durable workflow state:

- one durable Razorpay payment intent per order, cancellation/expiry fencing,
  and provider-create recovery by stable receipt;
- monotonic capture/authorization/failure transitions and late-capture
  reconciliation without consuming unavailable stock;
- serialized refund balance claims, provider-safe refund idempotency keys,
  `pending`/`processed`/`failed` provider statuses, indeterminate-outcome alerts,
  admin/provider resolution of aged indeterminate claims and failed claims with
  a provider refund ID, durable replacement linkage, partial late-provider-truth
  quarantine, and retry semantics;
- full-only pre-shipment restock with exactly-once committed inventory restore;
- atomic COD finalization, unpaid cancellation, reservation expiry, and
  idempotent order replay;
- cart and Wishlist compare-and-swap protection against stale whole-document
  writes;
- one shipment claim per order/direction with a stable provider idempotency
  context, stale-worker recovery, and refund/cancellation fencing;
- crash-recoverable outbox claims with owner/attempt compare-and-swap
  completion and atomic manual retry;
- item-level return requests persisted with reasons, notes, quantities,
  fingerprints and replay protection, followed by administrator approval,
  return-bound reverse shipping, receipt, immutable item-level QC, and a
  provider-confirmed refund;
- accepted resellable return quantities advance durable refunded quantities and
  restore stock exactly once only after the provider reports `processed`,
  including refunds completed through the admin resolution path;
- COD returns complete through an explicit administrator-confirmed manual payout
  reference, with idempotent quantity advancement and atomic resellable restock;
- an inspected return with every item rejected can close terminally without a
  payout or restock, restoring delivered/return eligibility without remaining
  an active workflow blocker;
- a missing committed reservation during full pre-shipment refund is routed to
  reconciliation instead of reporting a false cancellation or stock restore;
- admin inventory adjustment and its audit record committed together;
- refund claims, provider outcomes, recovery resolutions, return refunds, and
  COD manual payouts persist deterministic exactly-once audit records inside
  the same memory/MySQL repository transaction as their durable mutation;
- when a `processed` refund webhook wins a race against a stale provider result,
  the monotonic state guard preserves provider truth and transactionally records
  one `stale_provider_result_ignored` audit without duplicating it on replay;
- invalid or non-JSON provider responses converted to structured 502 errors.

The common suite runs against both memory and MySQL repositories. The guarded
real-MySQL gate additionally exercises clean/repeat migration, double seed,
restart persistence, transaction rollback, concurrent no-oversell/deadlock
recovery, and backup/restore checksum comparison.

## Runtime smoke evidence

The local processes were started independently and checked over HTTP:

- storefront: eleven primary routes returned HTTP 200 on the final pass;
- admin shell: root and live `/status` routes returned HTTP 200;
- API: `/health` and `/ready` returned healthy responses;
- catalogue list returned 48 products across two pages;
- product detail succeeded for 48/48 slugs;
- collection list returned 11 collections;
- collection detail succeeded for 11/11 slugs;
- same-LAN HTTP access succeeded for storefront, admin, and API on
  `192.168.1.20` during this verification run.

The generated catalogue contains 660 colour/size variants with deterministic
identifiers, integer-paise prices, media metadata, and opening-stock records.
This validates the API representation of `lib/catalog.ts`; it does not mean the
customer storefront is already sourcing catalogue state from the API.

## Responsive browser and visual evidence

The final local browser pass used the real running applications, not static
mockups:

- storefront desktop at 1440 × 900: 1425 px content width, 1425 px scroll
  width, and no horizontal overflow;
- storefront mobile at 390 × 844: 375 px content width, 375 px scroll width,
  and no horizontal overflow;
- mobile Quick Add: the size selector remained inside the product card with all
  XS–3XL controls visible;
- short landscape at 844 × 390: 829 px content width, 829 px scroll width, and
  no horizontal overflow;
- admin overview and live backend-status pages rendered at 1120 × 800 without
  horizontal overflow;
- storefront desktop/mobile, short landscape, admin, and backend-status tabs
  reported zero browser console errors during the capture pass.

The full gate writes current proof images and their issue manifest to
`docs/evidence/day10/screenshots/`; until that gate succeeds, `.gitkeep` is not
evidence.

## Security and authority boundaries verified

- Production refuses `STORE_DRIVER=memory`.
- Production origins and media URLs must be exact public HTTPS URLs.
- Cookie, admin-data-encryption, and internal-job secrets must be strong and
  distinct.
- Placeholder owner identity, TOTP seed, webhook secrets, mock providers, and
  unsafe production feature-switch combinations are rejected.
- Customer mutations require guest-session CSRF; admin mutations require an
  authenticated server session, TOTP verification, RBAC, and admin CSRF.
- Browser-supplied price totals are rejected; price, stock, shipping, and order
  state remain server-authoritative.
- Payment credentials never pass through or persist in LUMEINE.
- Provider webhook signatures and unique external event IDs protect replay.

## Local proof and external checks not yet possible

### Docker and MySQL

Docker and Podman remain unavailable on this PC, but the guarded native fallback
runs MySQL 8.4 on loopback port 3307. Migrations `0000–0006`, repeat migration,
double seed, repository parity, concurrent stock claims, restart persistence,
transaction rollback, and backup/restore checksum comparison have passed on
that real local server. The Compose path itself remains unexecuted until an
administrator enables WSL2 plus signed Docker Desktop; that does not invalidate
the native MySQL proof.

### Razorpay

No Razorpay credentials are present. No real create, capture, refund, dashboard
reconciliation, or public webhook delivery has been performed. Mock flows,
signature checks, response validation, and retry logic are not substitutes for
a controlled test-mode and live pilot.

### Shiprocket

No Shiprocket token or merchant pickup mapping is present. The mock adapter
covers serviceability, AWB, label, pickup, tracking, delivery, and reverse flow.
The live HTTP adapter deliberately remains disabled/fail-closed until the
merchant account and pickup-location request mapping are configured and tested.

### SMTP and Mailpit

No hosted SMTP credentials are present. Notification delivery is verified with
injectable transports and a real loopback SMTP capture, but production
sender-domain authentication, retry observation, and inbox deliverability
remain cutover checks. Docker/WSL are unavailable and the observed native
Mailpit launch fails because Smart App Control blocks the authentic but unsigned
executable, so the current Windows proof uses the explicitly reported
persistent Node Mailpit-API-compatible fallback. The launcher uses that fallback
for any guarded native launch/readiness failure, not only WDAC. Native Mailpit
remains the first choice and the exact container remains defined in Compose for
the later administrator-enabled path. That container uses the
`lumeine_mailpit` volume and an explicit `/data/mailpit.db`; the full gate marks
mail persistence true only after a unique message survives an owned provider
restart with the same API message ID.

### Hosting and domain

No paid hosting service or domain was purchased. Production DNS, TLS, hosted
secrets, exact deployed HTTPS CORS origins, public callbacks, and live webhook
reachability remain outside this local gate. Technical spend through Day 10 is
₹0.

## Day 11–13 storefront handoff

Day 1–10 created the backend foundation. It intentionally did not replace the
existing customer-facing prototype state yet.

- Day 11: Shop, Search, Collections, and Product pages move from direct static
  catalogue reads to API catalogue calls.
- Day 12: device-local Bag and Wishlist move to guest-session API calls.
- Day 13: demo checkout and temporary browser order data move to server quotes,
  orders, Razorpay state, success/failure handling, and tracking.

Until that migration is complete, the storefront still uses localStorage for
Bag/Wishlist and its demo checkout. The admin deliverable is currently a
separate visual shell, live API status surface, and secure admin API foundation,
not the final connected catalogue/order/return operations interface.

## Gate status

- Day 1–10 local foundation: **verified**.
- Customer storefront API migration: **scheduled for Day 11–13**.
- Live MySQL and external-provider pilot: **not performed**.
- Paid hosting/domain setup: **not started; spend remains ₹0**.
