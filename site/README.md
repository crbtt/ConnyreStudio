# Connyre Studio site (R5 Adobe Casita, built)

Static site with no build step. To preview it, run:

    python3 -m http.server 5178 --directory site

## Files
- `index.html`: the page (facade, long room, truck wall, Shop the Gallery (`#shop`), “Try it in your casita”, About (“Old Soul, New Tricks”, with the portrait in `art/connyre-portrait.jpg`), Good Company). Its `<head>` carries the site's metadata (see “Head tags” below).
- `favicon.ico`, `favicon-32.png`, `icon-192.png`, `apple-touch-icon.png`: the interlocked C and O cut from `art/wordmark-red.png` (the touch icon on the gallery's bone ground, `#F2DCBA`).
- `robots.txt`, `sitemap.xml`: let search engines in, and list the one page.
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
- `js/art.js`: picks the lossless WebP copy of a piece of art for images made in script, with the PNG as fallback (see “Image formats”).
- `js/data.js`: the 30 works, each with `year` (2026), `sold` (from the `SOLD` list of plate numbers) and `series` (which gallery dropdown it sits in). Only artist-supplied titles are used; untitled works show just the year (`TITLE_PLACEHOLDER` is empty). The 30x30 Studies are acrylic on canvas, 6″ × 6″ (`SERIES.studies`). Prices aren't shown on the site; Shopify's checkout shows them. This is the built-in list the page draws first; `applyLive()` lays the live Shopify catalogue over it (see “Selling through Shopify”).
- `js/shop.js`: reads the catalogue from Shopify's Storefront API and starts checkout. See below.
- `js/site.js`: builds Shop the Gallery. It has three dropdowns: Original Paintings, 30x30 Studies (open by default, all 30 works) and Original Fiber Works. A dropdown with no works says "Coming soon". Each shows two rows of cards (based on the live column count) behind "See more". Sold works get a red "Sold" tag and the rest an "Available" tag. A work's panel is headed by its dropdown's name, lists medium · size · year, and has a "Buy now" button (hidden for sold works). When the Shopify catalogue arrives it patches the cards, nicho titles, panel and wall-tool tray in place, and "Buy now" goes to Shopify's checkout. The skip link, "Work", "Shop all Works", the truck wall's "Explore" and About's "Explore Work" open 30x30 Studies; "Join Good Company" lands in the email field.

## The long room cast
Four nichos, left to right. Each moving part is a full-size cut-out PNG in `art/cut/` laid over an "-empty" copy of the painting with that part painted out.

- **Woman’s Two Best Friends** (`r5c2`, the woman with her Dalmatian and lever rifle): `plate22-empty.png`, `plate22-dog.png` (the dog's head), `plate22-rifle.png`. She raises the rifle and fires one shot into the sky with a muzzle flash, smoke and recoil. The dog turns his head toward the bang. That shot wakes the room. Hover: the dog turns his head.
- **Count Stitches Twice & Blessings Thrice** (`r6c4`): `stories-empty.png`, `stories-fire.png`, `stories-yarn.png`. The shot startles her and the ball of yarn drops straight down out of the painting onto the banco, bounces, rolls left and tips off onto the floor, trailing yarn; her fire flares when the heart lands.
- **Wanted for Stealing Hearts…** (`r3c2`): `wanted-empty.png`, `wanted-glasses.png`, plus two SVG eyes (only the near one winks). He lowers his sunglasses, winks, and sends a heart leaping (about 220px up) onto her fire.
- **Dress for the Party You Want** (`r3c4`, the coyote in the party hat): `fox-empty.png`, `fox-sprite-clean.png`, rigged in `js/rig.js`. He hops down, chases and bats the yarn back, and lights each nicho's candle as he passes its centre. The candle burns a few seconds after he's gone.

"Wake the room" (`[data-wake="room"]`) runs the whole sequence. It also runs on its own now and then when the room is in view. With reduced motion turned on, nothing moves on its own: the paintings stay as painted.

## Selling through Shopify
Shopify is the one place pieces are edited. `docs/Adding-a-piece.md` is the guide for Connyre.

**How it works.** `js/shop.js` POSTs GraphQL to `https://{STORE_DOMAIN}/api/{API_VERSION}/graphql.json` with plain `fetch` (no SDK):
- When the page opens, after `data.js` has drawn everything, one query asks for the products in the three collections `original-paintings`, `30x30-studies` and `original-fiber-works` (one per dropdown): title, `availableForSale`, the first variant's id, the image, and the metafields `custom.medium` (text), `custom.size_in` (number), `custom.year` (number) and `custom.plate` (text, e.g. `r3c2`). The answer is kept in `sessionStorage` for 5 minutes, so moving around the page doesn't ask again.
- `applyLive()` in `data.js` lays it over `WORKS`. A product whose `plate` names one of the 30 paintings updates that work (its title, unless the title is just “Plate N” or “Untitled”, which leaves it untitled as now; Sold when `availableForSale` is false; medium, size, year; its dropdown). A painting with no product isn't for sale, so it shows Sold with no Buy now. A product with no plate is a new piece, added to its dropdown with its Shopify image (sized by `Image.url(transform:)`).
- “Buy now” calls `cartCreate` with that one variant, quantity 1, and goes to the returned `checkoutUrl` (Shopify's own page; card details never touch this site). The button is `aria-busy` and ignores clicks while that runs. If Shopify says the piece is no longer available, the card and panel turn Sold.
- Shopify text goes into the page escaped (`esc()` in `data.js`) or as `textContent`.

**Fallback.** Until `STORE_DOMAIN` and `PUBLIC_TOKEN` are filled in, `shop.js` does nothing and the site is exactly as before: `TITLES` and `SOLD` in `data.js`, and “Buy now” opens the prefilled email (`BUY`). With a store set up, if the request fails or takes more than 4 seconds, the page stays as `data.js` drew it, and “Buy now” stays hidden (no product is known, and it never falls back to email).

**Setting up the store** (once):
1. In Shopify, install the **Headless** channel and create a storefront. Copy its **public** Storefront access token into `PUBLIC_TOKEN`, and the store's `….myshopify.com` domain into `STORE_DOMAIN`, both at the top of `js/shop.js`. Then uncomment the `preconnect` line in `index.html`'s `<head>` with the same domain.
2. Give the token only these Storefront API permissions: read product listings, read collection listings (the dropdowns are collections), and read and write checkouts (for the cart). It doesn't need the inventory permission. Never put an Admin API token or a private token in the site.
3. Create the three collections with the handles above, and the four product metafield definitions (namespace `custom`, keys `medium`, `size_in`, `year`, `plate`), each with **Storefront access** turned on.
4. `API_VERSION` is pinned to `2026-10`. Shopify supports each version for about a year: bump it once a year.

## Head tags
`index.html`'s `<head>` has the favicon and touch icons, `<link rel="canonical">`, Open Graph and Twitter card tags (the page's own title and description; the share image is Snake in the Glass, `art/r4c5.png`, uncropped, so the Twitter card is `summary`), and `theme-color`, which `site.js` keeps in step with the sky (`--sky-top`) at each light setting.

**The domain.** The site's address, `https://connyre.studio`, is in the canonical link and in `og:url`, `og:image` and `twitter:image` in `index.html`, and in `robots.txt` and `sitemap.xml`. `tests/meta.spec.js` fails if any of them disagree. To change it everywhere at once:

    grep -rl 'https://connyre.studio' site | xargs sed -i 's#https://connyre.studio#https://NEW.DOMAIN#g'

## Image formats
Every piece of art is a PNG, and 44 of them also have a lossless WebP copy beside them (same name, `.webp`): the same pixels in about half the bytes. Static images in `index.html` are `<picture>` elements with the WebP as a `<source>` and the PNG as the fallback; `picture { display: contents }` keeps them laid out as plain images. Images made in script use `js/art.js`, which asks for the WebP and falls back to the PNG.

Some art is PNG only, with no WebP: `r1c3` and `r2c2`, which `cat.js` and `hares.js` read pixel by pixel, and `snake-only`, `snake-glass-over` and `grain`, which the snake's canvas draws. To add a WebP for a new PNG (never for those), use Pillow: `Image.open(p).save(p[:-4] + '.webp', 'WEBP', lossless=True, quality=100, method=6, exact=True)`.

Art below the first screen loads lazily (`loading="lazy"`, `decoding="async"`), and static images carry their `width` and `height`.

## Tests
`tests/` holds Playwright checks. It's never served and has its own `package.json`. To run them:

    cd tests
    npm install
    npx playwright test

- `visual.spec.js`: full-page screenshots at 1440×900, 1024×768 and 375×812, at High Noon and Cocktail hour, with reduced motion, against `__screenshots__/`. Those were taken before any launch work and are the record of the approved front end: **never update them**. A failure means a change altered what visitors see. The page runs on Playwright's paused clock and a seeded `Math.random`, because a few small idle twitches still run under reduced motion.
- `shop.spec.js`: the Shopify wiring against a mocked Storefront API (the real store is never contacted). It covers a catalogue matching today's data, one more sold work, a failed request, Buy now and a sold-out reply, a painting with no product, and a new piece.
- `images.spec.js`: the cat and the hares still cut out, WebP is used with a PNG fallback, and each `.webp` shows the same pixels as its PNG.
- `meta.spec.js`: the head tags, the icons, `theme-color`, and the one domain.
- `a11y.spec.js`: axe-core at both light settings, on desktop and phone, with the page, a work's panel and the wall tool open; and the heading outline. It allows one known issue, written up as a proposal: “Wake the room” is 4.23:1 on phones.
- `measure.js` (not a test): page weight and load time on a throttled connection. Serve the site, then run `node measure.js`.

## To do before launch
- Set up the Shopify store and fill in `js/shop.js` (see “Selling through Shopify”). Until then, “Buy now” opens a prefilled email.
- Set `SIGNUP_ENDPOINT` in `js/site.js`. Until it is set, the form opens a prefilled email instead.
- Supply real dimensions for any work that isn't a 6″ study: the `custom.size_in` metafield in Shopify, or `size` in `data.js` (the wall tool reads it).
- Confirm the domain (`https://connyre.studio`) and the host.
