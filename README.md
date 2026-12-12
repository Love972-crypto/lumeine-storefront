# LUMEINE Storefront

A cinematic online-shop prototype for **LUMEINE**, a concept Indian ethnic and fusion fashion label for women and teens. It is a full browse-to-checkout experience (catalogue, filters, product pages, bag, wishlist, demo checkout) built with Next.js-style routes running on [vinext](https://github.com/cloudflare/vinext) and Cloudflare Workers.

![Node](https://img.shields.io/badge/Node.js-%E2%89%A522.13-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Next.js API](https://img.shields.io/badge/Next.js%20API-16-000000?logo=nextdotjs&logoColor=white)
![vinext](https://img.shields.io/badge/vinext-Vite%208-646CFF?logo=vite&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-ScrollTrigger-88CE02?logo=greensock&logoColor=black)

> **This is a demonstration storefront.** No payment is taken and no order is sent anywhere. The collection, product copy, models and imagery are original AI-created concepts (this is stated on the site's own Help page).

---

## What problem it solves / who it is for

LUMEINE is a design and engineering prototype. It shows how a premium Indian fashion brand could present a small, curated collection online:

- **For the brand / design team:** a working, clickable reference for look-and-feel, page structure, copy tone and shopping flow before any real backend is built.
- **For developers:** a compact example of a server-rendered storefront on Cloudflare Workers with no database, where all shopping state lives safely in the visitor's browser.
- **For shoppers (demo visitors):** a realistic experience — browse 18 pieces across 6 collections, filter, pick colour and size, save to a wishlist, fill a bag and walk through checkout.

## Features

| Feature | What it does |
| --- | --- |
| Scroll-driven hero | `ThreadRevealHero` uses GSAP ScrollTrigger to zoom from a macro shot of zari thread, to a detail shot, to the full campaign image while copy fades in and out. It is switched off when the visitor prefers reduced motion. |
| Home page editorial | Manifesto, "Festive Atelier" feature, collection cards, a 4-look lookbook, craft section, closing campaign and a trust strip (sizing, delivery, exchange promises). |
| Catalogue (`/shop`) | Shows all 18 products from the in-code catalogue with a result count. |
| Filters and sort | A plain HTML `GET` form filters by text search, category, occasion, size, colour and maximum price, and sorts by featured (bestsellers first), newest, or price low/high. Filters live in the URL, so results are shareable and work without JavaScript. |
| Search (`/search`) | Free-text search across name, category, description, fabric, fit, colour names, occasions and tags. |
| Collections (`/collections/[slug]`) | Six collections: Suit Sets, Kurta Sets, Lehengas, Fusion, Contemporary Sarees and a tag-based Teen Edit. |
| Product page (`/product/[slug]`) | Image gallery with thumbnails and previous/next, colour and size pickers, quantity, wishlist heart, and tabs for story / details / delivery. |
| Bag (`/cart`) | Change quantity (1–10) or size, remove a line, or move it to the wishlist. Changing size merges lines that become duplicates. |
| Wishlist (`/wishlist`) | Saved products, toggled from cards and product pages. |
| Demo checkout (`/checkout`) | Contact, address and delivery form with browser validation. Shipping is ₹149 below ₹2,999 and free above. On submit it creates a local reference like `LM12345678`, clears the bag and goes to `/order/success`. Nothing is sent to a server. |
| Persistent local state | Bag and wishlist are saved in `localStorage`, validated against the catalogue on load, and synced across open tabs through the `storage` event. |
| Help and Story pages | Size guide, shipping, returns, garment care, FAQ, and the brand story. |
| Accessible header | Skip link, mobile menu dialog with focus trap and Escape to close, live bag and wishlist counts. |
| SEO metadata | Title template, description, Open Graph and Twitter card using `/og.png`, with the base URL worked out from the request host. |
| Image pipeline | `npm run images:optimize` turns high-resolution PNG masters into sized WebP files using `sharp`. |

## How it works

```mermaid
flowchart LR
    V["Visitor's browser"] -->|"HTTP request"| W["Cloudflare Worker<br/>worker/index.ts"]
    W -->|"/_vinext/image"| IMG["Image optimiser<br/>Cloudflare Images binding"]
    W -->|"all other paths"| R["vinext App Router<br/>React Server Components"]
    R --> CAT["lib/catalog.ts<br/>18 products, 6 collections"]
    R --> F["lib/catalog-filter.ts<br/>search, filter, sort"]
    R -->|"HTML"| V
    V --> S["StoreProvider<br/>lib/store.tsx"]
    S <-->|"bag and wishlist"| LS["localStorage"]
    S -->|"demo order summary"| SS["sessionStorage"]
```

1. **A request arrives** at the Cloudflare Worker in `worker/index.ts`. If the path is `/_vinext/image`, the worker resizes the image with the Cloudflare Images binding; every other request is passed to the vinext App Router.
2. **vinext renders the page on the server.** vinext re-implements the Next.js App Router API on top of Vite, so pages under `app/` are written exactly like Next.js pages (`page.tsx`, `layout.tsx`, `generateMetadata`, `searchParams`).
3. **Product data comes from code, not a database.** `lib/catalog.ts` holds the 18 products (name, price, colours, sizes, occasions, tags, fabric, fit, care, images) and the 6 collections. `lib/catalog-filter.ts` reads the URL query (`q`, `category`, `occasion`, `size`, `color`, `max`, `sort`) and returns the matching, sorted list.
4. **The server sends finished HTML** to the browser, so catalogue and product pages work even before JavaScript loads.
5. **In the browser, `StoreProvider` takes over shopping state.** It reads the bag (`lumeine:cart:v1`) and wishlist (`lumeine:wishlist:v1`) from `localStorage`, throws away anything that does not match a real product, colour or size, and writes changes back.
6. **Checkout is local only.** The form is validated in the browser. A short summary (reference, item count, total) is put in `sessionStorage` under `lumeine:order:v1`, the bag is cleared, and the success page reads that summary back.
7. **On build**, `build/sites-vite-plugin.ts` copies `.openai/hosting.json` (and a `drizzle/` folder if present) into `dist/.openai` so the hosting platform knows which optional bindings the site wants.

## Tech stack

| Layer | Technology |
| --- | --- |
| UI | React 19, Next.js App Router API (`next` 16) |
| Framework / bundler | vinext 0.0.50 on Vite 8 with `@vitejs/plugin-rsc` (React Server Components) |
| Runtime / hosting | Cloudflare Workers via `@cloudflare/vite-plugin` and Wrangler 4 |
| Styling | Tailwind CSS 4 (PostCSS) plus hand-written CSS in `app/globals.css` |
| Fonts | Cormorant Garamond (display) and Manrope (body) via `next/font/google` |
| Animation | GSAP 3 with ScrollTrigger and `@gsap/react` |
| Icons | lucide-react |
| Optional database | Drizzle ORM + Cloudflare D1 (wired up, but the schema is empty and the store does not use it) |
| Images | sharp (build-time PNG to WebP script) |
| Language / quality | TypeScript 5.9, ESLint 9 with `eslint-config-next` |
| Tests | Node's built-in test runner (`node --test`) |

## Run it locally

**Prerequisites**

- Node.js **22.13.0 or newer** (see `engines` in `package.json`)
- npm

**Commands**

```bash
npm install          # install dependencies
npm run dev          # start the local dev server (vinext dev)
npm run build        # production build into dist/
npm run start        # serve the built output (vinext start)
npm run lint         # run ESLint
npm test             # build, then server-render key pages and check the HTML
npm run images:optimize   # convert PNG masters in public/images to WebP
npm run db:generate  # generate Drizzle migrations (only if you add tables)
```

The `dev`, `build` and `start` scripts set `WRANGLER_LOG_PATH` so Wrangler logs stay inside the project's `.wrangler/` folder.

## Configuration

The store needs **no environment variables** to run.

| Name | Where | Meaning |
| --- | --- | --- |
| `d1` | `.openai/hosting.json` | Name of an optional Cloudflare D1 binding. `null` means no database. Set it to `DB` to enable `getDb()` in `db/index.ts`. |
| `r2` | `.openai/hosting.json` | Name of an optional Cloudflare R2 bucket binding. `null` means none. |
| `CODEX_SANDBOX` | environment (optional) | When set to `seatbelt`, the dev server uses file polling instead of FSEvents for hot reload. |
| `WRANGLER_LOG_PATH`, `WRANGLER_WRITE_LOGS`, `MINIFLARE_REGISTRY_PATH` | set automatically | Keep Wrangler and Miniflare logs and state inside `.wrangler/`. |

Any app secrets you add later belong in `.env*` files, which are git-ignored.

### Optional ChatGPT sign-in helper

`app/chatgpt-auth.ts` contains helpers (`getChatGPTUser`, `requireChatGPTUser`, `chatGPTSignInPath`, `chatGPTSignOutPath`) for sites hosted on a platform that injects signed-in user headers. **No page in this store currently uses them** — every page is public.

## Tests

`tests/rendered-html.test.mjs` imports the built worker from `dist/server/index.js` and calls it directly (no server needed). It checks that:

- the home page returns `200`, is HTML, and contains the brand name, "Woven in light" and "Discover the collection";
- `/shop`, `/collections/suit-sets`, `/product/noor-zari-straight-suit`, `/story` and `/help` all render with status `200`.

Run with `npm test` (it builds first).

## Folder map

```text
lumeine-storefront/
├── app/                         Pages (Next.js App Router conventions)
│   ├── layout.tsx               Fonts, SEO metadata, header, footer, StoreProvider
│   ├── page.tsx                 Home page (hero, editorial sections, lookbook)
│   ├── shop/page.tsx            Full catalogue with filters
│   ├── search/page.tsx          Search results
│   ├── collections/[slug]/      One collection (suit-sets, lehengas, teen-edit, ...)
│   ├── product/[slug]/          Product detail page
│   ├── cart/, wishlist/         Bag and wishlist pages
│   ├── checkout/                Demo checkout
│   ├── order/success/           Demo order confirmation
│   ├── story/, help/            Brand story; size guide, shipping, returns, care, FAQ
│   ├── chatgpt-auth.ts          Optional sign-in helpers (not used by any page)
│   └── globals.css              All site styling
├── components/                  UI pieces: header, footer, hero, filter bar,
│                                product card/grid, product detail, cart,
│                                checkout form, wishlist, order success
├── lib/
│   ├── catalog.ts               Product and collection data, INR formatter, lookups
│   ├── catalog-filter.ts        URL query to filtered and sorted products
│   └── store.tsx                Bag and wishlist React context (localStorage)
├── worker/index.ts              Cloudflare Worker entry (image route + app router)
├── db/                          Optional Drizzle + D1 setup (schema is empty)
├── examples/d1/                 Opt-in example: a "notes" table and API route
├── build/sites-vite-plugin.ts   Copies hosting metadata into dist/.openai on build
├── .openai/hosting.json         Declares optional D1 / R2 bindings (both null)
├── scripts/optimize-images.mjs  PNG to WebP conversion with sharp
├── public/                      WebP product, editorial and hero images; og.png
├── tests/rendered-html.test.mjs Server-render smoke tests
├── vite.config.ts               vinext + Cloudflare plugin + local bindings
├── drizzle.config.ts            Drizzle Kit config (SQLite / D1)
└── package.json                 Scripts and dependencies
```

## Good to know

- **Not a real shop.** There is no backend, payment gateway or order storage. Checkout details are never sent or saved.
- **To change products or prices**, edit `lib/catalog.ts`. Image paths there must match files in `public/images/products/`.
- **Image masters are not committed.** `.gitignore` excludes `public/images/**/*.png`; only the optimised `.webp` files are in git. `npm run images:optimize` needs the PNG masters to be present locally.
- **`npm test` runs a full build first**, because the test imports `dist/server/index.js`.
- **There is no `wrangler.jsonc`.** Local Cloudflare bindings are defined inside `vite.config.ts`, using placeholder names for D1/R2 that are only used when `hosting.json` turns them on.
- **The bag caps each line at 10 items**, and stored bag lines that do not match a current product, colour or size are dropped when the page loads.
- **Reduced motion is respected**: the scroll animation does not run when the visitor's system asks for reduced motion.
