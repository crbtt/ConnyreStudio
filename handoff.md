# Connyre Studio: handoff

_December 2026_

**Where things stand.** The website in `site/` is finished, and the artist approved how it looks. Behind it, the payment wiring is built and tested against a stand-in for Shopify: live Sold and Available tags, and “Buy now” going straight to Shopify’s checkout. Until a real Shopify store is connected, the site works exactly as it always has: “Buy now” opens a pre-filled email to howdy@connyre.studio.

What’s left is in two parts:

1. **For Connyre** (or whoever runs the Shopify account): set up the store, add the pieces, and make a few decisions.
2. **For Claude or a developer**: connect the store, put the site online, and the follow-ups that come after.

---

## Part 1: For Connyre

### A. Set up the Shopify store (once)

Do these in order. They’re all in Shopify’s admin (admin.shopify.com) or its phone app.

- [ ] **Open the store on the Basic plan.** It’s about $39 a month, or $29 a month billed yearly. The cheaper Starter plan is reported as closed to new stores, and may not include what the website needs. Before paying, check that the **Headless** sales channel is available on the plan.
- [ ] **Turn on Shopify Payments.** Turn on two-step sign-in for every account that can log in to the store.
- [ ] **Register for NC sales and use tax.** It’s free, from the NC Department of Revenue. Then turn on **Shopify Tax** so checkout adds the right tax.
- [ ] **Set up shipping profiles.** You need one for the 6″ studies and one for larger originals.
- [ ] **Write the store policies:** refund, shipping and privacy. Shopify’s checkout links to them.
- [ ] **Install the Headless sales channel** and create a storefront in it. Then send these two things to whoever finishes the website (see Part 2):
  - the store’s address, which ends in `.myshopify.com`
  - the **public** Storefront access token

  Only the *public* token is safe to share. Never send an Admin API token, a private token or a password.
- [ ] **Give that token only these permissions:**
  - read product listings
  - read collection listings
  - read and write checkouts

  It doesn’t need the inventory permission.
- [ ] **Create three collections.** Each one is a dropdown in “Shop the Gallery”, and the handles must be exactly these:
  - `original-paintings`
  - `30x30-studies`
  - `original-fiber-works`
- [ ] **Create four product metafields** under Settings → Custom data → Products. Turn on **Storefront access** for each one, or the website can’t read it.

  | Name | Namespace and key | Type |
  |---|---|---|
  | Medium | `custom.medium` | single-line text |
  | Size (in) | `custom.size_in` | number |
  | Year | `custom.year` | number (integer) |
  | Plate | `custom.plate` | single-line text |

- [ ] _Optional:_ brand the checkout page with the site’s colours and the Archivo font. That page belongs to Shopify, not the website.

### B. Add the pieces

The step-by-step guide is `docs/Adding-a-piece.md`. In short:

- [ ] **Add the 30 studies as products.** Give each one:
  - stock tracked at **1**
  - **“Continue selling when out of stock” off**, which stops a piece being sold twice
  - its collection (**30x30 Studies**)
  - the four details: medium, size, year, and plate (`r1c1` to `r6c5`)
  - a price
  - the **Headless** sales channel
- [ ] **Enter the 10 sold studies with stock 0.** They are plates 9, 10, 11, 15, 19, 20, 21, 24, 25 and 29.
- [ ] **Title unnamed studies “Plate” and their number** (e.g. “Plate 7”). The website shows them as untitled, with just the year, until you rename them.
- [ ] **Give real sizes for any work that isn’t a 6″ study.** The “Try it in your casita” tool hangs every piece at its true size.
- [ ] **Take screenshots of your own Shopify admin** for the spaces marked in `docs/Adding-a-piece.md`, if you want the guide illustrated.

Good to know:
- **Every study needs a product.** Once the store is connected, a study with no product in Shopify shows as **Sold** on the website.
- **New pieces** that aren’t one of the 30 studies: leave **Plate** empty. The website then shows the product’s own photo, so use a square, straight-on photo.

### C. Test it before launch

- [ ] Once the website is connected (Part 2), buy one piece using Shopify’s **test payments**.
- [ ] Reload the website in a new tab and check that piece now shows **Sold** and has no “Buy now”.
- [ ] Set its stock back to 1 and refund or cancel the test order.

### D. Decisions only you can make

- [ ] **The Good Company sign-up.** Pick a mailing-list service (Buttondown, Formspree, Mailchimp or similar) and send its sign-up address. Until then the form opens a pre-filled email, which is fine for launch.
- [ ] **The web address and host.** The site assumes **https://connyre.studio**. Confirm it, and say where the site should be hosted (or let the developer choose; see Part 2).
- [ ] **Prices on the website: shown or not?** Right now the website shows no prices, and Shopify’s checkout shows the price before anyone pays. Showing them would need a small design change for you to approve.
- [ ] **A cart: wanted or not?** Right now each “Buy now” is its own checkout for that one piece. A cart drawer would be new design for you to approve.
- [ ] **The proposals in Part 2, section E.** These are small visible changes for accessibility and buying. Nothing changes on the site unless you approve them.
- [ ] **Titles for untitled works**, whenever they’re ready. Change them in Shopify.

---

## Part 2: For Claude or a developer

`site/README.md` is the technical reference: how the Shopify wiring works, the fallback, the head tags, the image formats and the tests.

### A. Connect the store (once Connyre sends the details)

- [ ] **Fill in `js/shop.js`.** At the top of the file, set `STORE_DOMAIN` (the `….myshopify.com` address) and `PUBLIC_TOKEN` (the **public** Storefront token).
  - Never commit an Admin API token or a private token.
  - The public token is meant to be visible in the browser; that’s how Shopify designs it.
- [ ] **Turn on the preconnect.** In `index.html`’s `<head>`, uncomment the `preconnect` line and put the same domain in it.
- [ ] **Check the token permissions in the Headless channel.** The catalogue reads collections, so it needs “read collection listings” as well as product listings and checkouts. That came from Shopify’s community threads, not its official docs, so confirm the exact permission names on Shopify’s side.
- [ ] **Check `API_VERSION`** in `js/shop.js`. It’s pinned to `2026-10`, which was the latest stable version in December 2026. Confirm it against Shopify’s versioning page at the time.
- [ ] **Run the tests** from `tests/`:
  ```bash
  npm install
  npx playwright test
  ```
  All 38 must pass. **Never update the screenshots in `tests/__screenshots__/`**: they are the record of the approved design.
- [ ] **Check against the real store** that:
  - titles, Sold and Available tags, medium, size and year come through for the 30 studies
  - each metafield arrives; one that comes back empty usually means Storefront access is off
  - new pieces appear in their dropdown
- [ ] **Run the test purchase** with Connyre (Part 1, section C), and confirm the piece shows Sold after a reload.

### B. Put the site online

Not done yet; nothing is deployed.

- [ ] **Choose a static host.** The site is plain files with no build step: Netlify, Cloudflare Pages, GitHub Pages or similar all work.
- [ ] **Publish only the `site/` folder.** Never publish `tests/`, `docs/`, `design/` or the prompt files.
- [ ] **Point the domain at the host** and turn on HTTPS.
- [ ] **If the domain isn’t `connyre.studio`**, change it everywhere at once (the README has the command), then run the tests. `tests/meta.spec.js` fails if the address disagrees anywhere.
- [ ] **Set cache headers on the host:**
  - `art/`: long-lived (the art rarely changes)
  - `index.html`: short (so updates show up)
  - `.webp` files: served with the `image/webp` content type
- [ ] **Check the live site:**
  - in Safari on an iPhone and in Chrome on Android
  - a link shared to Messages or social media shows Snake in the Glass as its picture
  - the favicon shows in the browser tab

### C. Other wiring

- [ ] **Connect the sign-up form.** When Connyre picks a mailing-list service, set `SIGNUP_ENDPOINT` in `js/site.js`.
  - The form POSTs `{"email": ...}` as JSON. Some services expect form fields instead; adapt the `fetch` in `site.js` if so.
  - Check the success and error messages both appear.
- [ ] **Fill in sizes.** For works that aren’t 6″ studies, the size comes from the `custom.size_in` metafield. Without a store, it comes from `size` in `js/data.js`.

### D. Upkeep

- [ ] **Bump the API version every year.** Shopify supports each version for about a year, so `2026-10` needs replacing by about **October 2027**. Change `API_VERSION` in `js/shop.js`, then run the tests.
- [ ] **New art files need a WebP copy.** When a new PNG is added to `art/`, add its lossless WebP copy (the command is in `site/README.md`, “Image formats”).
  - **Never** do this for `r1c3`, `r2c2`, `snake-only`, `snake-glass-over` or `grain`. The cat, the hares and the snake read those files pixel by pixel.
- [ ] **Re-measure page weight** after big changes. Serve the site, then run:
  ```bash
  node tests/measure.js
  ```
  The figures from December 2026 are in the commit history.

### E. Proposals waiting for Connyre’s approval (not applied)

Each one changes what visitors see, so none can go in without her approval. Once approved, the screenshot baseline has to be re-taken on purpose, and that new baseline needs her sign-off too.

1. **Make the white text buttons easier to read.** On phones, “Wake the room” measures 4.23:1 contrast; the accessibility standard needs 4.5:1. “Wake the snake” and “Take the truck” look weak on the plaster at High Noon too.
   - **The edit:** in `css/site.css`, change `.btn-text`’s `text-shadow` to `0 1px 1px rgba(46,31,23,.95), 0 0 3px rgba(46,31,23,.85), 0 0 16px rgba(46,31,23,.5)`.
   - This passes the automated check. Once applied, remove its entry from `KNOWN` in `tests/a11y.spec.js`.
2. **Darken the wall-tool labels.** “57 in · eye level” and “1 ft” are small text at roughly 3.4:1 (an estimate).
   - **The edit:** in `.viz-eye span, .viz-ruler span`, change the colour to `#2E1F17`.
3. **Add an Inquire button to a work’s panel.** If the store is connected but Shopify can’t be reached, “Buy now” is hidden and a visitor has no way to ask about a piece. The email code for it already exists.
   - **The edit:** add `<a class="btn-white" id="panel-inquire" data-inquire>Inquire</a>` to `.panel-actions`, and set its `data-inquire` to the work’s id in `open()` in `site.js`.
4. **Say so when checkout fails.** If Shopify fails for a reason other than “sold out”, nothing visible happens and the button simply comes back.
   - **The edit:** add a status line under the panel buttons, styled like the sign-up message: “That didn’t go through. Try again, or write to howdy@connyre.studio.”
5. **A cart, or prices on the site:** only if Connyre wants them. Neither is needed for launch.

### F. Known limits

- **Each dropdown reads up to 100 products.** That’s plenty for now; past that, the query needs paging.
- **Sold status can lag by up to 5 minutes.** The catalogue is remembered for that long in each browser tab. A sold piece can’t be bought twice, though: Shopify refuses it at checkout, and the site then switches it to Sold.
- **No product means Sold.** Once the store is connected, a study without a product shows Sold with no “Buy now”. If the store is unreachable, “Buy now” is hidden everywhere: it never falls back to email once a store is configured.
- **WebP copies on transparent edges.** They are lossless. On the soft edges of the cut-outs and the wordmark, Chrome’s display can differ by up to 2/255 from the PNG, which isn’t visible. Every painting is identical.
- **`art/cut/snake-sprite.png` isn’t used by the site.** It’s kept because the old design draft `design/R5-AdobeCasita.dc.html` still points at it.
- **The tests cheat the clock.** They run the page on a frozen clock with fixed random numbers, because a few small movements still run even with reduced motion on. That’s how the screenshots come out the same every time; nothing in `site/` was changed for it.

### G. Git

- **All of this work is on the branch `claude/hopeful-gauss-vvamn9`**, pushed to GitHub. It hasn’t been merged into `main`, and no pull request has been opened.
- `ToDo.md` and `localtodo.md` are kept locally and are deliberately not tracked by git.
