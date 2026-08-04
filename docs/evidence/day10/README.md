# LUMEINE Day 1–10 closure evidence

This directory indexes evidence for the Day 1–10 closure candidate. A completed
`runs/<timestamp>-<commit>/` directory is append-only evidence. Convenience
pointers and regenerated outputs such as `verification-latest.json`,
`generated/`, `playwright-report/`, and `screenshots/` are mutable working
artifacts and are not authoritative by themselves. Every accepted artifact
must be tied to the exact candidate commit and build ID in `release-ledger.md`.

## Evidence commands

The only final automated closure command is:

```text
npm run verify:day10
```

It requires Node 22.23.1+ (below Node 23) and npm 10.9.8+ (below npm 11). With no mode variable it runs the complete fail-fast sequence: environment/source parity, tracked/staged/untracked source integrity, candidate-source secret scan, zero-warning lint, typechecks, all builds, all unit/contract tests, guarded real-MySQL migration/seed/concurrency/backup/restore proof, real local SMTP rendering, dependency audit, the full Playwright matrix, screenshot capture and the median-of-three performance gate. Ports 3000, 3001, 4000 and 4001 must be free: the verifier refuses stale or unowned browser services and starts the storefront, admin, compiled API and compiled worker with the exact Git commit and candidate build fingerprint. API and worker cleanup must use the fresh verifier-owned loopback closure secret, return HTTP 202, emit the required completion event, exit zero and release their ports; emergency tree termination fails that proof. Service logs are closed and error-checked before the terminal evidence secret scan. Performance is measured from a separately rebuilt, identity-probed production storefront on owned loopback port 3100, never from a development or stale server.

The local inbox prefers the official Mailpit binary/container. On guarded Windows native launch/readiness failure, the launcher uses the repository's disclosed, loopback-only Node fallback; the observed host failure is Smart App Control/WDAC rejecting the authentic but unsigned executable. That fallback persists captured mail and implements only the Mailpit v1 endpoints exercised by the product tests. Evidence must report its engine as `node-fallback`; it must never label that fallback as native Mailpit. See `mail-capture-policy.md` for the observed policy evidence and boundary.

For a targeted development retest only, explicitly set `DAY10_VERIFY_MODE=quick`. A quick result is recorded as non-closure evidence. It retains the isolated ephemeral SMTP/API harness, but omits shared MySQL/inbox readiness, the five-template shared-inbox integration, the full cross-browser matrix, screenshot capture and performance. An unset mode always means `full`.

Each run writes `runs/<timestamp>-<commit>/verification.json`, per-gate logs, exact observed test counts, the Git commit plus candidate build fingerprint and dirty-tree digests, Node/npm/OS versions, artifact hashes/timestamps, service identities, cleanup proof and gate durations. `verification-latest.json` is a convenience copy; the timestamped run is the authoritative artifact. Generated reports must be newer than the gate that consumes them, so stale Playwright, catalogue, screenshot or performance JSON cannot make a run green.

Final automated closure requires the latest two chronological full reports for
the same commit/build ID and one of them must be machine-verified clean-room
evidence. Any intervening full failure resets the sequence. The verifier selects
the latest preceding full report itself; `DAY10_PREDECESSOR_REPORT` is rejected,
so an operator cannot point around a failure.

Run the required clean-room pass only through:

```text
npm run verify:day10:clean-room
```

The wrapper requires the candidate source to be committed, creates a separate
no-hardlink clone, checks out the exact commit, runs `npm ci`, hashes the clone,
checkout and install logs plus `package-lock.json`, and then runs the full gate
inside that clone. The full verifier cross-checks the producer, clone/source
paths, origin, commit, commands, exit codes and hashes before accepting the
provenance. A bare `DAY10_CLEAN_ROOM=1` without wrapper-owned provenance fails.
After a pass, the wrapper retains the clone/provenance directory and imports the
timestamped run and generated evidence into the source repository. Record those
machine-produced paths and hashes in `release-ledger.md`. One full pass remains
diagnostic evidence and does not complete automated qualification.

The wrapper retains persistent signal handlers and child-tree ownership until
terminal evidence is written. Its summary exposes `commandPassed`,
`automatedTwoRunQualified`, `automatedCandidatePassed`, `finalClosureEligible`,
`consecutiveFullRuns`, and `physicalIphoneProof` separately. A successful wrapper
command is therefore not a claim that two-run qualification or physical-iPhone
acceptance is complete.

Use this release sequence after committing the frozen candidate:

1. Run `npm run verify:day10:clean-room`; its imported report becomes full run 1.
2. Without another full run in between, run `npm run verify:day10` in the source
   repository; it automatically evaluates the imported run as its chronological
   predecessor.
3. Record both timestamped report paths/hashes and the retained clean-room
   provenance in the release ledger.

A quick development run does not count as a full predecessor. A failed full run
between the two passes resets qualification.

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

Generated folders are not source and their top-level copies are mutable.
Recreate them for the final candidate, then rely on the hashed copy referenced
by its timestamped run instead of reusing stale output.

## Human acceptance boundary

Automated WebKit emulation is not physical Safari. Final closure remains pending until the real-iPhone rows in `manual-device-checklist.md` are completed and the recording is linked in `release-ledger.md`.
