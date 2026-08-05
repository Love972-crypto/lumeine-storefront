# LUMEINE Day 11–20 delivery ledger

## Closure rule

Each day is a gated increment. A day closes only after implementation, targeted
tests, cumulative regression, responsive browser inspection, console inspection,
build, typecheck, lint, and evidence are green. A reproducible regression is fixed
and retested before the next day begins.

## Delivery sequence

| Day | Scope | Status |
| --- | --- | --- |
| 11 | Storefront catalogue API handoff | Closed |
| 12 | Guest-session Bag and Wishlist | Closed |
| 13 | Server quote, order, payment and tracking checkout | Closed |
| 14 | Secure admin login, TOTP and session shell | Pending |
| 15 | Admin catalogue and media operations | Pending |
| 16 | Admin inventory operations | Pending |
| 17 | Admin order, fulfilment and payment operations | Pending |
| 18 | Admin returns, refunds, notifications and audit | Pending |
| 19 | Integrated responsive, accessibility and failure hardening | Pending |
| 20 | Clean-room glitch hunt and local release candidate | Pending |

## Day 11 — storefront catalogue API handoff

### Delivered

- Shop, Search, Collection and Product routes read catalogue data from the
  commerce API rather than the static browser catalogue.
- API product and collection contracts are adapted into the existing cinematic
  presentation model without changing the visual direction.
- Price, availability, product count, search results, collection membership,
  product detail and variant options now originate at the API boundary.
- The route keeps a bounded compatibility identity for Day 11 device-local Bag
  and Wishlist state; authoritative API product and variant identities are
  retained for the Day 12 handoff.
- API-unavailable routes render an intentional recovery state instead of a blank
  page or an unhandled browser error.
- Catalogue filter values and sorting are translated to the API contract.

### Defect closed

- **D11-001 / P1 — Quick Add line disappeared on Bag navigation.**
  - Reproduction: API-backed Shop stored a generated colour slug while the Day 10
    local Bag validator expected the frozen prototype colour identity.
  - Root cause: the public API intentionally exposes colour name/hex but not the
    former browser-only colour id.
  - Fix: a bounded Day 11 compatibility map retains the frozen browser identity
    while API/database product and variant ids remain available for Day 12.
  - Regression: the failed Quick Add test passed in isolation and in the full
    nine-test catalogue + commerce run.

### Gate evidence

- Catalogue/API targeted browser tests: **4/4 passed**.
- Catalogue plus existing commerce regression: **9/9 passed**.
- Storefront typecheck: passed.
- Browser-test typecheck: passed.
- Zero-warning lint: passed.
- Storefront production build: passed.
- Desktop route matrix: Shop, Search, Sarees collection and product detail passed
  with zero console warnings/errors.
- Mobile 390×844 collection inspection: no horizontal overflow; 10/10 Gen Z
  products rendered.
- Screenshots:
  - `docs/screenshots/day11-shop-api-desktop.png`
  - `docs/screenshots/day11-collection-api-mobile.png`

## Day 12 — guest-session Bag and Wishlist

### Delivered

- Bag and Wishlist now read and mutate the commerce API under a signed, HttpOnly
  guest-session bearer and readable double-submit CSRF cookie.
- Prices, stock flags, line totals, item counts and Bag subtotal are rendered from
  server responses; browser-injected product prices are no longer consumed.
- The former `lumeine:cart:v1` and `lumeine:wishlist:v1` values are accepted only
  as a one-time compatibility migration, removed after success and never written
  again.
- Product cards, product detail, header counts, Bag editing, Wishlist rendering,
  move-to-Wishlist and checkout review use API product/variant identities.
- Duplicate quick-adds merge on the server, size changes select a real variant,
  mutations synchronize across tabs through `BroadcastChannel`, and focus refresh
  recovers changes made while a tab was inactive.
- API unavailability produces an intentional retry state. A stale/corrupt CSRF
  cookie is rotated and one mutation retry is performed automatically.
- Local documentation and copy now describe guest-session persistence rather than
  claiming the Bag is stored on-device.

### Defects closed

- **D12-001 / P1 — loopback storefront could not call the API.**
  - Reproduction: a storefront opened at `http://127.0.0.1:3000` received no CORS
    permission from a default API configured only for `localhost`.
  - Root cause: the two valid local hostname forms were not both present in the
    canonical development origins.
  - Fix: root/API environment examples and API defaults now include localhost and
    127.0.0.1 for storefront and admin; an API config regression test freezes the
    four-origin development set.
- **D12-002 / P0 — API failed after a clean restart.**
  - Reproduction: restarting the memory API after Day 11 produced an invalid
    relative import from the database catalogue fixture's data URL.
  - Root cause: `lib/catalog.ts` gained a runtime re-export when the Day 11 model
    types were split; the deterministic seed loader intentionally supports a
    self-contained TypeScript fixture.
  - Fix: the catalogue fixture retains type-only imports; UI currency formatting
    imports from `catalog-model.ts`. The 48-product/660-variant deterministic loader
    and a real API restart are green.
- **D12-003 / P2 — React commerce provider failed zero-warning lint.**
  - Reproduction: the new provider synchronously entered its stateful initializer
    from an effect and wrapped the context object in memoization the compiler could
    not preserve.
  - Fix: initialization is scheduled as an external-system callback and the
    unnecessary context-object memoization was removed.

### Gate evidence

- Day 12 targeted browser tests: **5/5 passed**.
- Day 11 + Day 12 + commerce cumulative regression: **14/14 passed**.
- Complete memory/API security and commerce regression: **64/64 passed**.
- Deterministic database catalogue loader regression: **6/6 passed**.
- All-workspace typecheck: passed.
- Zero-warning lint: passed.
- Storefront, admin, contracts, database and API production builds: passed.
- API restart/readiness and `127.0.0.1:3000` credentialed CORS probe: passed.
- Desktop 1440×900 Bag inspection: server totals and guest-session assurance render.
- Mobile 390×844 Bag inspection: complete product editor and summary render with
  `scrollWidth === clientWidth` and no horizontal overflow.
- Screenshots:
  - `docs/screenshots/day12-bag-api-desktop.png`
  - `docs/screenshots/day12-bag-api-mobile.png`

## Day 13 — server quote, order, payment intent and tracking

### Delivered

- Checkout now verifies the delivery PIN through the shipping-provider boundary,
  obtains a signed server quote, and requires an explicit second confirmation
  before order creation.
- The browser submits only cart identity, address, payment method and quote token;
  product lines, prices, shipping and totals remain server-authoritative.
- Order creation uses a stable per-attempt idempotency key and retains the signed
  quote across a retry, protecting double-submit and lost-response recovery.
- Cash on delivery creates a confirmed local backend order, commits inventory,
  clears the server Bag and produces a durable order number.
- Razorpay selection creates only a mock provider order in the local environment.
  It never renders card, UPI or banking fields and clearly leaves payment pending.
- The success route reads both the authoritative order and tracking endpoints,
  displays order/payment/fulfilment status and permits an explicit refresh.
- `sessionStorage` retains only a safe order reference and status summary; customer
  email, phone and shipping address are not copied into browser storage.
- Unsupported local PIN codes stop at serviceability and never create a quote or
  order.

### Defect closed

- **D13-001 / P3 — cumulative checkout assertion rejected the new safe URL.**
  - Reproduction: the legacy commerce test required `/order/success` to end the URL,
    while the API checkout intentionally adds the non-sensitive public order number
    as `?order=LM-…` for authoritative tracking reloads.
  - Root cause: the test froze the former sessionStorage-only demo route rather than
    the new server-order contract.
  - Fix: the assertion now validates the complete public order-number pattern. The
    failed journey passed targeted and the entire cumulative suite passed again.

### Gate evidence

- Day 13 targeted browser tests: **4/4 passed**.
- Failed cumulative journey retest: **1/1 passed**.
- Day 11–13 plus commerce cumulative regression: **18/18 passed**.
- Storefront and browser-test typechecks: passed.
- Zero-warning lint: passed.
- Storefront, admin, API and shared-package production builds: passed.
- Desktop 1440×900 reviewed-checkout inspection: serviceability, server total and
  idempotent confirmation render with no horizontal overflow.
- Mobile 390×844 success inspection: public order number and all three tracking
  states render with `scrollWidth === clientWidth`.
- Screenshots:
  - `docs/screenshots/day13-server-checkout-desktop.png`
  - `docs/screenshots/day13-order-tracking-mobile.png`
