# Local mail-capture policy evidence

## Observed blocker

The Mailpit `v1.30.6` Windows executable at the Day-10 toolchain path
has SHA-256 `4284D4F2C070E088815D0D6E02FC7CC2A5409605D335921FEA50FA44162320E4`.
It has no `Zone.Identifier` stream and is not Authenticode-signed.

Windows Code Integrity event 3077 (record 3012578, observed 2026-08-04
10:54:55 local time) names that exact executable and policy
`VerifiedAndReputableDesktop`. Correlated events 3089 and 3118 report zero
signatures and a Smart App Control block. The local policy state is enforced.
This establishes the immediate image-launch rejection as an operating-system
trust decision and rules out Mark-of-the-Web as its cause. It does not claim
that every native runtime argument has been certified under an allowing policy.

## Closure behaviour

The launcher does not weaken or bypass Windows security policy. It attempts
native Mailpit first and, on guarded native launch/readiness failure, starts
`scripts/day10-mail-capture.mjs` with the already-pinned Node 22 executable.
The fallback:

- binds HTTP and SMTP only to `127.0.0.1`;
- persists up to 500 captured messages outside the repository;
- implements `GET /api/v1/info`, `GET /api/v1/messages`, and
  `GET /api/v1/message/:id`;
- records its provider identity as `node-fallback` in runtime status and master
  evidence, never as native Mailpit;
- is regression-tested for real SMTP delivery, UTF-8/HTML parsing, API shape,
  copy-on-write recovery after a failed disk write, persistence across restart,
  authenticated graceful shutdown, and exact PID/path/start-time ownership
  before any forced process stop.

Native Mailpit through the version-tagged Compose image remains the preferred
exact path when an administrator enables WSL2 plus signed Docker Desktop, or
when an approved signed native build becomes available. Compose stores its
explicit `/data/mailpit.db` in the `lumeine_mailpit` named volume. The master
gate reports persistence only after a unique message survives a restart of the
exact tracked fallback or owned Compose service. A fallback pass proves only
the explicitly listed SMTP/API subset; it is not evidence that the native
Mailpit executable ran on this host.
