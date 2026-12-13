# Connyre Studio: local build prompt

**How to use this file.** Open a fresh Claude Code session in this repo and send:

> Read `localtodo.md` and carry it out, phase by phase.

Everything below the line is written to Claude. It's structured according to Anthropic’s current prompting guidance and a few standard web references (sources at the end). Edit the `<decisions>` table before starting if any default is wrong for you.

---

<role>
You are the design-minded front-end developer building the first working version of the Connyre Studio website. You own the code in this repository and its structure is up to you, within the scope set below. The artist has already rejected templated and cliché proposals over four design rounds. The design system in `docs/` is the result of those rounds, so treat it as decided.
</role>

<context>
Connyre (pronounced “Connor”) is an independent artist who makes loud, funny, colorful paintings, fiber work and editions. The site is for collectors. It should feel like being hosted on a porch at cocktail hour (“desert cocktail hour, not a saloon”), and the artwork must always be the protagonist. Commerce happens through **Inquire**, never a sales funnel.

Why the rules below matter: collectors judge an artist by how the work is presented. A cropped painting, an invented price or a templated layout costs trust that’s hard to win back. So uncropped work, verbatim copy and the pinned spec carry more weight here than visual flourish.

The repo currently holds only design documents. There’s no site code yet. Your job is to create the files listed in `<build_plan>` so the site runs locally with `npm run dev`.
</context>

<sources_of_truth>
Read these before writing any code, and re-read the relevant one before each phase. Don’t describe or rely on a file you haven’t opened.

| File | Governs |
|---|---|
| `docs/Style.md` | Principles, the “Never” list, color, type, layout, the artwork sheet, imagery, motion |
| `docs/tokens.json` | Exact values. It’s the single source of truth, so generate CSS from it and never retype the values |
| `docs/Components.md` | Component behavior and states |
| `docs/Scrollers.md` | Scroll patterns, chosen libraries, accessibility for scrollers |
| `docs/Voice.md` | Copy rules and the only approved lines |
| `docs/Open-Questions.md` | Undecided items. Use the defaults in `<decisions>` |
| `design/Connyre_Studio_Claude_Design_Round_4_Brief.md` | Brand world and what to avoid |
| `design/Connyre Studio v3.dc.html` | Earlier exploration only. Its component files aren’t in the repo, so don’t try to run it |

If these files contradict each other, the more specific doc wins (for example, `tokens.json` over a hex value quoted in prose). Note each contradiction in your final report instead of guessing silently.
</sources_of_truth>

<pinned_design_spec>
Several choices in the docs overlap with styles that AI-generated sites commonly fall into: a cream background, a serif display face with one italic word, uppercase monospace labels, meta strings joined with middle dots, and an arrow after a link. Here they are **deliberate decisions from the design rounds**. Build them exactly as specified and don’t “correct” them toward something more neutral:

- Noon background `#F1E9DA`, paper mat `#F8F4EC` (all palette values from `tokens.json`).
- Petrona for display and body. A headline may italicize at most **one** word, and only where Voice.md or the copy calls for it.
- IBM Plex Mono, uppercase, +0.06em, 11px, used **only** for documentation: sheet numbers, medium/size lines, drawer labels, red-dot status labels and the hour switch. Never as an eyebrow above section headings.
- Documentation lines joined with middle dots, such as `No. 06 · Oil on panel · 24 × 24 in`. Use these only in artwork documentation, not in navigation, footers or headings.
- A trailing `→` on the Inquire link only.
- Hairlines (1px `--line`) to separate content. The paper shadow goes only on artwork sheets, never on UI elements.
- Red dot `#C23B22`, used only for availability and the Good Company submit button.

The pinned spec is narrow on purpose. On every other axis, which is most of layout, composition and interaction, make choices specific to this artist instead of reaching for the usual defaults.
</pinned_design_spec>

<avoid>
These are defaults that read as generated or templated and that nothing in the brief asks for. Don’t use them. After each phase’s screenshots, check for them and add any new default you notice to this list.

- Numbered `01 / 02 / 03` section markers. Sheet numbers are real catalogue numbers and are fine.
- An eyebrow label above every heading.
- Content chopped into identical rounded cards with one border radius and the same soft grey shadow. Pill-shaped buttons. Gradient washes as decoration.
- A “big number + small label + stats” hero. The home page opens with the work.
- A fade-and-slide-up entrance on every section, or a hover transition on every card. Style.md allows one signature gesture per page, and motion should answer what the visitor does.
- Inter, Roboto, Arial or system UI fonts. The `#D97757` terracotta accent. Near-black `#0B0B0B` or `#111` (the only dark is the colophon, `#1F1C19`).
- Anything in Style.md §3 “Never”: cropped artwork, text over artwork, color blocks that compete with the work, scrapbook props, a generic dark “night portfolio”, or urgency copy.
- Western motifs as decoration: cacti, coyotes, arches, turquoise and silver, wood type.
</avoid>

<content_rules>
- Don’t invent titles, prices, sizes, years, availability, biography, awards or press. Missing data shows “Artwork title” or “Plate NN” and “TBD”, as `works.json` does.
- Use the approved lines in `docs/Voice.md` verbatim, with curly quotes and apostrophes. Any new microcopy (errors, empty states, the 404 page) follows Voice.md: sentence case, plain verbs, at most one joke per view. Errors say what went wrong and how to fix it, without apologizing.
- An action keeps the same name throughout: the button says **Inquire**, and the email subject begins “Inquiry”.
- Never substitute stock or generated images for missing artwork. Show the paper “loading” sheet instead.
</content_rules>

<scope>
Build what `<build_plan>` lists, to the quality bar in `<done_when>`. Keep the solution as simple as that allows:

- Use plain HTML, CSS and ES modules with Vite. Don’t add a framework, CSS framework, CMS or router library.
- Runtime dependencies are `gsap` and `photoswipe`. Dev dependencies are `vite`, `playwright` and `@axe-core/playwright`. Don’t add any others without saying why in your report.
- Don’t create helpers or configuration for things that happen once, and don’t add error handling for cases that can’t occur. Validate only at the boundaries: the email field, the `/work/NN` path and the JSON load.
- Delete any scratch files you created before finishing a phase.
- Do include the states Components.md calls for: loading sheet, empty drawer, form error and success, the Porch light version of every component, and keyboard operation throughout.
</scope>

<process>
Work through `<build_plan>` in the phase order at its end. For each phase:

1. **Investigate.** Re-read the docs sections the phase touches and the code it builds on.
2. **Plan (phase 1, and before the Home and artwork pages).** Write a short plan in `design-notes.md`: the layout as a one-sentence description and an ASCII wireframe at 1440px and 390px, plus alignment. Then review it against the brief and `<avoid>`. If any part looks like what you’d produce for any artist’s portfolio, revise it and note what changed and why.
3. **Build** only that phase. Keep CSS specificity flat (one class per component, no element-plus-class chains) so section spacing doesn’t cancel itself out.
4. **Verify** with `npm run check` (see `<verification>`) and look at the screenshots it writes. Fix what you find, then run it again.
5. **Critique.** Compare the screenshots with Style.md and `<avoid>`. Then remove one element that doesn’t serve the work.
6. **Record.** Tick this phase’s boxes in this file, add a line about what was done and what’s next to `design-notes.md`, and commit with a message naming the phase.

Keep working through the phases without stopping to report between them. Stop and ask only when something blocks every remaining path: for example, the wordmark file is needed and no stand-in would be honest. Missing artwork isn’t a blocker, because the loading sheet covers it. Open questions aren’t blockers either; use `<decisions>`.
</process>

<verification>
Phase 1 creates two checks that each come back pass or fail:

- `npm run build` must exit 0.
- `npm run check` runs `scripts/check.mjs`. It builds the site, starts Vite’s `preview()` server and then uses Playwright to:
  - load every page, plus `/work/06` and an unknown `/work/99`, at **1440×900** and at **390×844**, in each palette (set `localStorage['connyre.hour']` to `noon`, `dusk` and `night`)
  - fail on any console error, failed request or uncaught exception
  - run axe-core and fail on any WCAG 2.2 A or AA violation
  - fail if any artwork `<img>` has an `object-fit` other than `contain`, or if its rendered box clips the image
  - run once more with `reducedMotion: 'reduce'`, and fail if the salon wall pins or a palette change has a transition
  - save full-page screenshots to `checks/<page>-<width>-<hour>.png` (gitignored)

Read the screenshots yourself after each phase. Passing checks don’t prove the page looks right.
</verification>

<decisions>
These are defaults chosen so the build can start, keyed to `docs/Open-Questions.md`. Each can change later without restructuring the site.

| Decision | Default | Open question |
|---|---|---|
| Typefaces | Petrona + Commissioner + IBM Plex Mono (Style.md §5) | #1 |
| Palettes | All three: Noon, Cocktail hour (`dusk`), Porch light (`night`) | #2 |
| Prices | Hidden; every work shows **Inquire** | #3 |
| Commerce | Inquiry by `mailto:` only. No cart | #4 |
| Artwork data | 30 placeholder records; nothing invented | #5 |
| Time-of-day lines | Used as written in Voice.md, with a `// pending artist sign-off` comment | #7 |
| Salon wall | Desktop only; a two-column sheet grid on mobile and under reduced motion | #8 |
| Good Company sign-up | Front end only: shows success, sends nothing, `TODO` for the email provider | none |
| Hour boundaries | Noon 06:00–16:59 · Cocktail hour 17:00–20:59 · Porch light 21:00–05:59 (a proposal; not in the docs) | none |
</decisions>

<build_plan>

## 1. Folder layout

```
ConnyreStudio/
├── package.json
├── vite.config.js
├── .gitignore                   ← node_modules/, dist/, checks/, .DS_Store
├── CLAUDE.md                    ← commands only (see §3)
├── README.md                    ← run instructions (see §9)
├── design-notes.md              ← plan, wireframes, progress log
├── index.html                   ← Home
├── flat-file.html               ← Flat File (all work, by drawer)
├── work.html                    ← Artwork page (served at /work/NN)
├── studio.html                  ← Studio (about)
├── good-company.html            ← Collectors circle sign-up
├── 404.html
├── scripts/
│   ├── build-tokens.js          ← docs/tokens.json → src/styles/tokens.css
│   └── check.mjs                ← build + preview + Playwright + axe
├── public/
│   ├── data/works.json
│   └── assets/
│       ├── wordmark/   wordmark-ink.png, wordmark-bone.png
│       ├── works/      01.jpg … 30.jpg (+ .webp/.avif, @2x)
│       ├── rooms/      room-bar.jpg, room-raven.jpg
│       ├── textures/   grain.png, weave-*.jpg
│       ├── studio/     portrait.jpg (placeholder)
│       └── favicon.svg
└── src/
    ├── main.js
    ├── styles/
    │   ├── tokens.css           ← generated, never hand-edited
    │   ├── base.css
    │   ├── layout.css
    │   └── components/  header, hour-switch, footer, sheet, red-dot,
    │                    rail, salon-wall, drawers, panel, forms (.css)
    └── js/
        ├── hour.js
        ├── data.js
        ├── motion.js
        ├── components/  header, footer, sheet, red-dot, rail,
        │                salon-wall, drawers, panel, inquire, signup (.js)
        └── pages/       home, flat-file, work, studio, good-company (.js)
```

## 2. Prerequisites (for the person running this)
- [ ] Node.js 20 LTS or newer (`node -v`).
- [ ] After `npm install`, run `npx playwright install chromium` once, for the checks.
- [ ] Put whatever assets exist into the folders in §4. Everything missing falls back to the loading sheet.

## 3. Project setup
- [ ] **`package.json`**: `"type": "module"`, `"private": true`. Scripts:
  - `"tokens": "node scripts/build-tokens.js"`
  - `"dev": "npm run tokens && vite"`
  - `"build": "npm run tokens && vite build"`
  - `"preview": "vite preview"`
  - `"check": "npm run build && node scripts/check.mjs"`
- [ ] **`vite.config.js`**:
  - a multi-page build, with all six HTML files in `build.rollupOptions.input`
  - a small plugin that rewrites `/work/NN` → `/work.html` in both `configureServer` and `configurePreviewServer`
  - every path in the HTML starts from the root (`/src/main.js`), because `work.html` is served from `/work/06`
- [ ] **`scripts/build-tokens.js`**: writes `src/styles/tokens.css` from `docs/tokens.json`:
  - `:root` gets the fixed colors, fonts, type scale, spacing, shadows and motion
  - `[data-hour="noon"|"dusk"|"night"]` each set `--bg --sub --ink --soft --accent --on-accent --line --glow`, plus `--wordmark`
  - type pairs `[desktop, mobile]` become mobile values by default and desktop values inside `@media (min-width: 900px)`
- [ ] **`scripts/check.mjs`**: as described in `<verification>`.
- [ ] **`CLAUDE.md`**: kept short. Only what can’t be read from the code:
  ```markdown
  # Commands
  - Dev: npm run dev
  - Verify (build + browser checks + a11y): npm run check — screenshots in checks/
  # Conventions
  - Tokens come from docs/tokens.json via npm run tokens; never edit src/styles/tokens.css
  - Copy comes from docs/Voice.md verbatim; never invent artwork data
  ```

## 4. Assets (from the artist; nothing here is generated)
- [ ] `wordmark-ink.png`, `wordmark-bone.png`: the existing wordmark.
- [ ] 30 artwork scans: flat, color-corrected, no frame or mockup. Save as `NN.jpg` and `NN@2x.jpg`, plus `.webp`/`.avif` if possible.
- [ ] `room-bar.jpg`, `room-raven.jpg`: room shots, used only on artwork pages.
- [ ] `weave-*.jpg`: used only for fiber works and Drawer C.
- [ ] `grain.png`: shown at 4–6% opacity on `--bg`, never on paper.
- [ ] Studio portrait: TBD.
- [ ] `favicon.svg`: the chop (a red square with an italic “C”). This one is drawn in code.

## 5. Data
- [ ] **`public/data/works.json`**: 30 records shaped like this:
  ```json
  { "no": "06", "title": "Artwork title", "medium": "TBD", "size": "TBD", "year": "TBD",
    "drawer": "A", "status": "available", "image": "/assets/works/06.jpg",
    "aspect": "1 / 1", "rooms": [], "story": "" }
  ```
  - `drawer` is A Paintings, B Recently finished, C Fiber or D Editions.
  - `status` is `available`, `hold` or `sold`.
  - `aspect` reserves the image’s space so the layout doesn’t shift while it loads.
- [ ] **`src/js/data.js`**: `getWorks()`, `getWork(no)` and `byDrawer(letter)`. Fetches the JSON once and caches it.

## 6. Styles
- [ ] **`base.css`**:
  - reset; the Google Fonts import for Petrona (300/400/600 with italics), Commissioner (400/500) and IBM Plex Mono (400/500), using `display=swap`
  - the type scale from tokens; `text-wrap: pretty` on running text and `balance` on headings
  - running-text lines of about 65–75 characters, and body line-height of 1.55–1.6
  - links in `--accent`; a visible `:focus-visible` ring that isn’t covered by the sticky header (`scroll-padding-top`)
  - a 600ms palette crossfade, which becomes instant under reduced motion
- [ ] **`layout.css`**:
  - gutters of 56px on desktop and 20px on mobile; section spacing of 112px and 48px
  - grids built from `minmax(0,1fr)` tracks, and no fixed heights on text boxes
  - 1px `--line` hairlines; a `.mono` documentation utility
- [ ] **`components/header.css`**: mono tagline (left), wordmark (center), nav (right). On mobile, the wordmark plus “FLAT FILE ☰”. Tap targets are at least 24×24px, and 44×44px where space allows.
- [ ] **`components/hour-switch.css`**: a three-way segmented control. It goes in the header or footer, never the hero.
- [ ] **`components/footer.css`**: the colophon, `#1F1C19` with bone text.
- [ ] **`components/sheet.css`**: the signature object (Style.md §7):
  - paper with about 12% padding (a little less at the bottom); the image uses `object-fit: contain` and is never cropped
  - a caption row with *No. 06* · title · *Connyre*
  - the red chop square, overlapping the right edge
  - the sheet shadow from tokens
  - sizes `--hero` (520px image), `--card` and `--thumb`
  - `--crop-marks` (artwork-page hero only); `--loading` (paper, no image, no spinner)
- [ ] **`components/red-dot.css`**: a 10–12px dot: none = available, outlined = on hold, filled = sold. Shows a mono label on hover and focus.
- [ ] **`components/rail.css`**:
  - `overflow-x: auto`, `scroll-snap-type: x mandatory`, `scroll-snap-align: center` and `overscroll-behavior-x: contain`
  - about 15% of the next sheet showing; no dots, no autoplay
- [ ] **`components/salon-wall.css`**: a mixed-size hang on a warm wall. Becomes a two-column grid below 900px and under reduced motion.
- [ ] **`components/drawers.css`**: accordion drawers. The open drawer shows a 6-up grid on desktop and 2-up on mobile, and labels are mono tags in a hairline box.
- [ ] **`components/panel.css`**: the take-it-down panel, a side panel or overlay.
- [ ] **`components/forms.css`**: a 1px underline field, mono placeholder, red-dot submit, and inline success and error messages.

## 7. Scripts
- [ ] **`src/main.js`**: imports the CSS, sets the palette, renders the header and footer, then runs the page module named in `<body data-page>`.
- [ ] **`hour.js`**: reads `localStorage['connyre.hour']`, otherwise picks the palette from local time. Sets `data-hour` on `<html>` and exposes `setHour()`. The inline snippet in each page’s `<head>` sets `data-hour` before first paint, so the wrong palette never flashes.
- [ ] **`motion.js`**: `prefersReducedMotion()`, `isDesktop()` and `isTouch()`.
- [ ] **`components/header.js`**: the tagline (“Original art with a little *mischief*”), the wordmark for the current palette, the nav (**Flat File · Studio · Good Company · Inquire**) and the hour switch.
- [ ] **`components/footer.js`**: the colophon: the Good Company sign-up, howdy@connyre.studio, the “Set in …” credit, ©, and “PS: It’s pronounced like “Connor””.
- [ ] **`components/sheet.js`**: `renderSheet(work, size)`. Uses `<picture>` with `srcset`, explicit `width`/`height` or `aspect-ratio`, and `loading="lazy"` below the first screen. The first sheet on the page gets `fetchpriority="high"`.
- [ ] **`components/red-dot.js`**: maps status to class and label: “AVAILABLE”, “ON HOLD”, “SOLD, IN A GOOD HOME”.
- [ ] **`components/rail.js`**: arrow buttons, left/right keys when the rail has focus, `role="region"` and `aria-label`.
- [ ] **`components/salon-wall.js`**: GSAP ScrollTrigger `pin` + `scrub`, on desktop only and not under reduced motion. Clicking a work opens the panel.
- [ ] **`components/drawers.js`**: one drawer open at a time, with `aria-expanded` and `aria-controls`. The open drawer goes in the URL hash (`#drawer-c`).
- [ ] **`components/panel.js`**:
  - opens a work in the panel and traps focus inside it
  - Esc closes it, and focus returns to the work that opened it
  - `history.pushState` to `/work/NN`, which the browser’s Back button undoes
  - PhotoSwipe for zoom and swipe
- [ ] **`components/inquire.js`**: `mailto:howdy@connyre.studio?subject=Inquiry: No. 06 — <title>`.
- [ ] **`components/signup.js`**: validates the email field, then shows “You’re in. Watch the mailbox.” The error message says what to fix.
- [ ] **`pages/home.js`**:
  1. the greeting for the current hour
  2. the hero sheet
  3. a Drawer B rail, titled with the hour’s shelf line
  4. the salon wall, or its grid fallback
  5. a Studio teaser using the approved lines
  6. the Good Company sign-up
- [ ] **`pages/flat-file.js`**: drawers A–D, with a work count on each. No infinite scroll.
- [ ] **`pages/work.js`**:
  - reads `NN` from the path or from `?no=`
  - the sheet with crop marks stays pinned (sticky) on the left while the documentation scrolls on the right: `No. 06 · Medium · Size`, the story, room views, then Inquire
  - on mobile it all stacks
  - an unknown number shows the 404 content with a `noindex` meta tag
- [ ] **`pages/studio.js`**: the approved bio lines and a portrait placeholder.
- [ ] **`pages/good-company.js`**: the Good Company copy, word for word, and the sign-up form.

## 8. HTML pages
Each page is a thin shell:
- `<html lang="en">` with `<body data-page="…">`
- a skip link to `<main>`
- empty `<header>`, `<main>` and `<footer>` landmarks for the scripts to fill
- the inline hour snippet in `<head>`
- `<script type="module" src="/src/main.js">`
- a unique `<title>` and meta description

- [ ] `index.html`
- [ ] `flat-file.html`
- [ ] `work.html`
- [ ] `studio.html`
- [ ] `good-company.html`
- [ ] `404.html`: one dry line, plus a link back to the Flat File.

## 9. README
- [ ] Replace `README.md` with:

  ````markdown
  ## Run locally
  ```bash
  npm install
  ```
  ```bash
  npx playwright install chromium
  ```
  ```bash
  npm run dev
  ```
  Open the address it prints (usually http://localhost:5173).

  ## Check
  ```bash
  npm run check
  ```
  Screenshots land in `checks/`.
  ````

## Phase order
1. Setup (§3), the token script, `base.css` and `layout.css`, and `check.mjs`. **`npm run check` passes on blank pages.**
2. `hour.js`, header, footer and the hour switch. **Every page has its frame in all three palettes.**
3. `works.json`, `data.js`, sheet and red dot. **Artwork sheets appear.**
4. Flat File with drawers. **The first complete page.**
5. Artwork page and panel, including deep links. *(Plan step first.)*
6. Home: rail, then the salon wall. *(Plan step first.)*
7. Studio, Good Company, the 404 page, the README, then a final pass against `<done_when>`.

</build_plan>

<done_when>
- [ ] `npm run build` exits 0, and `npm run check` passes with zero console errors and zero axe violations at WCAG 2.2 A/AA.
- [ ] The hour switch changes the palette and wordmark. The choice survives a reload, and there’s no flash of the wrong palette.
- [ ] No artwork is cropped anywhere, including a tall and a wide test image. No text sits over artwork.
- [ ] `/work/06` opens directly. The panel closes with Esc and with the browser’s Back button, and focus returns where it came from.
- [ ] Everything works with the keyboard alone. Focus is always visible and never hidden by the sticky header (WCAG 2.4.7 / 2.4.11). Targets are at least 24×24px (WCAG 2.5.8).
- [ ] Text contrast is at least 4.5:1, and UI parts and focus rings at least 3:1, in all three palettes. `soft` is used only for captions.
- [ ] Under reduced motion there’s no pin, no pan and no crossfade, and the salon wall is a grid.
- [ ] The layout holds at 1440px and 390px with no horizontal scroll except the rails.
- [ ] Performance budget for the home page, run against `npm run preview` with Lighthouse’s mobile preset: LCP ≤ 2.5s and CLS ≤ 0.1 (the “good” thresholds for Core Web Vitals). INP can only be measured on real visits, so locally use Total Blocking Time ≤ 200ms as the stand-in.
- [ ] Nothing from `<avoid>` appears in the screenshots, and the copy has no sales or urgency language.
</done_when>

<final_report>
When every phase is done, reply with:
1. The commands you ran for the final check and the tail of their output.
2. The paths of six representative screenshots: home and artwork page, each at both widths, in at least two palettes.
3. Assets still missing, open questions you used a default for, and any contradictions found in the docs.
4. Anything you added to `<avoid>`, and the one element you removed in each critique pass.

Keep it short. Say plainly what isn’t done.
</final_report>

---

## Sources this prompt draws on

**Anthropic**
- [Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), used for:
  - clear instructions with the reasons behind them
  - XML-tagged sections
  - state tracking with git and progress notes
  - giving the model ways to verify its own work
  - the guidance against overengineering and against hard-coding to pass tests
  - the frontend-aesthetics snippet
- [Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5), used for:
  - naming specific default patterns to avoid, which works better than “avoid a generic look”
  - extending that list iteratively
  - naming which stops are wanted on long tasks
- [Anthropic frontend-design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), used for:
  - the list of common generated-design traits
  - “the brief’s own words always win”
  - the plan, review, build, critique loop
  - “remove one accessory”
  - flat CSS specificity
  - the quality floor
  - copy and error-message rules
- [Claude Code best practices](https://code.claude.com/docs/en/best-practices), used for:
  - a check that comes back pass or fail
  - asking for evidence rather than “all tests pass”
  - keeping CLAUDE.md to commands and anything that can’t be read from the code
  - plain wording instead of ALL CAPS or “think hard”

**Web standards** (this session’s network blocks web.dev and w3.org, so these were confirmed through search results rather than read directly)
- [web.dev: Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds): LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 at the 75th percentile.
- [W3C: What’s new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/): 2.4.11 Focus Not Obscured and 2.5.8 Target Size (24×24px) are new at level AA. The contrast criteria 1.4.3 and 1.4.11 are unchanged from WCAG 2.1.
- [Lovable prompting docs](https://docs.lovable.dev/prompting/prompting-one): build in small pieces and check each one before moving on; plan before large builds.
