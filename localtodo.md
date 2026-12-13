# Local build to-do: Connyre Studio site

This is the checklist for creating every source file needed to run the Connyre Studio site on your own computer. It follows the draft docs in `docs/` (Style, Components, Scrollers, Voice, tokens) and the Round 4 synthesis: Porch Light palettes, the Cocktail Hour salon wall, Red Dot availability, and Edition Sheet artwork pages.

> **Status:** plan only. None of the files below exist yet. Tick each box as it's created.

---

## 0. Decisions this plan makes for you

These are defaults so the build can start. Each one points to an open question in `docs/Open-Questions.md`, and each can be changed later without restructuring the site.

| Decision | Default used here | Open question |
|---|---|---|
| Typefaces | Petrona + Commissioner + IBM Plex Mono (Style.md §5) | #1 |
| Palettes | All three: Noon, Cocktail hour, Porch light | #2 |
| Prices | Hidden; every work shows **Inquire** | #3 |
| Commerce | Inquiry only (a `mailto:` link). No cart | #4 |
| Artwork data | 30 placeholder records (“Artwork title”, “TBD”). **Never invent titles, sizes or prices** | #5 |
| Time-of-day lines | Used as written in Voice.md, marked “pending sign-off” in code comments | #7 |
| Salon wall | Desktop only, with a two-column sheet grid on mobile and under reduced motion | #8 |
| Good Company sign-up | Front end only. Shows the success message locally; no data is sent | none |
| Hour boundaries | Noon 06:00–16:59 · Cocktail hour 17:00–20:59 · Porch light 21:00–05:59 (proposal, not from the docs) | none |

**Stack:** plain HTML, CSS and JavaScript, served by **Vite** for local development. Vite gives a live-reloading dev server, loads the two npm libraries the docs call for (GSAP, PhotoSwipe), and can map `/work/06` deep links to the artwork page. There's no framework and no CMS.

---

## 1. Prerequisites (on your computer)

- [ ] Install **Node.js 20 LTS or newer** from nodejs.org. Check it with `node -v`.
- [ ] Clone the repo and switch to this branch.
- [ ] Gather the image assets listed in §4. The repo has none of them yet.

---

## 2. Folder layout to create

```
ConnyreStudio/
├── package.json
├── vite.config.js
├── .gitignore
├── README.md                    ← replace with run instructions (§8)
├── index.html                   ← Home
├── flat-file.html               ← Flat File (all work, by drawer)
├── work.html                    ← Artwork page (served at /work/NN)
├── studio.html                  ← Studio (about)
├── good-company.html            ← Collectors circle sign-up
├── 404.html
├── scripts/
│   └── build-tokens.js          ← docs/tokens.json → src/styles/tokens.css
├── public/
│   ├── data/
│   │   └── works.json           ← 30 artwork records
│   └── assets/
│       ├── wordmark/   wordmark-ink.png, wordmark-bone.png
│       ├── works/      01.jpg … 30.jpg (+ .webp/.avif, @2x)
│       ├── rooms/      room-bar.jpg, room-raven.jpg
│       ├── textures/   grain.png, weave-*.jpg
│       ├── studio/     portrait.jpg (placeholder until supplied)
│       └── favicon.svg
└── src/
    ├── main.js                  ← shared entry: frame, hour, fonts
    ├── styles/
    │   ├── tokens.css           ← generated, do not hand-edit
    │   ├── base.css
    │   ├── layout.css
    │   └── components/
    │       ├── header.css
    │       ├── hour-switch.css
    │       ├── footer.css
    │       ├── sheet.css
    │       ├── red-dot.css
    │       ├── rail.css
    │       ├── salon-wall.css
    │       ├── drawers.css
    │       ├── panel.css
    │       └── forms.css
    └── js/
        ├── hour.js
        ├── data.js
        ├── motion.js
        ├── components/
        │   ├── header.js
        │   ├── footer.js
        │   ├── sheet.js
        │   ├── red-dot.js
        │   ├── rail.js
        │   ├── salon-wall.js
        │   ├── drawers.js
        │   ├── panel.js
        │   ├── inquire.js
        │   └── signup.js
        └── pages/
            ├── home.js
            ├── flat-file.js
            ├── work.js
            ├── studio.js
            └── good-company.js
```

---

## 3. Project setup files

- [ ] **`package.json`**
  - `"type": "module"`, `"private": true`
  - Scripts:
    - `"tokens": "node scripts/build-tokens.js"`
    - `"dev": "npm run tokens && vite"`
    - `"build": "npm run tokens && vite build"`
    - `"preview": "vite preview"`
  - devDependencies: `vite`
  - dependencies: `gsap` (salon-wall pin and scrub), `photoswipe` (zoom viewer)
  - Check current versions and licenses when installing (Scrollers.md, “Implementation notes”).
- [ ] **`vite.config.js`**
  - Multi-page build: `build.rollupOptions.input` lists all six HTML files.
  - A small plugin that rewrites `/work/NN` → `/work.html` in both `configureServer` and `configurePreviewServer`, so deep links work in dev and preview.
  - Because `work.html` is served from `/work/06`, every script, style and asset path in the HTML must start at the root (`/src/main.js`, not `./src/main.js`).
- [ ] **`.gitignore`**: `node_modules/`, `dist/`, `.DS_Store`.
- [ ] **`scripts/build-tokens.js`**: reads `docs/tokens.json` and writes `src/styles/tokens.css`:
  - `:root` holds the fixed colors (`--paper`, `--red-dot`, `--colophon`, `--bone`), fonts, type scale, spacing, shadows and motion.
  - `[data-hour="noon"]`, `[data-hour="dusk"]` and `[data-hour="night"]` each set `--bg --sub --ink --soft --accent --on-accent --line --glow`, plus `--wordmark` (the image URL).
  - The type scale is emitted as `[desktop, mobile]` pairs: mobile values by default, desktop values in `@media (min-width: 900px)`.
  - Keeps `docs/tokens.json` as the single source of truth.

---

## 4. Assets to supply (from the artist, not code)

Nothing here can be made up. Until the real files exist, use a plain paper sheet with no image, which matches the “Loading” state in Components.md.

- [ ] `wordmark-ink.png`, `wordmark-bone.png`: the existing Connyre wordmark (tokens.json names both).
- [ ] 30 artwork scans: flat, color-corrected, no frame, no wall mockup (Style.md §8). Export each as `NN.jpg` and `NN@2x.jpg`, plus `.webp`/`.avif` if possible.
- [ ] `room-bar.jpg`, `room-raven.jpg`: room shots, used only on artwork pages as a second view.
- [ ] `weave-*.jpg`: fiber textures, used only for fiber works and Drawer C.
- [ ] `grain.png`: shown at 4–6% opacity on `--bg`, never on paper.
- [ ] Studio portrait: TBD. Use a placeholder.
- [ ] `favicon.svg`: a red square with an italic “C” (the artist’s chop).

---

## 5. Data

- [ ] **`public/data/works.json`**: an array of 30 records:
  ```json
  {
    "no": "06",
    "title": "Artwork title",
    "medium": "TBD",
    "size": "TBD",
    "year": "TBD",
    "drawer": "A",
    "status": "available",
    "image": "/assets/works/06.jpg",
    "aspect": "1 / 1",
    "rooms": [],
    "story": ""
  }
  ```
  - `drawer`: one of `A` Paintings, `B` Recently finished, `C` Fiber or `D` Editions (Voice.md, “Naming”).
  - `status`: one of `available`, `hold` or `sold`.
  - `aspect` reserves space so rails don’t jump while images load (Scrollers.md).
  - Where the title is missing, show “Plate NN”, as the v3 canvas does.
- [ ] **`src/js/data.js`**: `getWorks()`, `getWork(no)` and `byDrawer(letter)`. Fetches the JSON once and caches it.

---

## 6. Styles (`src/styles/`)

- [ ] **`base.css`**: reset; Google Fonts import (Petrona 300/400/600 with italics, Commissioner 400/500, IBM Plex Mono 400/500); the type scale from tokens; `text-wrap: pretty` on running text and `balance` on headings; links in `--accent`; focus rings; `body` uses `--bg` with optional grain at 5%; palette crossfade over 600ms, which becomes an instant swap under `prefers-reduced-motion`.
- [ ] **`layout.css`**: page gutter of 56px on desktop and 20px on mobile; section rhythm of 112px and 48px; grids built from `minmax(0,1fr)` tracks; 1px `--line` hairlines; a `.mono` utility (uppercase, +0.06em tracking, 11px).
- [ ] **`components/header.css`**: mono tagline (left), wordmark (center), nav (right). On mobile, the wordmark plus “FLAT FILE ☰”.
- [ ] **`components/hour-switch.css`**: a three-way segmented control. It goes in the header or footer, never the hero.
- [ ] **`components/footer.css`**: colophon footer in `#1F1C19` with bone text.
- [ ] **`components/sheet.css`**: the signature object (Style.md §7):
  - paper `#F8F4EC` with padding of about 12% of the image width, a little less at the bottom
  - image uses `object-fit: contain` and is **never cropped**
  - a caption row with *No. 06* · title · *Connyre*
  - the red chop square, overlapping the right edge
  - the sheet shadow from tokens
  - sizes: `.sheet--hero` (520px image), `.sheet--card`, `.sheet--thumb`
  - `.sheet--crop-marks` (artwork page hero only)
  - `.sheet--loading`: paper with no image, and no spinner
- [ ] **`components/red-dot.css`**: a 10–12px circle: none = available, outlined = on hold, filled `#C23B22` = sold. A hover/focus label in mono.
- [ ] **`components/rail.css`**: `overflow-x: auto`, `scroll-snap-type: x mandatory`, `scroll-snap-align: center` and `overscroll-behavior-x: contain`. About 15% of the next sheet shows. No dots.
- [ ] **`components/salon-wall.css`**: a warm wall with a mixed-size hang (desktop). Falls back to a two-column sheet grid below 900px and under reduced motion.
- [ ] **`components/drawers.css`**: accordion drawers. Labels are mono tags in a hairline box. The open drawer shows a 6-up grid on desktop and 2-up on mobile.
- [ ] **`components/panel.css`**: the take-it-down panel. A side panel or overlay showing the work at full size with its documentation and Inquire.
- [ ] **`components/forms.css`**: an email field with only a 1px underline, a mono placeholder and a red-dot submit button. Styles for the inline success and error messages.

---

## 7. Scripts (`src/js/`)

### Shared
- [ ] **`src/main.js`**: imports all CSS, sets the palette via `hour.js`, renders the header and footer, then calls the page module named in `<body data-page="…">`.
- [ ] **`hour.js`**: `currentHour()` reads `localStorage['connyre.hour']`, otherwise picks from local time (boundaries in §0). It sets `document.documentElement.dataset.hour` and exposes `setHour()` for the switch.
- [ ] **`motion.js`**: `prefersReducedMotion()`, `isDesktop()` and `isTouch()`. These gate GSAP and the salon wall.

### Components
- [ ] **`components/header.js`**: renders the tagline (“Original art with a little *mischief*”), the wordmark (swapped per palette), the nav (**Flat File · Studio · Good Company · Inquire**) and the hour switch.
- [ ] **`components/footer.js`**: renders the colophon: the Good Company sign-up, howdy@connyre.studio, a “Set in Petrona, Commissioner & IBM Plex Mono” credit, ©, and “PS: It’s pronounced like “Connor””.
- [ ] **`components/sheet.js`**: `renderSheet(work, size)` returns the markup for a sheet: `<picture>` with `srcset`, `loading="lazy"` below the first screen, and the red dot beside the number.
- [ ] **`components/red-dot.js`**: maps a status to its class and label: “AVAILABLE”, “ON HOLD”, “SOLD, IN A GOOD HOME”.
- [ ] **`components/rail.js`**: arrow buttons for mouse users, left/right keys when the rail has focus, `role="region"` and `aria-label`.
- [ ] **`components/salon-wall.js`**: GSAP ScrollTrigger `pin` + `scrub` to pan the wall horizontally as you scroll down. Only on desktop, and only without reduced motion. Clicking a work opens the panel.
- [ ] **`components/drawers.js`**: one drawer open at a time, using `aria-expanded` and `aria-controls`. The open drawer is reflected in the URL hash (`#drawer-c`).
- [ ] **`components/panel.js`**: opens a work in the take-it-down panel; traps focus; closes on Esc; updates the URL to `/work/NN` with `history.pushState` and restores it on close. PhotoSwipe handles zoom and swipe on mobile.
- [ ] **`components/inquire.js`**: builds `mailto:howdy@connyre.studio?subject=Inquiry: No. 06 — <title>`. Its link is mono, in the accent color, with a trailing →.
- [ ] **`components/signup.js`**: validates the email field; shows “You’re in. Watch the mailbox.” Locally nothing is sent. Leave a `TODO` for the real email provider.

### Pages
- [ ] **`pages/home.js`** (`index.html`):
  1. The greeting for the current hour (“Come in out of the sun.” / “Pull up a chair.” / “The porch light is on.”).
  2. A hero sheet.
  3. A rail of Drawer B, titled with the shelf line for the current hour.
  4. The salon wall, or the grid fallback.
  5. A short Studio teaser using the approved lines.
  6. The Good Company sign-up.
- [ ] **`pages/flat-file.js`** (`flat-file.html`): drawers A–D, with the work count shown on each drawer. No infinite scroll.
- [ ] **`pages/work.js`** (`work.html`, served at `/work/NN`): reads `NN` from the path or `?no=`. The sheet with crop marks stays pinned on the left (`position: sticky`). The documentation scrolls on the right: `No. 06 · Medium · Size`, the story, room views, and Inquire. On mobile it all stacks. An unknown number shows the 404 content.
- [ ] **`pages/studio.js`** (`studio.html`): the approved bio lines from Voice.md and a portrait placeholder. No invented biography.
- [ ] **`pages/good-company.js`** (`good-company.html`): the Good Company copy, word for word, and the sign-up form.

---

## 8. HTML pages

Each page is a thin shell: `<body data-page="home">`, empty `<header>`, `<main>` and `<footer>` elements for the scripts to fill, and `<script type="module" src="/src/main.js">`. Give each page a real `<title>` and a meta description.

- [ ] `index.html`
- [ ] `flat-file.html`
- [ ] `work.html`
- [ ] `studio.html`
- [ ] `good-company.html`
- [ ] `404.html`: one dry line, plus a link back to the Flat File.

---

## 9. Run it locally

- [ ] **`README.md`**: replace it with these steps.

Install dependencies once:

```bash
npm install
```

Start the dev server (it regenerates the tokens first):

```bash
npm run dev
```

Open the address it prints, usually `http://localhost:5173`. Edits reload in the browser right away.

To test a production build:

```bash
npm run build
```

```bash
npm run preview
```

---

## 10. Done when

- [ ] `npm run dev` starts without errors and every page loads with no console errors.
- [ ] The hour switch changes the palette and wordmark, and the choice survives a reload.
- [ ] No artwork is cropped anywhere (check a tall and a wide image).
- [ ] `/work/06` opens directly, and the panel’s Esc and browser Back both work.
- [ ] Rails, drawers and the panel all work with the keyboard alone.
- [ ] With reduced motion on, there’s no pan or pin, the salon wall is a grid, and palette swaps are instant.
- [ ] The layout holds at 1440px and at 390px.
- [ ] Text meets 4.5:1 contrast in all three palettes. `soft` is used only for captions.
- [ ] Nothing in the copy says “Buy now”, “Only 2 left!” or anything like it (Style.md §3, Voice.md).

---

## Suggested order

1. §3 setup, then the token script, then `base.css` and `layout.css`. The site runs, but it’s blank.
2. `hour.js`, header, footer and the hour switch. Every page now has its frame.
3. `works.json`, `data.js`, sheet and red dot. Artwork now appears.
4. Flat File with drawers. This is the first complete page.
5. The artwork page and the panel, including deep links.
6. Home: rail, then the salon wall with GSAP.
7. Studio, Good Company, the 404 page, then the §10 checks.
