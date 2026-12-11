# Connyre Studio site (R5 Adobe Casita, built)

Static site with no build step. To preview it, run:

    python3 -m http.server 5178 --directory site

## Files
- `index.html`: the page (facade, long room, truck wall, Shop the Gallery (`#shop`), “Try it in your casita”, About (“Old Soul, New Tricks”, with the portrait in `art/connyre-portrait.jpg`), Good Company)
- `css/site.css`: styles and the two light settings, High Noon (`data-hour="noon"`) and Cocktail hour (`data-hour="dusk"`). At Cocktail hour the farolitos and luminarias are lit, the menu turns white and the wordmark turns bone. A visitor's old saved `night` setting opens as Cocktail hour. Shared buttons are `.btn-red` (Mischief red, `var(--clay)`) and `.btn-white`.
- `js/plaster.js`: generates the adobe surfaces in the browser (lit mud plaster with straw, vigas, latillas, saltillo tile)
- `js/scene.js`: walls with cracks, rain-splash wear, exposed adobe brick, canales, farolitos, ristras (chiles in tiers under a pale raffia tassel: hanging cord, short tuft, wrapped neck, and a skirt of strands spilling over the top chiles), a soft light wash behind the hero and truck-wall copy (for contrast), rocks and succulents (agave, yucca, hens and chicks) along the foot of the truck wall, luminarias along the front edge of the truck road (below the line the truck drives on), and the quoted title under each nicho painting; stage scaling; hour switch
- `js/rig.js`: cutout puppets. The polygons in `RIGS` define the moving parts of each cutout PNG.
- `js/room.js`: the long room's interior (vigas and latillas, saltillo floor in perspective, rug, sun from the window, props including a Pendleton pillow, a sheepskin on the banco, a blanket on the ladder, a cactus in the olla and pillar candles that are lit at Cocktail hour). The ladder is drawn in its own layer above the coyote, so he walks behind it. The ceiling was lowered 100px: the room stage is 1440×852 and the floor starts at 676.
- `js/longroom.js`: the long room's cast and what wakes it. See below.
- `js/creatures.js`: what the snake, the coyote (Dress for the Party You Want) and the truck do, the nicho candles he lights as he passes (all of them stay lit at Cocktail hour), plus the optional synthesized sound (including the rifle's bang)
- `js/visualize.js`: the wall preview tool. Four rooms: Sun-baked (adobe plaster, saltillo), Classic (smooth light wall above a chair rail, white panelled wainscot below, baseboard, oak floor), Loft (brick, polished concrete) and Cabin (clear cedar boards, irregular flagstone). Every room has shoe moulding. Pieces hang at their true size from `data.js`; visitors can't resize them.
- `js/cat.js`: the bandit cat from Plate 3 (`r1c3`). Every 3½ to 7 seconds while the truck wall is in view he pops his head over the parapet, looks round, and licks his paw. His head is cut from the painting in the browser (the pink ground is flooded away); the paw is SVG. With reduced motion he only peeks.
- `js/hares.js`: the two boxing hares from `r2c2`, in About. They're cut out of the painting in the browser (cream ground and earth removed, then split into pieces: the two biggest are the hares, the strokes between their noses are the "pow") and do a battle dance: hopping in turn, jabbing, ducking, the pow flashing as each jab lands. Only while on screen; still with reduced motion.
- `js/data.js`: the 30 works, each with `year` (2026), `sold` (from the `SOLD` list of plate numbers) and `series` (which gallery dropdown it sits in). Only artist-supplied titles are used; untitled works show just the year (`TITLE_PLACEHOLDER` is empty). The 30x30 Studies are acrylic on canvas, 6″ × 6″ (`SERIES.studies`). Price is still TBD.
- `js/site.js`: builds Shop the Gallery. It has three dropdowns: Original Paintings, 30x30 Studies (open by default, all 30 works) and Original Fiber Works. A dropdown with no works says "Coming soon". Each shows two rows of cards (based on the live column count) behind "See more". Sold works get a red "Sold" tag and the rest an "Available" tag. A work's panel is headed by its dropdown's name, lists medium · size · year, and has a "Buy now" button (hidden for sold works). The skip link, "Work", "Shop all Works", the truck wall's "Explore" and About's "Explore Work" open 30x30 Studies; "Join Good Company" lands in the email field.

## The long room cast
Four nichos, left to right. Each moving part is a full-size cut-out PNG in `art/cut/` laid over an "-empty" copy of the painting with that part painted out.

- **Woman’s Two Best Friends** (`r5c2`, the woman with her Dalmatian and lever rifle): `plate22-empty.png`, `plate22-dog.png` (the dog's head), `plate22-rifle.png`. She raises the rifle and fires one shot into the sky with a muzzle flash, smoke and recoil. The dog turns his head toward the bang. That shot wakes the room. Hover: the dog turns his head.
- **Count Stitches Twice & Blessings Thrice** (`r6c4`): `stories-empty.png`, `stories-fire.png`, `stories-yarn.png`. The shot startles her and the ball of yarn drops straight down out of the painting onto the banco, bounces, rolls left and tips off onto the floor, trailing yarn; her fire flares when the heart lands.
- **Wanted for Stealing Hearts…** (`r3c2`): `wanted-empty.png`, `wanted-glasses.png`, plus two SVG eyes (only the near one winks). He lowers his sunglasses, winks, and sends a heart leaping (about 220px up) onto her fire.
- **Dress for the Party You Want** (`r3c4`, the coyote in the party hat): `fox-empty.png`, `fox-sprite-clean.png`, rigged in `js/rig.js`. He hops down, chases and bats the yarn back, and lights each nicho's candle as he passes its centre. The candle burns a few seconds after he's gone.

"Wake the room" (`[data-wake="room"]`) runs the whole sequence. It also runs on its own now and then when the room is in view. With reduced motion turned on, nothing moves on its own: the paintings stay as painted.

`plate16-empty.png` and `plate16-horn.png` are left over from the party-blower coyote that Woman’s Two Best Friends replaced. Nothing uses them.

## To do before launch
- Set `SIGNUP_ENDPOINT` in `js/site.js`. Until it is set, the form opens a prefilled email instead.
- Supply real dimensions in `data.js` for any work that isn't a 6″ study (the wall tool reads `size` from there).
- Add the studio portrait (`.portrait-window`).
