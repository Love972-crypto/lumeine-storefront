# Local commerce setup

## Install

From the repository root:

```bash
npm install
node scripts/verify-environment-contract.mjs
```

The closure baseline is pinned to Node 22 LTS. The environment check fails on
another major version so a developer cannot accidentally certify a different
runtime.

Copy `.env.example` to `.env` and replace the local admin and secret
placeholders. Never place live provider credentials in a committed file.
`COOKIE_SECRET`, `ADMIN_DATA_ENCRYPTION_KEY`, and `INTERNAL_JOB_SECRET` must be
different random values in production.

Keep `LUMEINE_CLOSURE_SHUTDOWN_SECRET` empty during normal local work and in
production. It is a closure-verifier-only, loopback process-control secret; the
Day-10 harness generates and injects a fresh value only into processes it owns.
It is not interchangeable with `INTERNAL_JOB_SECRET`.

The root scripts inherit environment variables from their process; they do not
load `.env` implicitly. With Node 22.13 or newer, the simplest portable command
is `node --env-file=.env --run <script>`.

## Zero-cost local mode

Keep these values while developing without external providers:

```dotenv
HOST=0.0.0.0
PORT=4000
STORE_DRIVER=memory
CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001
MEDIA_ORIGIN=http://localhost:3000
PAYMENT_DRIVER=mock
SHIPPING_DRIVER=mock
EMAIL_DRIVER=mailpit
CHECKOUT_ENABLED=true
SHIPMENT_CREATION_ENABLED=false
```

Start the local email preview service and open
`http://localhost:8025` to inspect messages:

```bash
docker compose up -d mailpit
```

Mailpit listens on `127.0.0.1:1025` with no username or password. The matching
`SMTP_*` defaults are already present in `.env.example`. Compose sets
`MP_DATABASE=/data/mailpit.db` and mounts the `lumeine_mailpit` named volume;
the default temporary Mailpit database is not used.

On the guarded Windows fallback stack, run the following from the repository
root instead:

```powershell
.\scripts\day10-native-services.ps1 Start
```

The launcher tries native Mailpit first. On any guarded native launch/readiness
failure it starts the disclosed loopback-only Node capture service on the same
ports; the observed host failure is Windows Smart App Control/WDAC blocking the
authentic but unsigned executable. The fallback persists
messages locally and exposes the Mailpit v1 list/detail endpoints used by the
verification suite; `Status` reports `MailCaptureProvider` so it is never
misrepresented as native Mailpit. Installing WSL2 plus signed Docker Desktop
later restores the exact container path without changing application settings.
The full verifier sends a unique probe, restarts the exact tracked fallback or
owned Compose service, and requires the same message ID to remain queryable.

## Optional local MySQL

Start MySQL together with Mailpit:

```bash
docker compose up -d mysql mailpit
```

Then set `STORE_DRIVER=mysql` in `.env` and keep the local `DATABASE_URL` from
`.env.example`. Apply the schema and deterministic 48-product catalogue seed:

```bash
node --env-file=.env --run db:migrate
node --env-file=.env --run db:seed
```

The memory repository remains the fastest isolated development/test path.
Durable local commerce state requires MySQL.

## Run independently

Open separate terminals:

```bash
npm run dev:storefront
npm run dev:admin
node --env-file=.env --run dev:api
```

Or start all three with the same environment:

```bash
node --env-file=.env --run dev:commerce
```

Local URLs:

- Storefront: `http://localhost:3000`
- Admin: `http://localhost:3001`
- Admin live API status: `http://localhost:3001/status`
- API health check: `http://localhost:4000/health`

The storefront development script, admin server, and API bind to the local
network. On another PC connected to the same trusted LAN, replace `localhost`
with this computer's current IPv4 address (for example,
`http://192.168.1.20:3000`). The address can change after a router reconnect;
use `ipconfig` to confirm it, and allow the ports through Windows Firewall only
on a trusted private network.

## Provider progression

1. Keep `PAYMENT_DRIVER=mock` and `SHIPPING_DRIVER=mock` for ordinary local work.
2. Switch to `PAYMENT_DRIVER=razorpay_test` only after adding test key and
   webhook secrets.
3. Keep `SHIPPING_DRIVER=mock` in Day 1–10. The live Shiprocket HTTP mapping is
   deliberately unavailable; selecting it while shipment creation is enabled
   fails at startup. It is enabled only after the next-phase provider pilot.
4. Use `EMAIL_DRIVER=mailpit` for the local preview inbox (native Mailpit or the
   explicitly reported policy-safe fallback), `console` for log-only delivery,
   and `memory` in isolated automated tests.
5. Use `EMAIL_DRIVER=smtp` only when production SMTP host, port, security,
   username, password, and sender values are available.
6. Use `razorpay_live` and production Shiprocket credentials only during the
   controlled launch pilot.

## Verify Day 1–10

```bash
node --env-file=.env --run test:day10
node scripts/verify-environment-contract.mjs
node --env-file=.env --run build:api
node --env-file=.env --run build:admin
node --env-file=.env --run build
npm run lint
npm audit --omit=dev
```

The latest local gate is recorded in `docs/day-01-10-verification.md`, including
the exact test counts and the checks that still require live MySQL and provider
credentials.

Before production, use unique long secrets, exact HTTPS values in
`CORS_ORIGINS`, `STORE_DRIVER=mysql`, and hosting-managed provider credentials.
Keep checkout and shipment creation disabled during the initial deployment and
enable them only after the live payment/refund and shipment pilot succeeds.
Keep production SMTP credentials deferred until the same controlled cutover.
