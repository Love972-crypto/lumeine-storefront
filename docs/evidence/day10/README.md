# LUMEINE Day 1–10 closure evidence

This directory is the immutable evidence index for the Day 1–10 closure candidate. Generated reports and screenshots must be tied to the exact candidate commit recorded in `release-ledger.md`.

## Evidence commands

The only final automated closure command is:

```text
npm run verify:day10
```

It requires Node 22.23.1+ (below Node 23) and npm 10.9.8+ (below npm 11). With no mode variable it runs the complete fail-fast sequence: environment parity, patch integrity, tracked/untracked source secret scan, zero-warning lint, typechecks, all builds, all unit/contract tests, guarded real-MySQL migration/seed/concurrency/backup/restore proof, real local SMTP rendering, dependency audit, the full Playwright matrix, screenshot capture and the median-of-three performance gate. The verifier reuses healthy browser services or starts and later stops only the service processes it owns. Performance is measured from the completed production build on an owned loopback server at port 3100, never from the development server.

The local inbox prefers the official Mailpit binary/container. On guarded Windows native launch/readiness failure, the launcher uses the repository's disclosed, loopback-only Node fallback; the observed host failure is Smart App Control/WDAC rejecting the authentic but unsigned executable. That fallback persists captured mail and implements only the Mailpit v1 endpoints exercised by the product tests. The evidence report records and validates the active engine; it must never call the fallback native Mailpit. See `mail-capture-policy.md` for the observed policy evidence and boundary.

For a targeted development retest only, explicitly set `DAY10_VERIFY_MODE=quick`. A quick result is recorded as non-closure evidence. It retains the isolated ephemeral SMTP/API harness, but omits shared MySQL/inbox readiness, the five-template shared-inbox integration, the full cross-browser matrix, screenshot capture and performance. An unset mode always means `full`.

Each run writes `runs/<timestamp>-<commit>/verification.json`, per-gate logs, exact observed test counts, the Git commit plus dirty-tree digests, Node/npm/OS versions and gate durations. `verification-latest.json` is a convenience copy; the timestamped run is the authoritative artifact.

The following commands remain useful for targeted diagnosis, not final closure:

```text
npm run test:e2e
npm run evidence:catalogue
npm run evidence:capture
npm run evidence:performance
```

The final `npm run verify:day10` command owns the complete typecheck, zero-warning lint, build, contract, database, API, browser, dependency and evidence sequence. The commands above remain individually runnable for targeted retests.

## Generated outputs

- `generated/catalogue-media-report.json` — deterministic catalogue/media mapping and asset hashes.
- `generated/product-card-contact-sheet.webp` — 48 card crops for visual crop review.
- `generated/product-detail-contact-sheet.webp` — 48 contained garment views for mapping review.
- `generated/collection-hero-contact-sheet.webp` — all 11 collection hero candidates.
- `screenshots/manifest.json` — automated PC/mobile/tablet screenshot inventory plus browser issues.
- `generated/mobile-performance.json` — median-of-three LCP/CLS/INP proof under the declared mobile profile.
- `playwright-report/results.json` — exact browser test result inventory.
- `playwright-artifacts/` — failure traces, screenshots and retained failure videos only.

Generated folders are evidence, not source. Recreate them for the final candidate rather than reusing stale output.

## Human acceptance boundary

Automated WebKit emulation is not physical Safari. Final closure remains pending until the real-iPhone rows in `manual-device-checklist.md` are completed and the recording is linked in `release-ledger.md`.
