# Day 10 clean-room release ledger

## Candidate identity

- Branch: `day10-closure`
- Candidate commit: _pending_
- Final tag: `lumeine-day10-closed` — create only after every gate below passes.
- Node: _pending_
- npm: _pending_
- MySQL: _pending_
- Mailpit: _pending_
- OS/browser versions: _pending_

## Clean-room proof

| Gate | Run 1 | Run 2 | Evidence |
|---|---|---|---|
| Fresh local clone + `npm ci` | ☐ | ☐ | |
| Empty DB migration `0000–0006` + double seed | ☐ | ☐ | |
| `npm run verify:day10` | ☐ | ☐ | |
| MySQL backup, deliberate test-DB loss and clean restore | ☐ | ☐ | |
| Database/Mailpit down, slow/offline, process crash/restart drills | ☐ | ☐ | |
| Dependency, secret and security scan | ☐ | ☐ | |
| Automated Chromium/Firefox/WebKit matrix | ☐ | ☐ | |
| PC Chrome/Edge/Firefox manual spot-check | ☐ | ☐ | |
| Real iPhone Safari + VoiceOver proof | ☐ | ☐ | |

Any failure between Run 1 and Run 2 resets the consecutive-pass count.

## Final measurements

- Exact test total: _pending_
- LCP mobile median of three: _pending_ (gate ≤ 2.5s)
- CLS mobile median of three: _pending_ (gate ≤ 0.1)
- INP mobile median of three: _pending_ (gate ≤ 200ms)
- Critical/serious axe violations: _pending_ (gate 0)
- Console errors: _pending_ (gate 0)
- Unintended 4xx/5xx: _pending_ (gate 0)
- Broken assets: _pending_ (gate 0)
- Open P0–P3 ledger entries: _pending_ (gate 0)

## Explicitly out of scope after closure

- Functional admin catalogue/order/inventory screens beyond the overview/status foundation.
- Storefront migration from device-local prototype state to commerce APIs.
- Real Razorpay, Shiprocket, hosted SMTP, domain, hosting and production publishing.
