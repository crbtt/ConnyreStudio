# ToDo: R5 Adobe Casita, revision pass

You are working on the Connyre Studio site in `site/`. It is a static site with no build step:

```
python3 -m http.server 5178 --directory site
```

(`.claude/launch.json` already has a preview entry for it.) Read `site/README.md` first for the file map. Make every change below, check each one in the browser, then tick its box.

## Rules for the whole pass

- **Paintings are never tinted, cropped or overlaid.** Light falls on the house, not the art. The one exception is item 7.3, where we repair a cut-out PNG so it matches the painting's own background.
- **"Mischief red"** is the red of *mischief* in the hero headline: `--clay: #A9472D` in `css/site.css`, used by `.copy h1 em`. Wherever this file says "Mischief red", use `var(--clay)`. Don't add a new hex value.
- **Minimum font size is 10px.** This covers every breakpoint and every `calc(... * var(--k))` value at the smallest stage scale. Use `max(10px, …)` wherever a size scales down.
- There will only be **two light settings**: `noon` (labeled "High Noon") and `dusk` (labeled "Cocktail hour"). Anything that used to depend on `night` must be moved to `dusk` or removed. The items below say which.
- Keep `prefers-reduced-motion` working. New animations should have a still fallback.
- When you finish, update `site/README.md` so it describes two light settings and the new long-room cast.

---

## 1. Light settings and header

- [x] **1.1 Remove "Porch light".**
  - Delete the `night` button from the header's `.hour` radiogroup and from the wall tool's `#viz-light` group (`index.html`).
  - Remove the `[data-hour="night"]` rules from `css/site.css`, including the `@media` block, the `night` entry in `HOURS` (`js/scene.js`), the `night` entry in `LIGHT` (`js/visualize.js`), and any `night` branches in `js/room.js`, `js/longroom.js` and `js/creatures.js`.
  - In `js/scene.js`, the clock-based default (around line 279) must return `'dusk'` for evening and night hours. If `localStorage['connyre-hour']` holds `'night'`, treat it as `'dusk'`.
  - Things that were lit only at night (farolitos, nicho candles, the tin lantern, the bone wordmark, stars and moon) either move to dusk, as items 1.5 and 5.6 describe, or are deleted. Don't leave dead CSS behind.
- [x] **1.2 Rename "Noon" to "High Noon"** in the header and in the wall tool's Light picker. The data value stays `noon`.
- [x] **1.3 Space the top menu evenly.** The four links in `.site-head nav` (Work, Try it at home, About, Good Company) must have identical gaps between them, measured edge to edge. Check this at 1440px, at 1024px and on mobile.
- [x] **1.4 Make the light toggle a step smaller than the menu.**
  - The High Noon / Cocktail hour pill should read as secondary to the nav: a slightly smaller font size and a slightly tighter pill. For example, nav 13px and pill 11px.
  - Don't go under 10px. The mobile rule at `css/site.css` around line 332 is currently 9.5px; fix it.
- [x] **1.5 Make the menu white at Cocktail hour.** When `data-hour="dusk"`, set the nav links, the hour pill (border and labels) and the Sound button to white.
  - The checked pill button still needs to read as selected: use a white background with dark text.
  - The wordmark stays as it is unless it becomes illegible. If it does, switch to the bone wordmark at dusk.

## 2. Hero (facade)

- [x] **2.1 Remove the wooden gutter at top left.** This is the canal at `[312, 136]` in `WALLS.hero.canales` (`js/scene.js`); it overlaps the vigas. Remove it and its tannin streak. Keep the right-hand canal.
- [x] **2.2 Light the luminarias at Cocktail hour.** The `.faro` glow and flicker that were on `[data-hour="night"]` now apply at `dusk`. This covers every farolitos group: hero parapet, hero ground and truck ground.
- [x] **2.3 Keep text clear of the luminarias.** On the hero, the ground strip at `top:820px` holds "Walk through the house" and "Snake in the Glass · Plate 20 · wake him". Neither may be covered by a farolito, at any stage scale or on mobile. Move the bags (`buildFarolitos` in `js/scene.js`) or the text, whichever looks better. Do the same check on the truck wall.
- [x] **2.4 Make the chile ristras match Mischief red.** The `#chile` radial gradient in `buildRistra` (`js/scene.js`) uses `#E2492B → #A91F14 → #4E0B07`, which is too orange and too saturated. Rebuild it around `--clay`: a lighter highlight, `#A9472D` as the mid tone and a deep shadow of the same hue. This affects both the hero ristra and the long-room ristra.

## 3. Type and legibility (site-wide)

- [x] **3.1 Give paragraph text a wider face, closer to the menu font.** Paragraphs currently use Archivo at default width. The menu uses Archivo with open tracking and a 600 weight.
  - Keep Archivo, but make the paragraphs wider. Use `font-stretch` of about 108–115% plus a little letter-spacing, around 0.01–0.03em.
  - Bump the weight to 450–500 so the text holds up on plaster.
  - Paragraphs stay sentence case, not uppercase.
  - Apply this to `.hero-copy p`, `.ff-head p`, `.casita-head p`, `.about-copy p`, `.gc p`, `.panel-doc` body text and `.fine`. Then check that line lengths still look right.
- [x] **3.2 Increase contrast behind text.** Lighten the wall slightly wherever copy sits on plaster: the hero copy block and the truck copy block.
  - Prefer a soft, feathered light wash on the wall behind the copy, so the text looks like it's sitting in a patch of better light. The alternative is a gently lighter plaster base for that area.
  - Don't put a box behind the text, and don't change the text color away from the palette.
  - Target WCAG AA: 4.5:1 for body text and 3:1 for large headings, at both light settings. Measure the contrast; don't eyeball it.
- [x] **3.3 Enforce the 10px minimum.** Grep `css/site.css` and the JS (inline styles, SVG `<text>`) for every font size. Fix anything below 10px, including scaled `calc(... * var(--k))` values at mobile widths.
- [x] **3.4 Put a bold title directly under each painting in a niche.**
  - This covers every square painting hung in a `.nicho`: Snake in the Glass in the hero, the four long-room paintings, and Don't Tell Mom We Took Her Truck on the truck wall.
  - Place the title inside the niche, centered under the painting's bottom edge, with a small gap. Use bold Archivo, the paragraph width from 3.1 and sentence case.
  - Use the title from `TITLES` in `js/data.js`. Untitled works read "Plate NN".
  - Keep it legible at both light settings: at least 4.5:1 against the niche plaster and at least 10px at every stage scale.
  - The title must not cover the painting, and nothing should overlap it: farolitos, candles, the coyote's shadow or the yarn strand.
  - Long titles (Wanted… is long) wrap to two lines at most. Make sure the niche leaves room for that.

## 4. Direction links become buttons

- [x] **4.1** Make these clear, solid buttons: **Mischief red background, white text**, uppercase, in the same type style as the menu. Give each a visible hover state (slightly darker red) and a focus ring.
  - "All 30 works →" (`.room-actions`)
  - "Walk through the house ↓" (hero `.ground`). It's currently a plain `<span>`: make it an `<a>` that scrolls to the long room.
  - "Inquire →" (truck copy) and "Inquire" (the work panel, `#panel-inquire`)
  - "See it on your wall →" (truck copy and the work panel, `#panel-viz`)

  Create one shared class, for example `.btn-red`, and use it everywhere. Don't style each button separately.

## 5. The long room

- [x] **5.1 Remove the title "The long room."** Delete the `<h2 id="lr-title">`. Replace the section's `aria-labelledby` with `aria-label="The long room"` so screen readers still get a name.
- [x] **5.2 Make "Wake the room" white.**
- [x] **5.3 Remove the text under the room.** Delete `.room-captions` (the caption band below the floor) and its CSS. Each painting's title now sits under it inside its niche (3.4), and the work buttons on each nicho remain the way to open a piece.
- [x] **5.4 Lower the ceiling to cut the empty wall.** There is too much bare plaster between the ceiling beam and the nichos.
  - Pull the composition up: the nichos, banco, floor, props and traveler paths all move.
  - Shrink the section's `data-h` (currently 1040) by the space saved here and by the space freed in 5.3.
  - Keep `room.js` in sync. Its `EYE`, `ART` and floor/ceiling geometry are in stage px. So are `FLOOR` and `SEAT` in `longroom.js` and the fox/yarn paths in `creatures.js`. Nothing should float or sink after the move.
- [x] **5.5 Make the nichos shorter so the square paintings sit centered.**
  - Every painting is a 220×220 square hung `bottom:36px` inside a niche that is 380 or 420 tall, which leaves a tall empty space above it.
  - Shorten all four nichos so each painting has equal space above and below. The arched ones still need room for the arch.
  - Measure "below" from the bottom of the title (3.4), not from the bottom of the painting, so the painting and its title sit together as one centered block.
  - Update `ART` in `room.js` to match.
- [x] **5.6 Light the candles when the coyote walks past.** Each nicho has a `.candle`, which used to be lit only at night.
  - When the Plate 14 coyote traveler (`js/creatures.js`) passes a nicho's center, light that nicho's candle: fade up with a flicker.
  - Let each candle burn for a few seconds after he's gone, then fade out.
  - This happens at both light settings.
- [x] **5.7 Give the rug a warmer base.** In `Plaster.rug` (`js/plaster.js`), warm the `cream` and `oat` ground colors toward a sun-warmed wool: more yellow-red and less grey. Warm `grey` a little too. Leave the pattern alone.
- [x] **5.8 Make the banco pillow Pendleton colors.** Replace `pillowStripes` (`js/room.js`, around line 224) with a classic Pendleton trade-blanket palette: turquoise, Mischief-adjacent red, ochre gold, black and cream.
  - Ideally use a stepped or arrow band instead of plain stripes.
  - Keep it small-scale so it reads as a pillow, not a rug.
- [x] **5.9 Shorten the yarn drop delay.** In `ruckus()` (`js/longroom.js`) the yarn falls 1250ms after the room wakes. Bring that down to about 600–700ms. Once item 7.1 is done, time it to land just after the rifle shot.

## 6. Wanted… (the cowboy, Plate 12, `r3c2`)

- [x] **6.1 Move the winking eye up.** The SVG eye in `longroom.js` (around lines 95–103, centered near `267, 250` in painting px) sits too low.
  - Move it up so it sits directly under his red brow, and scale it to about 85–90% of its current size.
  - Open `art/cut/wanted-empty.png` to find the brow line exactly.
  - Move the clip path, the lid's `transform-origin` and the heart's start point (`at(P.wanted, 262, 268)`) to match.
- [x] **6.2 Make his heart leap higher.** The heart's arc is `- Math.sin(Math.PI * v) * 110`. Raise the peak substantially, to around 200–240px, and let it rise faster at the start so it reads as a leap. It still has to land on her fire.

## 7. Cast changes

- [x] **7.1 Replace the party-blower coyote (Plate 16, `r4c1`) with the woman and her Dalmatian.**
  - **Find the plate first.** Look through `site/art/r*c*.png` for the painting of a woman with a Dalmatian and a rifle, and record its id. If you can't identify it with confidence, stop and ask before going further.
  - Put that painting in the first long-room nicho. Update `index.html`, its `work-hit` `data-work` and its `aria-label`, `P.howl` in `longroom.js` (rename it to something fitting) and `ART` in `room.js`.
  - Remove the party-horn layer, its rig entry in `rig.js` and its gust/confetti code. Leave `plate16-*.png` on disk but unreferenced.
  - **New cut-outs** (into `site/art/cut/`, same approach as the existing `*-empty.png` and layer PNGs):
    - an "empty" plate with the dog's head and the woman's rifle arms filled in
    - a dog-head layer
    - a rifle/arms layer
  - **Animation:** the dog turns his head (a smooth turn with a small settle). The woman raises the rifle and **fires once into the sky**: a quick muzzle flash, a small puff of smoke that drifts and fades, and a short recoil. Then she lowers the rifle.
  - Make the shot the event that wakes the room, the way the horn was. It startles the knitter, so the yarn drops (5.9).
  - Add a short "bang" to the sound kit, used only when sound is on.
  - Use the same idle "lean in" pattern the other paintings have: on hover, the dog turns his head only.
- [x] **7.2 Clean up the party-hat coyote's outline (Plate 14, `r3c4`).** When he jumps out of the frame (`fox-sprite-clean.png` / the fox rig in `rig.js`), his cut-out is wrong in two places:
  - The **blue between his front feet** is painting background and must be transparent in the sprite.
  - The **blue on his stomach** is part of his body and must stay opaque.

  Fix the sprite's alpha, the rig polygons, or both, so the silhouette is clean and has no blue fringing.
- [x] **7.3 Match the blue background when he's gone.** When the coyote leaves the frame, the hole in `fox-empty.png` shows muddy brown. Repaint the hole so it continues the painting's own blue background smoothly: same hue, value and brush texture, with no brown halo at the edge. This is the one exception to the "never tint" rule: the goal is to restore the original painting's background, not to change it.

## 8. Truck wall

- [x] **8.1 Add a cactus to the background.**
  - Place it beyond the wall, against the sky or mesa, for example peeking over the lower parapet step. Don't put it in front of the painting.
  - Use a Northern New Mexico species such as **cholla** or **prickly pear**, not a saguaro, which is Arizona.
  - Draw it in the same hand-made style as the vigas and ristra (generated SVG/CSS, lit by `--lx/--ly`), and give it a subtle look at each light setting.
  - Note: the Round 4 brief (`design/…Round_4_Brief.md`, line 73) bans cactus "used as decoration". The artist has asked for this one, so keep it to a single, understated plant.
- [x] **8.2 Remove the eyebrow above the heading.** Delete the "Plate 30" line (`<span class="mono accent">` in `.truck-copy`) and its CSS, including the dusk/night color rule for `.truck-copy .accent`.
- [x] **8.3 Change the large heading to "Interesting Work for Interesting Walls".**
  - Replace the text of `<h2 id="truck-title">`. Keep the heading's size and style.
  - The section is no longer named after the truck painting, so the painting's own title now comes from its niche label (3.4). Its `work-hit` aria-label and alt text keep the real title.
  - The Inquire and See it on your wall buttons still refer to the truck painting (`r6c5`). Leave their targets as they are.
  - Re-check the copy block's layout and the contrast wash from 3.2 with the new, shorter heading.

## 9. Shop the Gallery (formerly "The flat file")

The gallery is the `#flat-file` section in `index.html`. Its cards are built in `js/site.js` (the `// flat file` block), its works come from `js/data.js`, and its styles are the `.flat-file`, `.ff-head`, `.sheets`, `.sheet`, `.sheet-cap` and `.chop` rules in `css/site.css`.

- [x] **9.1 Rename it "Shop the Gallery".**
  - Change the `<h2 id="ff-title">` text. The CSS already sets it in uppercase.
  - Rename the section id to `#shop`, and update everything that points at it: the skip link, the nav's "Work" link and "All 30 works →" in the long room.
  - Following any of those links should open the 30x30 Studies dropdown (9.3) and scroll to it.
- [x] **9.2 Give the gallery a warmer, slightly brighter background.**
  - The current color is `#EADBC3` under `grain.png`. Move it a little toward yellow-red and a little lighter, around `#F2DCBA`, and keep the grain.
  - It must still read as a different room from Try it in your casita, and text on it must still pass AA contrast.
- [x] **9.3 Split the gallery into three dropdowns.**
  - Place them under the heading block, in this order: **Original Paintings**, **30x30 Studies**, **Original Fiber Works**.
  - Build each one as a real disclosure: a `<details>`/`<summary>`, or a button with `aria-expanded` and `aria-controls`. It should have a clear open/closed chevron, be keyboard operable and have a visible focus ring.
  - Each dropdown header shows the name in the heading style and its subtitle underneath:
    - Original Paintings: "Painted with love, but also attitude"
    - 30x30 Studies: "30 original 6"x6" studies completed in 30 days"
    - Original Fiber Works: "Needle felted with merino wool by hand"
  - The subtitle shows whether the dropdown is open or closed.
  - **30x30 Studies** holds all 30 current works and is open by default. **Original Paintings** and **Original Fiber Works** start closed. When opened, each shows only "Coming soon", with no grid and no See more.
- [x] **9.4 Replace the subtitle under the main heading.** It should read exactly:
  > Open to see a piece up close, get the specs, or try it on your own wall. Join the Good Company subscription list to be first to know about limited edition print drops.
- [x] **9.5 Link to Good Company.**
  - Directly under that subtitle, add a link to the sign-up section (`#good-company`), for example "Join Good Company →".
  - Style it as a direction link with the shared red button from 4.1.
  - Following it should move focus to the email field.
- [x] **9.6 Show two rows, then "See more".**
  - Inside the 30x30 dropdown, show only the first two rows of cards, then a "See more" button.
  - Rows depend on how many columns fit, so work out the count from the grid's live column count: two rows times the number of columns. Recalculate it on resize.
  - "See more" reveals the rest and becomes "See fewer". When collapsing, scroll back to the dropdown header so the reader doesn't lose their place.
  - Hide the button if everything already fits in two rows.
  - The same logic should work for the other two dropdowns once they have works.
- [x] **9.7 Make the white border on each card smaller so more cards fit per row.**
  - `.sheet` padding is currently `12% 12% 8%`. Bring it to about half that.
  - Lower the grid's minimum column width (`minmax(min(220px, 42vw), 1fr)`) so a 1440px screen fits at least one more card per row than it does now.
  - The caption must still be readable, at 10px minimum.
- [x] **9.8 Change the caption under each painting to title and year.**
  - The caption becomes **title** on the left and **2026** on the right.
  - Remove "No. NN" and "Connyre" from the caption.
  - Add a `year: 2026` field to each work in `js/data.js` and read the year from there, not from a hard-coded string.
  - For works without an artist-supplied title, show the placeholder **"Title"**. Define it once as a constant in `data.js` so it's easy to find and replace when Connyre sends the real titles.
  - Use the same caption in the work panel (`.panel-sheet .sheet-cap` in `index.html`, filled by `open()` in `site.js`), and fill in the year where the panel says "Medium, size and year to come".
- [x] **9.9 Replace the red "C" tag with sold dots and add "Available" tags.**
  - Delete the `.chop` element from the cards and from the work panel, along with its CSS.
  - Add a `sold` flag to `js/data.js`. It is **true** for plate numbers **9, 10, 11, 15, 19, 20, 21, 24, 25 and 29** (`w.n`, which is the "No." number) and false for the rest.
  - **Sold:** place a small solid red dot (`--red-dot`) on a corner of the card's frame, the way a gallery marks a sold painting. Bottom right, sitting on the edge of the white border, reads most like a real sticker.
  - **Not sold:** place a small **"Available"** tag at the top right of the card. Use the menu type style (uppercase, open tracking), keep it at least 10px, and make sure it doesn't cover the painting.
  - Add the status to each card's accessible name, for example "By Morning There Will Be Stories, 2026, sold. Open details".
  - The work panel shows the same dot or tag. Inquire stays available for sold works too, so people can ask about similar pieces.

## 10. Round two: buttons, About, casita rooms, truck wall

- [x] Remove the "Walk through the house" button from the hero.
- [x] Under "Interesting Work for Interesting Walls", replace "Inquire" with "Explore", linking to Shop the Gallery.
- [x] Sold paintings: remove the "Buy now" button from the work's pop-up details.
- [x] Try it in your casita, Cabin: make the wood warmer and less knotty, like handsome cedar, with an irregular stone floor.
- [x] Try it in your casita: shoe moulding in every room.
- [x] Try it in your casita: the wall below the chair rail is white.
- [x] About: use the artist-supplied text (below) word for word.
- [x] About: use the artist-supplied photo as the portrait in the window.
- [x] Ristras: the top still isn't right. Look at real references and redo it.
- [x] Truck wall: set the luminarias low enough that the truck doesn't look like it's driving on top of them.
- [x] Let the bandit cat pop up more often.
- [x] Find and cut out the bunnies from the paintings, add them to About, and animate them doing a little battle dance together.

About text:

> **Old Soul, New Tricks**
> *Fine artist working primarily in fiber and acrylic*
>
> Connyre is a firm believer that intellectual curiosity and admiration for the tough work of living are made stronger by humor.
>
> Her work draws on a childhood in New Mexico and her family's Wyoming roots. The American west has gifted her an independent spirit and a "can-do" attitude, both of which find expression in her playful and irreverent approach to visual storytelling.
>
> Working in bold color, graphic forms, and unexpected subject matter, she makes a home in the nostalgic and the absurd.
>
> Connyre Studio is built on the belief that delight is no small thing—that a little levity can be just as meaningful as the things that move us deeply—and may be exactly what we need to brave the world with a grin.
>
> She hopes you take your joy very, very seriously.
>
> [Explore Work]

---

## Verification (do this before calling it done)

1. Serve the site and open it at 1440×900, at 1024px and at mobile (375×812).
2. Switch between High Noon and Cocktail hour. Confirm there is no Porch light anywhere, the menu turns white at dusk, the luminarias light at dusk, and the High Noon label is correct in both places.
3. Click "Wake the room" and watch the whole chain play out: the rifle shot, the yarn dropping sooner, the coyote chasing, the candles lighting as he passes, the cowboy winking at the corrected eye height, and the heart leaping higher. Check the coyote's outline and the blue hole he leaves behind.
4. On the truck wall, confirm the heading reads "Interesting Work for Interesting Walls" with no eyebrow above it. Take the truck and confirm the cactus is behind the wall and lit by the hour.
5. Confirm every niche painting has its bold title directly beneath it, readable at both hours and at all three widths, and that each long-room painting-and-title block sits centered in its niche.
6. In devtools, confirm no computed `font-size` is under 10px, and that hero and truck copy pass AA contrast at both hours.
7. Check that no text is covered by a farolito at any of the three widths.
8. Open each direction button and confirm it is red with white text and goes where it should.
9. Turn on `prefers-reduced-motion` and confirm the page still makes sense when nothing moves.
10. Confirm the console has no errors.
11. In Shop the Gallery:
    - the three dropdowns open and close with mouse and keyboard
    - 30x30 Studies is open by default and shows exactly two rows before See more, at all three widths
    - the other two dropdowns say Coming soon
    - every subtitle matches this file word for word
    - captions read title and 2026
    - the ten sold plates have red dots and every other card says Available
    - the nav, skip link and "All 30 works" all land on the open 30x30 dropdown

Report anything you couldn't finish or weren't sure about, especially the Dalmatian plate id and the cut-out repaints in 7.2 and 7.3.
