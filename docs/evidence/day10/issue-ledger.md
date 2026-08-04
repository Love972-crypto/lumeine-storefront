# Day 1–10 defect ledger

No defect may be closed without all required fields. “Could not reproduce” is an investigation state, not a closure state.

| ID | Severity | State | First failing gate | Reproduction evidence | Root cause | Fix commit | Regression test | Targeted retest | Cumulative retest | Affected-device retest |
|---|---|---|---|---|---|---|---|---|---|---|
| _Add `LUM-D10-###`_ | P0–P3 | Open / Fixed / Verified | Day and command | Screenshot, trace or log path | Technical cause, not symptom | Commit SHA | Exact test file/name | Command + result | Full-gate run ID | Device + evidence path |

## Severity contract

- **P0:** security compromise, destructive data loss, money/stock corruption, or service cannot start.
- **P1:** checkout/order/admin critical journey blocked, overselling/duplicate effects, or a supported route/device unusable.
- **P2:** major interaction, accessibility, responsive, provider-recovery or evidence failure with a workaround.
- **P3:** reproducible visual/content/polish defect inside the declared matrix.

## Closure states

1. **Open:** reproducible evidence captured.
2. **Fixed:** root-cause change and targeted regression test committed.
3. **Verified:** targeted, cumulative and affected-device retests are green on the same candidate lineage.

The final release gate requires zero Open or merely Fixed P0–P3 entries.
