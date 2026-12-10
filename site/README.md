# Connyre Studio site (R5 Adobe Casita, built)

Static site with no build step. To preview it, run:

    python3 -m http.server 5178 --directory site

## Files
- `index.html`: the page (facade, long room, truck wall, flat file, “Try it in your casita”, about, Good Company)
- `css/site.css`: styles and the three light settings (Noon / Cocktail hour / Porch light)
- `js/plaster.js`: generates the adobe surfaces in the browser (lit mud plaster with straw, vigas, latillas, saltillo tile)
- `js/scene.js`: walls with cracks, rain-splash wear, exposed adobe brick, canales, farolitos, ristra; stage scaling; hour switch
- `js/rig.js`: cutout puppets. The polygons in `RIGS` define the moving parts of each cutout PNG.
- `js/creatures.js`: what the snake, the coyote (Plate 14) and the truck do, plus the optional synthesized sound
- `js/visualize.js`: the wall preview tool
- `js/data.js`: the 30 works. Only artist-supplied titles are used. Size, medium, year and price are still TBD.

## To do before launch
- Set `SIGNUP_ENDPOINT` in `js/site.js`. Until it is set, the form opens a prefilled email instead.
- Supply real dimensions in `data.js`, then give each piece its true size in the wall tool.
- Add the studio portrait (`.portrait-window`).
