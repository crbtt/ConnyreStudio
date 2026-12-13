# Adding a piece

Everything about a piece for sale lives in Shopify: its title, price, stock, details and whether it's sold. The website reads Shopify each time someone opens it, so a change shows up there within about five minutes (as soon as a visitor reloads in a new tab). You never need to touch the website's files.

You can do all of this in the Shopify app on your phone or at admin.shopify.com.

---

## 1. Add the product

**Products → Add product.**

- **Title**: the piece's name. For a study that isn't named yet, type `Plate` and its number (for example `Plate 7`). The website shows unnamed studies with just the year, as it does now. Rename it whenever you like.
- **Media**: add a photo. A study that's already on the website uses its own painting file, so its photo is only for Shopify's checkout. A new piece shows this photo on the website, so use a square, straight-on photo.
- **Price**: the price the buyer pays. The website doesn't show prices; Shopify's checkout shows the price before anyone pays.

> _[Screenshot: the Add product page, with Title, Media and Price filled in]_

## 2. Set stock to 1

Under **Inventory**:

- **Track quantity**: on.
- **Quantity**: `1`.
- **Continue selling when out of stock**: **off**. This is what stops a one-of-a-kind piece being sold twice.

> _[Screenshot: the Inventory section, with quantity 1 and "Continue selling" off]_

## 3. Fill in the four details

Scroll to **Metafields** at the bottom of the product.

| Field | What to put | Example |
|---|---|---|
| **Medium** | what it's made of | `Acrylic on canvas` |
| **Size (in)** | the width in inches; pieces are shown square | `6` |
| **Year** | the year it was made | `2026` |
| **Plate** | only for the 30 studies already on the website: which painting file it is. Leave it empty for a new piece. | `r3c2` |

The plate codes are the row and column of the original sheet of 30 studies: `r1c1` is the first study, `r1c5` the fifth, `r2c1` the sixth, and so on to `r6c5`. The website's long room, the cat, the hares and the nichos keep using their own painting files through this code.

> _[Screenshot: the Metafields section with all four filled in]_

## 4. Pick its dropdown

Under **Product organization → Collections**, choose one:

- **Original Paintings**
- **30x30 Studies**
- **Original Fiber Works**

That's the dropdown it appears in under "Shop the Gallery". A dropdown with nothing in it says "Coming soon".

Then check **Sales channels** includes **Headless**, and click **Save**. The piece shows on the website with an "Available" tag and a "Buy now" button.

> _[Screenshot: Collections and Sales channels on the product page]_

## 5. When it sells, or to take it down

- **When it sells**, there's nothing to do. Shopify sets the stock to 0, and the website shows the red "Sold" tag and hides "Buy now".
- **To mark it sold yourself** (sold in person, or at a show): set **Quantity** to `0`.
- **To hide a new piece**: set the product's **Status** to **Draft**, or take it off the **Headless** channel. It disappears from the website.
- **A study that's already on the website** stays on the walls even when hidden in Shopify. It shows as "Sold", with no "Buy now".

> _[Screenshot: a product with quantity 0]_

## If something looks wrong

- **The piece doesn't show up**: check it's in one of the three collections, is **Active**, and is on the **Headless** channel. Then reload the website in a new tab.
- **The details don't show**: each metafield definition (**Settings → Custom data → Products**) needs **Storefront access** turned on.
- **It still says Available after selling**: the website remembers Shopify's answer for five minutes. Open it in a new tab.
