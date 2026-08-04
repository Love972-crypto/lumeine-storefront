# Daily device proof checklist

Record evidence filenames, hashes, candidate identity, browser/device versions,
tester, and date. Never convert an unchecked item into a pass from automated
emulation. The daily table is a work log; only the final frozen-candidate
acceptance recorded below is a release gate.

## Daily proof

| Day | PC Chrome | PC Edge | PC Firefox | Real iPhone Safari | Notes / evidence path |
|---|---|---|---|---|---|
| 1 | ☐ | ☐ | ☐ | ☐ | |
| 2 | ☐ | ☐ | ☐ | ☐ | |
| 3 | ☐ | ☐ | ☐ | ☐ | |
| 4 | ☐ | ☐ | ☐ | ☐ | |
| 5 | ☐ | ☐ | ☐ | ☐ | |
| 6 | ☐ | ☐ | ☐ | ☐ | |
| 7 | ☐ | ☐ | ☐ | ☐ | |
| 8 | ☐ | ☐ | ☐ | ☐ | |
| 9 | ☐ | ☐ | ☐ | ☐ | |
| 10 / RC | ☐ | ☐ | ☐ | ☐ | |

## Real iPhone Safari final recording

- Device model: ____________________
- iOS version/build: ____________________
- Safari version: ____________________
- Candidate commit: ____________________
- Candidate build ID: ____________________
- Portrait recording path: ____________________
- Portrait recording SHA-256: ____________________
- Landscape recording path: ____________________
- Landscape recording SHA-256: ____________________
- Tester: ____________________
- Date/time and timezone: ____________________

The recording must show:

- Cold load, Safari address-bar collapse and page restoration after leaving/returning.
- Thread `01 → 05` driven by finger scrolling, ending on the complete garment.
- Fashion Stage `01 → 06`, including swipe/scroll and the skip control.
- Header theme, menu focus/close, Search, filters, Quick Add and Wishlist persistence.
- Bag quantity/size editing, shipping total, checkout validation and success page.
- Portrait and 844×390-equivalent landscape rotation without frozen pinning or horizontal overflow.
- Reduced Motion enabled: static full-garment experience with all actions usable.

## VoiceOver spot-check

- ☐ Page title and landmarks are announced.
- ☐ Product names, prices, sizes, Wishlist and Quick Add have meaningful labels.
- ☐ Menu/dialog focus remains inside and returns to its trigger.
- ☐ Checkout errors are announced and focus is not lost.
- ☐ Decorative imagery is ignored; garment imagery is described.

- VoiceOver verdict: ☐ Pass / ☐ Fail / ☐ Not run
- VoiceOver notes/evidence path: ____________________
- VoiceOver evidence SHA-256: ____________________
- Overall real-iPhone acceptance: ☐ Pass / ☐ Fail

## Baseline reproduction evidence — not acceptance

The pre-fix 3 August recording documents D10-010 only. It cannot satisfy any
unchecked final row:

- Path: `C:\Users\lovrpreet singh\Downloads\WhatsApp Video 2026-08-03 at 15.26.20.mp4`
- SHA-256: `2D6B5864B85BE57A38C9ED78A6A10E1AFFF34D34FFA1867A0BCF765F2678A266`
