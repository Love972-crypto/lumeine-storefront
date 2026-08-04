# Day 1–10 defect closure ledger

The matching row in `docs/day10-issue-ledger.md` supplies each defect's ID,
severity, reproduction evidence, root cause, and regression-test description.
This file supplies the remaining mandatory closure fields. Together those two
tables form one record; neither table may be used alone to claim closure.

“Could not reproduce” is an investigation state, not a closure state. A
targeted green result is not `Verified`. Pending is an explicit failing release
condition, not an omitted field.

## Mandatory closure evidence

| ID | Formal state | First failing gate/run ID | Fix commit | Targeted retest command + result | Cumulative full-run ID | Affected-device retest |
|---|---|---|---|---|---|---|
| D10-001 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Not applicable to UI; restart proof pending full run |
| D10-002 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Not applicable to UI |
| D10-003 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Not applicable to UI |
| D10-004 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Not applicable to UI |
| D10-005 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Checkout device proof pending |
| D10-006 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Restart/recovery proof pending full run |
| D10-007 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Not applicable to UI |
| D10-008 | Open — closure record incomplete | Historical baseline; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Independent service-start proof pending full run |
| D10-009 | Open — full matrix pending | Quick run `2026-08-04T08-19-38-998Z-14d86e3f06cb` is diagnostic only | Pending frozen commit | Quick 111 pass/1 skip only; full command pending | Pending | Installed PC browsers and real iPhone pending |
| D10-010 | Open — physical retest pending | Baseline iPhone video SHA-256 `2D6B5864B85BE57A38C9ED78A6A10E1AFFF34D34FFA1867A0BCF765F2678A266` | Pending frozen commit | Automated targeted proof pending candidate report | Pending | New portrait/landscape iPhone recording and VoiceOver pending |
| D10-011 | Open — closure record incomplete | Historical baseline lint; exact run ID pending | Pending frozen commit | Historical zero-warning result only; candidate command pending | Pending | Not applicable to UI |
| D10-012 | Open — two full reports pending | Historical stale evidence audit; exact run ID pending | Pending frozen commit | Quick timestamped report proves mechanism only | Pending | Candidate-bound manual evidence pending |
| D10-013 | Open — closure record incomplete | Historical MySQL migration failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; regenerated MySQL evidence pending | Pending | Not applicable to UI |
| D10-014 | Open — closure record incomplete | Historical MySQL migration failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; regenerated MySQL evidence pending | Pending | Not applicable to UI |
| D10-015 | Open — closure record incomplete | Historical API timeout; exact run ID pending | Pending frozen commit | Historical targeted proof only; exact candidate command pending | Pending | Not applicable to UI |
| D10-016 | Open — closure record incomplete | Historical dependency/lint failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate audit pending | Pending | Not applicable to UI |
| D10-017 | Open — closure record incomplete | Historical LAN/browser console failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate browser report pending | Pending | Installed PC browser retest pending |
| D10-018 | Open — closure record incomplete | Historical MySQL repository failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; regenerated MySQL evidence pending | Pending | Not applicable to UI |
| D10-019 | Open — closure record incomplete | Historical MySQL concurrency failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; regenerated race evidence pending | Pending | Not applicable to UI |
| D10-020 | Open — visual acceptance pending | Historical contact-sheet review; exact run ID pending | Pending frozen commit | Historical regenerated sheets only; candidate artifact hashes pending | Pending | Candidate PC/mobile crop review pending |
| D10-021 | Open — candidate browser proof pending | Historical dev-watcher reproduction; exact run ID pending | Pending frozen commit | Historical Chromium count is non-authoritative | Pending | Candidate PC/browser stability proof pending |
| D10-022 | Open — closure record incomplete | Historical browser font failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate browser report pending | Pending | PC/mobile font proof pending full/manual runs |
| D10-023 | Open — closure record incomplete | Historical Wishlist hydration race; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate browser report pending | Pending | Desktop/mobile persistence proof pending |
| D10-024 | Open — closure record incomplete | Historical offline hard-reload mismatch; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate browser report pending | Pending | Hydrated offline PC/mobile proof pending |
| D10-025 | Open — closure record incomplete | Historical loopback metadata failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate route report pending | Pending | Not applicable beyond automated route proof |
| D10-026 | Open — closure record incomplete | Historical production asset 404; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate compiled-service proof pending | Pending | Installed PC browser proof pending |
| D10-027 | Open — closure record incomplete | Historical Windows build failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; wrapper-owned clean-clone build pending | Pending | Windows host proof pending clean-room run |
| D10-028 | Open — accessibility proof pending | Historical quick browser accessibility failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate axe/touch report pending | Pending | Keyboard and real-iPhone VoiceOver pending |
| D10-029 | Open — closure record incomplete | Historical admin hydration failure; exact run ID pending | Pending frozen commit | Historical targeted proof only; candidate admin report pending | Pending | PC/tablet/mobile admin proof pending |
| D10-030 | Open — candidate route proof pending | Historical alternate-port route failure; exact run ID pending | Pending frozen commit | Historical route total is non-authoritative | Pending | Automated route proof pending |
| D10-031 | Open — candidate performance proof pending | Historical slow-4G performance run; exact run ID pending | Pending frozen commit | Historical medians only; candidate median-of-three pending | Pending | Candidate mobile viewport proof pending |
| D10-032 | Open — full inbox proof pending | Failed full run `2026-08-04T06-32-01-055Z-14d86e3f06cb` | `14d86e3f06cb6999ca0f8cd4eb7a7e6455bdcf95` for fallback hardening; later candidate pending | Fallback harness targeted proof exists; full shared-inbox run pending | Pending | Windows policy/fallback proof pending candidate full run |
| D10-033 | Open — build-bound identity pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | Occupied-port/cleanup targeted proof only; runtime-spoof negative pending | Pending | Compiled storefront/admin/API proof pending |
| D10-034 | Open — full/browser acceptance pending | Historical BFCache regression; exact run ID pending | Pending frozen commit | Targeted installed Chrome/Edge and emulated fallback proof only | Pending | Frozen PC browsers and real iPhone pending |
| D10-035 | Open — full/browser acceptance pending | Historical mobile offline regression; exact run ID pending | Pending frozen commit | Targeted mobile browser proof only | Pending | Frozen mobile projects and real iPhone pending |
| D10-036 | Open — verifier hardening pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | Wrapper-created provenance, bare-flag rejection and automatic chronological predecessor selection are implemented; exact candidate/full evidence remains pending | Pending | Full cleanup and wrapper-owned clean-room evidence pending |
| D10-037 | Open — cumulative/device proof pending | Failed quick run `2026-08-04T08-55-58-772Z-14d86e3f06cb` | Pending fix commit | `npm exec playwright -- test tests/e2e/accessibility.spec.ts --project=chromium-1366x768 --grep "zero critical/serious axe violations: /story$"`: 1/1 passed | Pending | Full Chromium/Firefox/WebKit matrix and manual PC/physical-iPhone acceptance pending |
| D10-038 | Open — frozen browser proof pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | Loopback URL pinning, owned-service identity and strict `expectedStatus`/skip parsing are implemented; behavioral mutation proof remains part of the candidate full run | Pending | Full managed browser matrix pending; physical iPhone remains separate and pending |
| D10-039 | Open — full project/manifest proof pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | Runtime project-contract test and frozen 113-test manifest SHA-256 enforcement are implemented; all 13 projects have not yet passed on a frozen commit | Pending | Installed Chrome/Edge/Firefox and physical iPhone acceptance pending |
| D10-040 | Open — crash/two-run proof pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | Preflight attempt creation, atomic report replacement and fail-closed malformed latest-attempt selection are implemented; killed/preflight-failure and consecutive full-run proof pending | Pending | Not applicable to UI; wrapper/interrupt recovery proof pending |
| D10-041 | Open — Oracle MySQL evidence pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | `VERSION()`/`@@version_comment` vendor gate is implemented; a frozen full report recording Oracle MySQL 8.4.x is pending | Pending | Not applicable to UI |
| D10-042 | Open — fresh visual/performance proof pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | Exact 16-capture freshness/dimension/hash checks and independent three-run performance recomputation are implemented; candidate artifacts/results pending | Pending | PC/mobile/tablet crop review and real-iPhone acceptance pending |
| D10-043 | Open — cumulative graceful-cleanup proof pending | Pre-freeze verifier review of forced Windows cleanup and terminal log ordering; exact run ID pending | Pending frozen commit | `npm run build --workspace @lumeine/api` passed; `npm run test:compiled-processes --workspace @lumeine/api` passed 2/2 and `npm test --workspace @lumeine/api` passed 63/63; verifier-owned shutdown, completion-log and final secret-scan proof remains pending in a full report | Pending | Not applicable to UI; compiled API/worker restart and cleanup evidence pending full run |
| D10-044 | Open — clean-room interruption proof pending | Pre-freeze verifier review; exact run ID pending | Pending frozen commit | `node --check scripts/run-day10-clean-room.mjs` and zero-warning targeted ESLint passed; persistent signal/child-tree logic and unambiguous output fields still require a frozen wrapper run and interruption drill | Pending | Not applicable to UI; retained clean-room terminal evidence pending |
| D10-045 | Open — frozen terminal-commit proof pending | Adversarial verifier review found pre-attempt throws, missing publication commit, signal-only liveness gaps and reachable log handles | Pending frozen commit | Invalid-mode run `2026-08-04T10-14-59-400Z-attempt` exited 1 with a durable failed full report and passed cleanup; syntax and zero-warning targeted ESLint passed; a hash-committed green candidate run is pending | Pending | Not applicable to UI; kill/signal and service-cleanup proof pending frozen gate |
| D10-046 | Open — frozen cumulative shutdown proof pending | Adversarial compiled-process review found unbounded/reordered failure cleanup | Pending frozen commit | `npm test --workspace @lumeine/api`: 63/63 passed; `npm run test:compiled-processes --workspace @lumeine/api`: 2/2 passed including injected close failure, leaked-handle deadline and child `close` proof | Pending | Not applicable to UI; compiled API/worker shutdown evidence pending full run |
| D10-047 | Open — full browser/device proof pending | Quick runs `2026-08-04T09-47-52-174Z-attempt` and `2026-08-04T10-23-07-461Z-attempt` passed browser assertions but failed terminal service-log scan on lazy-image `Premature close` | Pending frozen commit | Post-fix quick `2026-08-04T10-52-13-560Z-attempt` passed 20/20 gates and 210 pass/1 approved skip with exact runtime hash, zero service-log findings, clean shutdown and valid terminal commit | Pending | Full PC/browser matrix and physical-iPhone acceptance remain pending |
| D10-048 | Open — frozen full proof pending | Packaging review found root postinstall/start depended on development-only Vinext/cross-env | Pending frozen commit | Node 22 targeted proof passed: clean `npm ci --omit=dev`, exact patched-runtime SHA-256 check, zero-vulnerability audit, prebuilt `npm start`, homepage and seven compiled assets HTTP 200; post-fix quick `2026-08-04T10-52-13-560Z-attempt` then passed 20/20 gates | Pending | Not applicable to UI beyond the prebuilt storefront start/browser probe |

## Severity contract

- **P0:** security compromise, destructive data loss, money/stock corruption, or service cannot start.
- **P1:** checkout/order/admin critical journey blocked, overselling/duplicate effects, or a supported route/device unusable.
- **P2:** major interaction, accessibility, responsive, provider-recovery or evidence failure with a workaround.
- **P3:** reproducible visual/content/polish defect inside the declared matrix.

## Closure states

1. **Open:** reproducible evidence exists, or any mandatory closure field is pending.
2. **Fixed:** root-cause change and an exact targeted regression are committed and linked.
3. **Verified:** targeted, cumulative, and every applicable affected-device retest are green on the same frozen candidate lineage.

The final release gate requires zero Open or merely Fixed P0–P3 entries. Update
rows only from timestamped evidence; do not bulk-convert them from a summary
statement or an emulated device result.
