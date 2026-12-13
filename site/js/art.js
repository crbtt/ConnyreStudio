/* Lossless WebP copies of the PNG art: pixel-identical, about half the bytes.
   In index.html, <picture> lets the browser choose. For images made in script,
   Art.set(img, 'art/x.png') asks for the .webp and falls back to the PNG if the
   browser can't show it.
   Some art is PNG only and has no .webp: the paintings cat.js and hares.js read
   pixels from (r1c3, r2c2), and what the snake's canvas draws (snake-only,
   snake-glass-over, grain), so each file is only ever fetched in one format. */

const Art = (() => {
  const PNG_ONLY = /(?:r1c3|r2c2|snake-only|snake-glass-over|grain)\.png$/;
  const url = src => /^art\/.+\.png$/.test(src) && !PNG_ONLY.test(src) ? src.replace(/\.png$/, '.webp') : src;
  // if the .webp can't be shown, use the PNG instead (once)
  // (an image that's reused, like the work panel's, keeps only its latest fallback)
  function fallback(img, src) {
    if (img._artBack) img.removeEventListener('error', img._artBack);
    img._artBack = null;
    if (url(src) === src) return img;
    const back = () => { img.removeEventListener('error', back); img._artBack = null; if (img.getAttribute('src') !== src) img.src = src; };
    img.addEventListener('error', back); img._artBack = back;
    return img;
  }
  function set(img, src) { fallback(img, src); img.src = url(src); return img; }
  return { url, set, fallback };
})();
