/* The 30 works. Plate number = (row − 1) × 5 + column of the original sheet.
   Only titles the artist has supplied are used; elsewhere the rest read “Plate NN”,
   and in the Shop the Gallery captions they show TITLE_PLACEHOLDER.

   This file is the built-in list the page draws first. Once a Shopify store is set up
   in js/shop.js, applyLive() below lays the live catalogue over it: titles, Sold or
   Available, medium, size, year, and any new pieces. TITLES, SOLD and BUY stay as the
   fallback for when there's no store or it can't be reached. */

// Shown in gallery captions until Connyre sends the real titles. Left empty so untitled
// cards show just the year; set it to 'Title' to show a placeholder instead.
const TITLE_PLACEHOLDER = '';
// Sold plates (by plate number, w.n). Everything else is available.
const SOLD = [9, 10, 11, 15, 19, 20, 21, 24, 25, 29];

const TITLES = {
  r4c5: 'Snake in the Glass',
  r5c1: 'Fortune Favors the Well-Dressed',
  r3c2: 'Wanted for Stealing Hearts and Occasionally Livestock',
  r6c4: 'Count Stitches Twice & Blessings Thrice',
  r5c2: 'Woman’s Two Best Friends',
  r3c4: 'Dress for the Party You Want',
  r2c4: 'Not All Who Wander Have a Driver’s License',
  r6c5: 'Don’t Tell Mom We Took Her Truck',
};
// The three Shop the Gallery dropdowns. A work's series sets its eyebrow in the
// work panel and, where known, its medium and size (inches, square).
const SERIES = {
  paintings: { name: 'Original Paintings' },
  studies: { name: '30x30 Studies', medium: 'Acrylic on canvas', size: 6 },
  fiber: { name: 'Original Fiber Works' },
};
const WORKS = [];
for (let r = 1; r <= 6; r++) for (let c = 1; c <= 5; c++) {
  const id = `r${r}c${c}`, n = (r - 1) * 5 + c;
  WORKS.push({
    id, n, no: String(n).padStart(2, '0'), title: TITLES[id] || `Plate ${n}`, titled: !!TITLES[id],
    caption: TITLES[id] || TITLE_PLACEHOLDER, year: 2026, sold: SOLD.includes(n),
    series: 'studies', // which Shop the Gallery dropdown: 'paintings', 'studies' or 'fiber'
    medium: SERIES.studies.medium, size: SERIES.studies.size,
    src: `art/${id}.png`, plate: id, // ties the work to its local painting file (Shopify's custom.plate)
  });
}
const WORK = Object.fromEntries(WORKS.map(w => [w.id, w]));
const BUY = w => `mailto:howdy@connyre.studio?subject=${encodeURIComponent(`Buy: No. ${w.no}, ${w.title}`)}&body=${encodeURIComponent(`Hi Connyre,\n\nI’d like to buy No. ${w.no}, ${w.title}.\n\n`)}`;
const INQUIRE = w => `mailto:howdy@connyre.studio?subject=${encodeURIComponent(`Inquiry: No. ${w.no}, ${w.title}`)}&body=${encodeURIComponent(`Hi Connyre,\n\nI’d love to hear more about No. ${w.no}, ${w.title}.\n\n`)}`;

// Text from Shopify goes into the page escaped.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// A Shopify title that only says "Plate 7" or "Untitled…" leaves the work untitled,
// shown as the build shows untitled works today.
const UNTITLED = /^\s*(plate\s*\d*|untitled\b.*)?\s*$/i;

/* Lays the live Shopify catalogue (from Shop.load()) over WORKS.
   - A product whose custom.plate names a painting here (e.g. r3c2) updates that work.
   - A painting with no product isn't for sale: it shows Sold, with no Buy now.
   - A product with no plate is a new piece, added to its dropdown with Shopify's image.
   Once this runs, the hand-kept SOLD list no longer applies. */
function applyLive(products) {
  const byPlate = new Map();
  for (const p of products) if (p.plate && WORK[p.plate.toLowerCase()] && !byPlate.has(p.plate.toLowerCase())) byPlate.set(p.plate.toLowerCase(), p);
  const fill = (w, p) => {
    const named = !UNTITLED.test(p.title);
    if (named) Object.assign(w, { title: p.title, titled: true, caption: p.title });
    w.series = p.series;
    w.sold = !(p.available && p.variant);
    w.variant = w.sold ? null : p.variant;
    if (p.medium) w.medium = p.medium;
    if (p.size) w.size = p.size;
    if (p.year) w.year = p.year;
    return named;
  };
  for (const w of WORKS) {
    if (!w.plate) continue;
    const p = byPlate.get(w.plate);
    if (p) fill(w, p);
    else Object.assign(w, { sold: true, variant: null });
  }
  for (const p of products) {
    if (p.plate && byPlate.get(p.plate.toLowerCase()) === p) continue;
    if (!p.image) continue; // nothing to show it with
    const id = `shop-${p.handle}`;
    let w = WORK[id];
    if (!w) {
      const series = SERIES[p.series] || {};
      w = { id, n: null, no: p.handle, title: p.title, titled: true, caption: p.title, year: '', series: p.series,
            medium: series.medium, size: series.size, src: p.image.url, alt: p.image.alt, plate: null };
      WORKS.push(w); WORK[id] = w;
    }
    if (!fill(w, p)) Object.assign(w, { title: 'Untitled', titled: false, caption: TITLE_PLACEHOLDER });
  }
}
