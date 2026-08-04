# LUMEINE environment contract

The root `.env.example` is the canonical local configuration contract. App and
package examples contain exact subsets so a setting cannot quietly change when
the API, admin app, or database command is started independently.

Run the drift check from the repository root:

```bash
node scripts/verify-environment-contract.mjs
```

The final gate requires Node 22 LTS. During an example-file-only check (for
example, before switching the local Node installation), use:

```bash
node scripts/verify-environment-contract.mjs --contract-only
```

## Runtime identity and readiness

- `SERVICE_VERSION` identifies the application release.
- `RELEASE_COMMIT` is the exact source commit used for the process.
- `DATABASE_MIGRATION_VERSION` is the migration version the release expects.
- `LOG_LEVEL` controls structured API logs; production secrets and auth headers
  must remain in the logger redaction list.
- `GRACEFUL_SHUTDOWN_TIMEOUT_MS` bounds shutdown while Fastify drains traffic
  and the MySQL pool closes.

The readiness payload reports these release fields together with database
reachability. A configured migration version is not proof that migrations ran;
the clean MySQL verification gate records that proof separately.

## Cookies and subdomains

Leave `COOKIE_DOMAIN` empty on localhost. At a future controlled subdomain
cutover it may be set to the shared parent hostname (for example,
`.lumeine.in`). It accepts a hostname only—never a URL, port, or path. Guest and
admin session/CSRF cookie names remain separate.

## Fail-closed providers

- `PAYMENT_DRIVER=razorpay_test` requires an `rzp_test_` key plus non-placeholder
  key and webhook secrets.
- `PAYMENT_DRIVER=razorpay_live` requires an `rzp_live_` key plus non-placeholder
  key and webhook secrets.
- The Shiprocket HTTP adapter is outside Day 1–10. Therefore
  `SHIPPING_DRIVER=shiprocket` with `SHIPMENT_CREATION_ENABLED=true` fails during
  startup rather than returning a surprise runtime `501`.
- Local verification uses `SHIPPING_DRIVER=mock`, `PAYMENT_DRIVER=mock`, and
  Mailpit. No paid credential is needed.
