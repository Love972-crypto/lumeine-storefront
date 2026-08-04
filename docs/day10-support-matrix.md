# Declared Day 10 support matrix

## Browser and viewport coverage

- Chromium, Firefox, WebKit automation; PC Chrome, Edge, Firefox; physical iPhone Safari acceptance.
- 320×568, 390×844, 412×915, 768×1024, 820×1180, 844×390, 1366×768, 1440×900, and 1920×1080.
- Mouse, touch, keyboard-only, 200% zoom/reflow, reduced motion, portrait/landscape, slow network, offline, and process restart.

## Offline boundary

- Offline coverage begins after a storefront page has loaded and hydrated. Device-local Bag and Wishlist interactions remain available on that page.
- An internal navigation attempt while offline stays on the usable current page and announces that reconnection is required.
- A cold offline visit or hard reload is outside the Day 1â€“10 contract because this release does not install a service worker or advertise PWA/offline-shell support.

## Route coverage

- Storefront: homepage, shop, 11 collections, 48 products, search, wishlist, Bag, checkout, success, story, and help (68 variants).
- Admin: overview and status only for the written Day 1–10 boundary.
- API: every registered public, admin, webhook, and internal route must match the shared route/OpenAPI registry.

## Closure definition

Closure means zero known reproducible P0–P3 defects in this declared matrix. Physical iPhone acceptance remains explicitly user-observed evidence and is never inferred from emulation.
