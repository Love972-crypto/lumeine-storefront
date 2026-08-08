# LUMIÈRE — Woven in light

A cinematic fashion storefront concept for contemporary Indian craft, dresses, denim,
tailoring, and occasionwear.

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm run lint
npm test
npm run verify:day20
```

`verify:day20` includes the production dependency policy. The policy fails on any
unknown high/critical advisory. The two unpatched `image-size@2.0.2` zero-length
loop advisories are accepted only when the install-time ICNS/JXL/HEIF guards match
their frozen SHA-256 proof and the malicious-fixture regression tests pass. Remove
that compensating control as soon as an upstream patched release is available.

## Prototype scope

- 48-piece catalogue with category, occasion, size, colour, price, and search filters
- product detail, local wishlist, local Bag, and demo checkout flow
- GSAP ScrollTrigger hero and editorial homepage motion
- original AI-generated LUMIÈRE campaign and product imagery
- device-local state only; no real payment collection or order submission

The product-card interaction is adapted from 21st.dev component `5650`, the
product-detail/gallery interaction from `7820`, the desktop collection menu from
`18131`, and the cinematic spatial showcase from `9679`. Every pattern is re-authored
for the LUMIÈRE design system rather than shipped with its default appearance.

## Production commerce foundation

The cinematic prototype remains intact while a separate production foundation
is developed alongside it:

- the customer storefront remains the independently deployable root application;
- `apps/admin` is the separate staff interface;
- `apps/api` is the only authority for catalogue prices, inventory, Bag,
  Wishlist, checkout, payment, shipping, and admin operations;
- `packages/contracts` contains the shared API contract;
- `packages/database` contains the MySQL/Drizzle schema, migrations, and
  deterministic 48-product catalogue seed.

The API supports `memory` or `mysql` storage, `mock`, `razorpay_test`, or
`razorpay_live` payments, `mock` or `shiprocket` shipping, and `console`,
`memory`, `mailpit`, or `smtp` notifications. Mailpit is the zero-cost local
preview path; live SMTP credentials remain deferred until the controlled
production cutover.

Production is designed to start with checkout and shipment creation disabled.
The API recalculates every price and stock decision, holds provider secrets
server-side, verifies signed payment webhooks, deduplicates provider events, and
uses server-side sessions for protected admin operations. Durable commerce data
belongs in MySQL rather than browser storage.

See [Day 1–10 architecture](docs/day-01-10-architecture.md) for authority and
deployment boundaries, and [local commerce setup](docs/local-commerce-setup.md)
for the exact environment names and commands.
