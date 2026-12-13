/* Shopify, read live from the Storefront API with plain fetch (no SDK, no build step).

   Shopify is the one place Connyre edits pieces. When the page opens, site.js asks
   for the catalogue once: the products in the three Shop the Gallery collections,
   with whether each can still be bought and its first variant. "Buy now" creates a
   one-line cart and sends the buyer to Shopify's own checkout page, so card details
   never touch this site.

   Until STORE_DOMAIN and PUBLIC_TOKEN are filled in, nothing here runs and the site
   uses data.js exactly as before (Buy now opens a prefilled email). If the request
   fails or takes longer than TIMEOUT_MS, the page stays as data.js drew it.

   PUBLIC_TOKEN is the Headless channel's *public* Storefront access token, which
   Shopify designs to be shipped to browsers. Never put an Admin API token or a
   private Storefront token here. The token needs only these unauthenticated scopes:
   read product listings, read collection listings, and the cart/checkout scopes
   (read and write checkouts). It doesn't need the inventory scope: "sold" comes from
   each product's availableForSale. */

const Shop = (() => {
  // OWNER INPUT: the store's myshopify.com domain, e.g. 'connyre-studio.myshopify.com'.
  const STORE_DOMAIN = '';
  // Shopify supports each API version for about a year: bump this once a year
  // (check https://shopify.dev/docs/api/usage/versioning). Pinned December 2026.
  const API_VERSION = '2026-10';
  // OWNER INPUT: the Headless channel's public Storefront access token.
  const PUBLIC_TOKEN = '';

  // One collection per Shop the Gallery dropdown (keys match data-series in index.html).
  const COLLECTIONS = { paintings: 'original-paintings', studies: '30x30-studies', fiber: 'original-fiber-works' };
  const TIMEOUT_MS = 4000;
  const CACHE_MS = 5 * 60 * 1000;
  const configured = !!(STORE_DOMAIN && PUBLIC_TOKEN);
  const ENDPOINT = `https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`;
  const CACHE_KEY = `connyre-shop:${STORE_DOMAIN}:${API_VERSION}`;

  async function gql(query, variables, timeout) {
    const ctl = new AbortController(), timer = timeout ? setTimeout(() => ctl.abort(), timeout) : 0;
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Shopify-Storefront-Access-Token': PUBLIC_TOKEN },
        body: JSON.stringify({ query, variables }),
        signal: ctl.signal,
      });
      if (!r.ok) throw new Error(`Storefront API ${r.status}`);
      const j = await r.json();
      if (j.errors && j.errors.length) throw new Error(`Storefront API: ${j.errors.map(e => e.message).join('; ')}`);
      return j.data;
    } finally { clearTimeout(timer); }
  }

  // One request for all three dropdowns. Metafields need "Storefront access" turned on
  // in their definitions, or they come back null.
  const PRODUCT = `
    fragment Piece on Product {
      handle title availableForSale
      medium: metafield(namespace: "custom", key: "medium") { value }
      size: metafield(namespace: "custom", key: "size_in") { value }
      year: metafield(namespace: "custom", key: "year") { value }
      plate: metafield(namespace: "custom", key: "plate") { value }
      featuredImage { url(transform: { maxWidth: 1104, maxHeight: 1104 }) altText }
      variants(first: 1) { nodes { id availableForSale } }
    }`;
  const CATALOGUE = `query Catalogue {
    ${Object.entries(COLLECTIONS).map(([k, h]) => `${k}: collection(handle: "${h}") { products(first: 100) { nodes { ...Piece } } }`).join('\n    ')}
  }${PRODUCT}`;

  const num = m => { const v = m && parseFloat(m.value); return Number.isFinite(v) ? v : null; };
  const text = m => (m && typeof m.value === 'string' && m.value.trim()) || null;

  // Shopify's shape -> a flat list the data.js side understands. A product in more than
  // one of the three collections sits in the first of them.
  function normalise(data) {
    const seen = new Set(), out = [];
    for (const series of Object.keys(COLLECTIONS)) {
      const c = data && data[series];
      for (const p of (c && c.products && c.products.nodes) || []) {
        if (!p || seen.has(p.handle)) continue;
        seen.add(p.handle);
        const v = p.variants && p.variants.nodes && p.variants.nodes[0];
        out.push({
          series, handle: p.handle, title: p.title || '',
          available: !!(p.availableForSale && v && v.availableForSale),
          variant: (v && v.id) || null,
          medium: text(p.medium), size: num(p.size), year: num(p.year), plate: text(p.plate),
          image: p.featuredImage ? { url: p.featuredImage.url, alt: p.featuredImage.altText || '' } : null,
        });
      }
    }
    return out;
  }

  function cached() {
    try {
      const c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
      if (c && Date.now() - c.t < CACHE_MS && Array.isArray(c.products)) return c.products;
    } catch {}
    return null;
  }
  function forget() { try { sessionStorage.removeItem(CACHE_KEY); } catch {} }

  // Resolves to the product list, or null if there's no store or it couldn't be reached.
  let loading = null;
  function load() {
    if (!configured) return Promise.resolve(null);
    return loading || (loading = (async () => {
      const hit = cached(); if (hit) return hit;
      try {
        const products = normalise(await gql(CATALOGUE, {}, TIMEOUT_MS));
        try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), products })); } catch {}
        return products;
      } catch (e) { console.warn('Shop: catalogue unavailable, showing the built-in list.', e.message); return null; }
    })());
  }

  const CART = `mutation BuyNow($id: ID!) {
    cartCreate(input: { lines: [{ merchandiseId: $id, quantity: 1 }] }) {
      cart { checkoutUrl totalQuantity }
      userErrors { code message }
      warnings { code message }
    }
  }`;
  const GONE = /OUT_OF_STOCK|NOT_ENOUGH_STOCK|NOT_AVAILABLE|INVALID_MERCHANDISE|MERCHANDISE_NOT_FOUND/;
  const GONE_TEXT = /no longer available|not available|sold out|out of stock/i;

  // Starts checkout for one piece. Resolves to { url } to send the buyer to,
  // { soldOut: true } if someone bought it first, or { error } otherwise.
  async function checkout(variantId) {
    if (!configured || !variantId) return { error: 'not configured' };
    try {
      const { cartCreate: r } = await gql(CART, { id: variantId }, 15000);
      const notes = [...(r.userErrors || []), ...(r.warnings || [])];
      const gone = notes.some(n => GONE.test(n.code || '') || GONE_TEXT.test(n.message || ''));
      if (gone || (r.cart && r.cart.totalQuantity === 0)) { forget(); return { soldOut: true }; }
      if ((r.userErrors || []).length || !r.cart) return { error: r.userErrors.map(e => e.code || e.message).join('; ') || 'no cart' };
      const url = new URL(r.cart.checkoutUrl);
      if (url.protocol !== 'https:') return { error: 'unexpected checkout URL' };
      return { url: url.href };
    } catch (e) { return { error: e.message }; }
  }

  return { configured, load, checkout, forget, COLLECTIONS };
})();
