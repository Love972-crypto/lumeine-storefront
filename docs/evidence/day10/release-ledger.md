# Day 10 release ledger

This ledger separates automated candidate qualification from human device
acceptance. An automated WebKit result is never entered as physical-iPhone
proof, and a historical targeted run is never entered as a frozen-candidate
full pass.

## Candidate identity

- Branch: `day10-closure`
- Candidate commit: _pending_
- Candidate build ID: _pending_
- Final tag: `lumeine-day10-closed` — create only after automated qualification
  and the manual acceptance below both pass.
- Node: _pending_
- npm: _pending_
- MySQL: _pending_
- Mail-capture engine: _pending_
- Windows and installed PC browser versions: _pending_

## Automated qualification — two chronological full runs

These rows cover automation only. The verifier automatically chooses the latest
preceding full report; Run 2 must therefore follow Run 1 without an intervening
full failure. Both reports must name the same commit and build ID, and one run
must come from `npm run verify:day10:clean-room`.

Normal sequence: commit the candidate, run the clean-room wrapper as Run 1, then
run `npm run verify:day10` in the source repository as Run 2. The wrapper imports
Run 1 so the second command can validate it as the chronological predecessor.

| Field | Full run 1 | Full run 2 |
|---|---|---|
| Started/completed UTC | _pending_ | _pending_ |
| Candidate commit | _pending_ | _pending_ |
| Candidate build ID | _pending_ | _pending_ |
| Timestamped `verification.json` | _pending_ | _pending_ |
| Report SHA-256 | _pending_ | _pending_ |
| `npm run verify:day10` result | ☐ | ☐ |
| Exact passed/failed/skipped/todo/flaky totals | _pending_ | _pending_ |
| Empty DB migration `0000–0006` + double seed | ☐ | ☐ |
| MySQL backup/loss/clean-restore evidence + SHA-256 | _pending_ | _pending_ |
| Database/Mailpit down, offline, timeout and restart drills | ☐ | ☐ |
| Dependency, source-secret and integrity scans | ☐ | ☐ |
| Declared automated Chromium/Firefox/WebKit projects | ☐ | ☐ |
| Screenshot/performance artifact hashes | _pending_ | _pending_ |
| Final service cleanup and owned-port release | ☐ | ☐ |

## Machine-validated fresh-clone / `npm ci` provenance

Populate these fields from the successful
`npm run verify:day10:clean-room` output and its retained provenance directory.
The wrapper and full verifier create and cross-check the separate clone,
checkout, install logs, lock hash, commit, source/origin identity and exit codes;
a manually set `DAY10_CLEAN_ROOM=1` is not accepted.

- Associated full run: _pending_
- Wrapper command/result: _pending_
- Fresh clone absolute path: _pending_
- Retained provenance directory: _pending_
- `clean-room-provenance.json` path and SHA-256: _pending_
- Clone command, completion log and SHA-256: _pending_
- Checkout commit: _pending_
- Checkout log SHA-256: _pending_
- `npm ci` command, exit code, log and SHA-256: _pending_
- `package-lock.json` SHA-256: _pending_
- Imported timestamped report path and SHA-256: _pending_
- Wrapper start/completion UTC: _pending_

## Manual PC browser acceptance — once on the frozen candidate

Manual PC checks are one acceptance pass after automated qualification, not a
second copy of every automated run.

| Field | Chrome | Edge | Firefox |
|---|---|---|---|
| Browser version | _pending_ | _pending_ | _pending_ |
| Tester and local date/time | _pending_ | _pending_ | _pending_ |
| Candidate commit/build ID | _pending_ | _pending_ | _pending_ |
| Checklist result | ☐ | ☐ | ☐ |
| Screenshot/recording path | _pending_ | _pending_ | _pending_ |
| Evidence SHA-256 | _pending_ | _pending_ | _pending_ |

## Real iPhone Safari + VoiceOver acceptance — once

- Device model: _pending_
- iOS version/build: _pending_
- Safari version: _pending_
- Tester: _pending_
- Test date/time and timezone: _pending_
- Candidate commit: _pending_
- Candidate build ID: _pending_
- Portrait recording path: _pending_
- Portrait recording SHA-256: _pending_
- Landscape recording path: _pending_
- Landscape recording SHA-256: _pending_
- Completed device-checklist path: _pending_
- VoiceOver verdict: ☐ Pass / ☐ Fail / ☐ Not run
- VoiceOver notes/evidence path and SHA-256: _pending_
- Overall physical-device acceptance: ☐ Pass / ☐ Fail

The 3 August reproduction video is defect evidence only, not post-fix
acceptance. Path:
`C:\Users\lovrpreet singh\Downloads\WhatsApp Video 2026-08-03 at 15.26.20.mp4`.
SHA-256:
`2D6B5864B85BE57A38C9ED78A6A10E1AFFF34D34FFA1867A0BCF765F2678A266`.

## Final measurements

- Exact automated test total: _pending_
- LCP mobile median of three: _pending_ (gate ≤ 2.5s)
- CLS mobile median of three: _pending_ (gate ≤ 0.1)
- INP mobile median of three: _pending_ (gate ≤ 200ms)
- Critical/serious axe violations: _pending_ (gate 0)
- Console errors: _pending_ (gate 0)
- Unintended 4xx/5xx: _pending_ (gate 0)
- Broken assets: _pending_ (gate 0)
- Open or merely fixed P0–P3 ledger entries: _pending_ (gate 0)

## Release decision

- Automated two-run qualification: ☐ Pass / ☐ Fail / ☐ Pending
- Machine-validated fresh-clone provenance: ☐ Pass / ☐ Fail / ☐ Pending
- Manual PC acceptance: ☐ Pass / ☐ Fail / ☐ Pending
- Real iPhone Safari + VoiceOver acceptance: ☐ Pass / ☐ Fail / ☐ Pending
- Final tag authorized: ☐ Yes / ☐ No
- Approver and date: _pending_

## Explicitly out of scope after closure

- Functional admin catalogue/order/inventory screens beyond the overview/status foundation.
- Storefront migration from device-local prototype state to commerce APIs.
- Real Razorpay, Shiprocket, hosted SMTP, domain, hosting and production publishing.
