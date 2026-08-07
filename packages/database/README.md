# @lumeine/database

MySQL 8 persistence package for the LUMIÈRE storefront, admin application, and API.

## Guarantees

- Prices, discounts, taxes, shipping, refunds, and totals are integer paise.
- Catalogue records have explicit draft/active/archived states and soft deletion.
- Variant SKUs and product/collection slugs are unique.
- Stock uses an on-hand/reserved ledger with versioned rows and expiring reservations.
- Orders retain immutable product, variant, address, and price snapshots.
- Payment, shipment, idempotency, and webhook provider IDs are deduplicated.
- Admin access is RBAC-backed with hashed sessions, TOTP fields, and audit logs.
- Checkout and shipment creation are seeded disabled as production kill switches.

## Local workflow

Copy `.env.example` values into the local API environment, then use the root commands:

```text
npm run db:generate
npm run db:migrate
npm run db:seed
npm run test:database
```

The default seed reads the existing `lib/catalog.ts` export and deterministically maps all
48 products into products, colour/size variants, media, tags, collections, opening stock,
roles, permissions, and safety-first store settings. Tests and tooling may pass an explicit
JSON or TypeScript fixture path to `loadCatalogFixture`; runtime environment drift cannot
silently replace the canonical seed.

Production credentials must be supplied through the hosting secret store and must never be
committed to source control.
