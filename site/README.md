# Connyre Studio site (R5 Adobe Casita, built)

Static site with no build step. To preview it, run:

    python3 -m http.server 5178 --directory site

## Files
- `index.html`: the page (facade, long room, truck wall, flat file, “Try it in your casita”, about, Good Company)
- `css/site.css`: styles and the two light settings, High Noon (`data-hour="noon"`) and Cocktail hour (`data-hour="dusk"`). At Cocktail hour the farolitos and luminarias are lit, the menu turns white and the wordmark turns bone. A visitor's old saved `night` setting opens as Cocktail hour. Shared buttons are `.btn-red` (Mischief red, `var(--clay)`) and `.btn-white`.
- `js/plaster.js`: generates the adobe surfaces in the browser (lit mud plaster with straw, vigas, latillas, saltillo tile)
- `js/scene.js`: walls with cracks, rain-splash wear, exposed adobe brick, canales, farolitos, ristra, a soft light wash behind the hero and truck-wall copy (for contrast), the cholla peeking over the truck wall, and the bold title under each nicho painting; stage scaling; hour switch
- `js/rig.js`: cutout puppets. The polygons in `RIGS` define the moving parts of each cutout PNG.
- `js/room.js`: the long room's interior (vigas and latillas, saltillo floor in perspective, rug, sun from the window, props including a Pendleton pillow). The ceiling was lowered 100px: the room stage is 1440×852 and the floor starts at 676.
- `js/longroom.js`: the long room's cast and what wakes it. See below.
- `js/creatures.js`: what the snake, the coyote (Plate 14) and the truck do, the nicho candles he lights as he passes, plus the optional synthesized sound (including the rifle's bang)
- `js/visualize.js`: the wall preview tool
- `js/data.js`: the 30 works. Only artist-supplied titles are used. Size, medium, year and price are still TBD.

## The long room cast
Four nichos, left to right. Each moving part is a full-size cut-out PNG in `art/cut/` laid over an "-empty" copy of the painting with that part painted out.

- **Plate 22** (`r5c2`, the woman with her Dalmatian and lever rifle): `plate22-empty.png`, `plate22-dog.png` (the dog's head), `plate22-rifle.png`. She raises the rifle and fires one shot into the sky with a muzzle flash, smoke and recoil. The dog turns his head toward the bang. That shot wakes the room. Hover: the dog turns his head.
- **By Morning There Will Be Stories** (`r6c4`): `stories-empty.png`, `stories-fire.png`, `stories-yarn.png`. The shot startles her and the ball of yarn drops about 90ms after it (650ms after the room wakes) and rolls across the floor; her fire flares when the heart lands.
- **Wanted for Stealing Hearts…** (`r3c2`): `wanted-empty.png`, `wanted-glasses.png`, plus an SVG eye. He lowers his sunglasses, winks, and sends a heart leaping (about 220px up) onto her fire.
- **Plate 14** (`r3c4`, the coyote in the party hat): `fox-empty.png`, `fox-sprite-clean.png`, rigged in `js/rig.js`. He hops down, chases and bats the yarn back, and lights each nicho's candle as he passes its centre. The candle burns a few seconds after he's gone.

"Wake the room" (`[data-wake="room"]`) runs the whole sequence. It also runs on its own now and then when the room is in view. With reduced motion turned on, nothing moves on its own: the paintings stay as painted.

`plate16-empty.png` and `plate16-horn.png` are left over from the party-blower coyote that Plate 22 replaced. Nothing uses them.

## To do before launch
- Set `SIGNUP_ENDPOINT` in `js/site.js`. Until it is set, the form opens a prefilled email instead.
- Supply real dimensions in `data.js`, then give each piece its true size in the wall tool.
- Add the studio portrait (`.portrait-window`).
