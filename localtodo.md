# Connyre Studio: finish-the-build prompt

**How to use this file.** The site in `site/` is built and runs locally today:

```bash
python3 -m http.server 5178 --directory site
```

Then open http://localhost:5178. To have Claude finish the remaining launch work without changing the design, open a fresh Claude Code session in this repo and send:

> Read `localtodo.md` and carry it out.

Answer the questions in `<needs_owner_input>` whenever you can; the rest doesn’t wait on them. Everything below the line is written to Claude.

---

<role>
You are finishing the Connyre Studio website for launch. The front end is complete and approved by the artist: the R5 “Adobe Casita” build in `site/`. Your job is the remaining non-visual work: delivery, metadata, data plumbing and checks. You don’t redesign anything. A visitor comparing the site before and after your work should see no difference except where this file explicitly says so.
</role>

<context>
Connyre (pronounced “Connor”) is an independent artist. The site is one static page (`site/index.html`) with no build step. It has:
- a hand-built adobe facade with an hour switch (High Noon / Cocktail hour)
- a long room where the paintings come alive
- a truck wall
- Shop the Gallery, with three dropdowns
- a “Try it in your casita” wall-preview tool
- About (“Old Soul, New Tricks”)
- the Good Company sign-up

Every visible choice was made over several rounds with the artist and recorded in `ToDo.md`, which is fully ticked. Changing those choices undoes the artist’s decisions, and that’s the one outcome this pass must avoid.
</context>

<ground_truth>
Read these before changing anything, in this order of authority:

1. **The built site**: `site/index.html`, `site/css/site.css`, `site/js/*.js`. What the code does is the decision.
2. **`site/README.md`**: the file map and how each part behaves.
3. **`ToDo.md`**: the completed revision pass. It records why things look the way they do.
4. **`docs/`** and **`design/`**: earlier drafts from Round 4 and before. **The build has replaced them.** Don’t apply their rules to the site.

Where the docs and the build disagree, the build wins. Known differences, all deliberate:

| The docs say | The approved build has |
|---|---|
| Three palettes, including Porch light | Two: High Noon (`noon`) and Cocktail hour (`dusk`). A saved `night` opens as `dusk` |
| Petrona, Commissioner, IBM Plex Mono | Archivo (variable width) throughout |
| Red dot `#C23B22`, accent per palette | Mischief red `--clay: #A9472D` for buttons and the chiles; red sold dots; “Available” tags |
| “Inquire” only, no “Buy now” | “Buy now” on available works (hidden for sold ones), plus Inquire and “See it on your wall” |
| No Western motifs (no cacti) | A single cholla or prickly pear, chile ristras, luminarias and farolitos, all requested by the artist |
| Flat File, drawers, salon wall | Shop the Gallery, with three dropdowns and a two-row “See more” |
| Mono uppercase documentation labels | Uppercase, open-tracked Archivo for the menu, buttons and tags |

Don’t open a design discussion about any of these. If you notice one that looks like a mistake, mention it in your report and leave it as it is.
</ground_truth>

<frontend_lock>
**You may not change:** layout, colors, type, sizes, spacing, copy, artwork, cut-outs, illustrations, animations, sounds, interactions, section order, or any of the light settings.

**You may change** what doesn’t alter the rendered page:
- tags in `<head>`
- how images are loaded or encoded, when the result looks identical
- data wiring
- removing files nothing references
- added files that aren’t pages (`robots.txt`, `sitemap.xml`, icons)
- documentation
- tooling under `tests/`

If a fix would change what a visitor sees, don’t make it. That includes an accessibility issue whose fix needs a new color or size. Write it up under “Proposals” in your report, with the exact change you would make.

The screenshot comparison in `<verification>` enforces this: before and after must match.
</frontend_lock>

<constraints>
- The site stays static, with no build step. It must keep running with `python3 -m http.server 5178 --directory site`.
- Don’t add npm, a bundler or a framework to `site/`. Test tooling goes in `tests/`, with its own `package.json`, and is never served.
- `js/cat.js` and `js/hares.js` read painting pixels with `getImageData` to cut the cat and the hares out in the browser. Their source images (`r1c3`, `r2c2`) must stay as same-origin, lossless PNGs at the same paths.
- Paintings are never tinted, cropped, recompressed with visible loss, or overlaid. The same applies to the cut-out PNGs in `art/cut/`.
- Don’t invent titles, sizes, prices or biography. Untitled works stay as the build shows them (`TITLE_PLACEHOLDER` in `js/data.js`).
- Keep `prefers-reduced-motion` behavior exactly as it is.
- Remove any scratch files you created before you finish.
</constraints>

<needs_owner_input>
These need the artist. Don’t guess them, and don’t stop the rest of the work for them. Leave each one wired up with a clearly marked placeholder and list it in your report.

1. **Sign-up provider.** Set `SIGNUP_ENDPOINT` in `js/site.js` (the code already POSTs JSON `{ email }`). Until it’s set, the form falls back to a prefilled email, which is fine for launch.
2. **Buying.** “Buy now” currently opens a prefilled email (`BUY` in `js/data.js`), and prices are TBD. Don’t build a cart or checkout. If the artist chooses a payment link per work, it goes in `data.js` as a `buyUrl` field, falling back to the email.
3. **Titles** for the works that don’t have one yet (`TITLES` in `js/data.js`).
4. **Sizes** for any work that isn’t a 6″ study. The wall tool reads `size` from `data.js`.
5. **The domain and host.** Assume `https://connyre.studio`, based on the contact address, for canonical and Open Graph URLs. Keep it in one place so it’s easy to change.
</needs_owner_input>

<work>
Do these in order. Commit after each with a message that names it.

1. **Baseline.** Create `tests/` with Playwright (`@playwright/test`) and a `playwright.config` whose `webServer` runs the python command above. Write `tests/visual.spec.js`:
   - Take full-page screenshots at 1440×900, 1024×768 and 375×812, at both `noon` and `dusk` (set `localStorage['connyre-hour']` before load), with `reducedMotion: 'reduce'`.
   - Wait for fonts (`document.fonts.ready`) and for the network to go idle before each capture. The plaster textures are seeded, so captures are repeatable. Animations have random timing, and reduced motion stops them.
   - Fail on any console error, page error or failed request.

   Run `npx playwright test --update-snapshots` **once, before any other change**, and commit the snapshots. This is the record of the approved front end.
2. **Head metadata.** In `index.html`:
   - a favicon and apple-touch-icon cut from the existing `art/wordmark-red.png` (a crop or scale of existing art, nothing newly drawn)
   - `<link rel="canonical">`
   - Open Graph and Twitter card tags, using the existing title and description, with a painting from `art/` as the share image
   - `theme-color` matching the sky
3. **Image delivery.** Measure page weight and load time first; `art/` is about 19 MB of PNG.
   - Add `loading="lazy"` and `decoding="async"` to every image below the first screen, including the cards `js/site.js` creates. Add explicit `width`/`height` wherever they’re missing.
   - Then, if it saves real weight, add **lossless** WebP (or AVIF) versions served through `<picture>`, with the PNG as fallback. Never do this for the two pixel-read sources named in `<constraints>`.
   - Report the before and after numbers.
4. **Housekeeping.**
   - Delete `art/cut/plate16-*.png` after grepping to confirm nothing references them.
   - Add `robots.txt` and `sitemap.xml`.
   - Update `site/README.md`: the portrait is already in place, so remove it from “To do before launch”, and note the new head tags, the image formats and how to run `tests/`.
5. **Docs.** At the top of each file in `docs/`, add one line saying the R5 build in `site/` has replaced it and that `site/README.md` is the current reference. Don’t rewrite them otherwise.
6. **Accessibility audit, report only.** Run axe-core (`@axe-core/playwright`) at both light settings. Fix only what can be fixed without a visible change: missing names, roles, `aria-*`, alt text and heading levels. List everything else as Proposals.
</work>

<verification>
After each step, run `npx playwright test` from `tests/`. Every screenshot must match the baseline; Playwright’s default threshold is enough.

If a snapshot differs, your change altered the front end. Revert or rework it. **Never update the snapshots after the baseline.** Lazy loading must not change a full-page capture; if it does, scroll the page through before capturing rather than touching the baseline.

Then serve the site with the python command and spot-check by hand:
- “Wake the room” runs the whole chain
- the hour switch works
- the gallery dropdowns and “See more” work
- the wall tool works
- the cat and hares still cut out and move (these read pixels, so they’re where image changes would break first)
</verification>

<done_when>
- [ ] `python3 -m http.server 5178 --directory site` serves the full site, and there’s still no build step.
- [ ] `npx playwright test` passes against the original baseline, at all 6 sizes and settings, with zero console errors.
- [ ] Head metadata, robots.txt and sitemap.xml are in place, and the domain is defined in one place.
- [ ] Page weight is lower or unchanged, with before and after figures recorded. The cat and hares still work.
- [ ] Unused files are removed, and `site/README.md` and the `docs/` notes are updated.
- [ ] Every `<needs_owner_input>` item has a marked placeholder and appears in the report.
</done_when>

<final_report>
Finish with a short report:
1. The test command and the tail of its output.
2. What changed, step by step, with page weight and load time before and after.
3. **Needs the artist:** the open items from `<needs_owner_input>`.
4. **Proposals:** visible changes you think would help (accessibility first), each with the exact edit. None have been applied.

Say plainly what isn’t done.
</final_report>

---

## Why the prompt is written this way

Sources:
- [Anthropic: Prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices). Used for clear instructions with the reasons behind them, XML-tagged sections, git as the progress record, and giving Claude a way to verify its own work.
- [Anthropic frontend-design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md). Its rule that the brief’s own words win over any design default is why the approved build is locked here, Western motifs and all.
- [Claude Code best practices](https://code.claude.com/docs/en/best-practices). Used for “give Claude a check that comes back pass or fail” (the screenshot baseline), asking for evidence in the report, and plain wording instead of ALL CAPS.
- [Anthropic: Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5). Used for naming which stops are wanted: owner input doesn’t halt the rest of the work.
- [web.dev: Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds) and [W3C: What’s new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/), the yardsticks for the image and accessibility steps. These two pages were confirmed through search results, because this session’s network blocks those sites.
