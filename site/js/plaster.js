/* Procedural adobe surfaces.
   Everything here is generated in the browser: lit mud plaster (SVG turbulence
   + diffuse lighting, baked to a canvas tile), straw flecks, pebbles, wood grain
   for vigas, and saltillo floor tiles. Tiles are cached per light/hour. */

const Plaster = (() => {
  const cache = new Map();

  // Seeded RNG so the house looks the same on every visit.
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function svgToCanvas(svg, w, h) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c);
      };
      img.onerror = reject;
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  /* Lit plaster. light: {az, el} in degrees (feDistantLight convention:
     az 270 = from the top, 0 = from the right). */
  function plasterSVG({ size, base, light, seed, relief = 3.2, coarse = 0.011, fine = 0.11, mottle = 0.18 }) {
    const flat = Math.sin(light.el * Math.PI / 180);
    const slope = (0.5 / flat).toFixed(3);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
<filter id="p" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="${coarse}" numOctaves="5" seed="${seed}" stitchTiles="stitch" result="n1"/>
  <feTurbulence type="fractalNoise" baseFrequency="${fine}" numOctaves="3" seed="${seed + 7}" stitchTiles="stitch" result="n2"/>
  <feTurbulence type="turbulence" baseFrequency="0.035 0.05" numOctaves="2" seed="${seed + 3}" stitchTiles="stitch" result="n3"/>
  <feComposite in="n1" in2="n2" operator="arithmetic" k2="0.72" k3="0.28" result="h0"/>
  <feComposite in="h0" in2="n3" operator="arithmetic" k2="0.88" k3="0.12" result="h1"/>
  <feColorMatrix in="h1" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 0 0 -0.15" result="height"/>
  <feDiffuseLighting in="height" surfaceScale="${relief}" diffuseConstant="1" lighting-color="#fff" result="lit">
    <feDistantLight azimuth="${light.az}" elevation="${light.el}"/>
  </feDiffuseLighting>
  <feComponentTransfer in="lit" result="litN">
    <feFuncR type="linear" slope="${slope}"/><feFuncG type="linear" slope="${slope}"/><feFuncB type="linear" slope="${slope}"/>
  </feComponentTransfer>
  <feTurbulence type="fractalNoise" baseFrequency="0.0035" numOctaves="3" seed="${seed + 11}" stitchTiles="stitch" result="m"/>
  <feColorMatrix in="m" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 ${mottle * 4} ${-mottle * 1.6}" result="mottleA"/>
  <feColorMatrix in="m" type="matrix" values="1.1 0 0 0 -.05  1 0 0 0 -.08  .8 0 0 0 -.06  0 0 0 0 1" result="mottleC"/>
  <feFlood flood-color="${base}" result="base"/>
  <feBlend in="mottleC" in2="base" mode="soft-light" result="tinted"/>
  <feBlend in="litN" in2="tinted" mode="overlay" result="out"/>
</filter>
<rect width="100%" height="100%" filter="url(#p)"/>
</svg>`;
  }

  function dressPlaster(ctx, size, seed, { straw = 900, pebbles = 260, light, strawColor = 'rgba(226,190,120,' } = {}) {
    const r = rng(seed);
    const lx = Math.cos(light.az * Math.PI / 180), ly = Math.sin(light.az * Math.PI / 180);
    // straw: short fibers pressed into the mud
    for (let i = 0; i < straw; i++) {
      const x = r() * size, y = r() * size, a = r() * Math.PI, l = 3 + r() * 11;
      ctx.strokeStyle = strawColor + (0.08 + r() * 0.22) + ')';
      ctx.lineWidth = 0.6 + r() * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * l * .5 + (r() - .5) * 2, y + Math.sin(a) * l * .5 + (r() - .5) * 2, x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
      // tiny shadow on the side away from the light
      ctx.strokeStyle = 'rgba(60,30,12,' + (0.06 + r() * 0.08) + ')';
      ctx.beginPath();
      ctx.moveTo(x - lx, y - ly);
      ctx.lineTo(x + Math.cos(a) * l - lx, y + Math.sin(a) * l - ly);
      ctx.stroke();
    }
    // pebbles & sand grains with a lit side and a shadow side
    for (let i = 0; i < pebbles; i++) {
      const x = r() * size, y = r() * size, rad = 0.6 + Math.pow(r(), 3) * 3.2;
      ctx.fillStyle = 'rgba(40,20,8,.28)';
      ctx.beginPath(); ctx.arc(x - lx * rad * .7, y - ly * rad * .7, rad, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(${200 + r() * 40 | 0},${160 + r() * 40 | 0},${120 + r() * 40 | 0},.55)`;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,215,.35)';
      ctx.beginPath(); ctx.arc(x + lx * rad * .35, y + ly * rad * .35, rad * .45, 0, 7); ctx.fill();
    }
  }

  async function tile(key, opts) {
    if (cache.has(key)) return cache.get(key);
    const p = (async () => {
      const size = opts.size || 900;
      const c = await svgToCanvas(plasterSVG({ ...opts, size }), size, size);
      dressPlaster(c.getContext('2d'), size, opts.seed + 101, opts);
      return c.toDataURL('image/jpeg', 0.86);
    })();
    cache.set(key, p);
    return p;
  }

  /* Wood: end-grain viga cap and the side of a log, as small canvases. */
  function vigaEnd(px = 160, seed = 1, tone = [168, 119, 76]) {
    const c = document.createElement('canvas'); c.width = c.height = px;
    const g = c.getContext('2d'), r = rng(seed), cx = px / 2 + (r() - .5) * 6, cy = px / 2 + (r() - .5) * 6;
    g.fillStyle = `rgb(${tone})`; g.beginPath(); g.arc(px / 2, px / 2, px / 2, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(px / 2, px / 2, px / 2 - 1, 0, 7); g.clip();
    // growth rings, slightly eccentric and wobbly
    for (let k = px * .5; k > 2; k -= 2.2 + r() * 2.8) {
      g.strokeStyle = `rgba(${70 + r() * 30 | 0},${40 + r() * 20 | 0},${18},${.18 + r() * .25})`;
      g.lineWidth = .7 + r() * 1.3;
      g.beginPath();
      for (let a = 0; a <= 6.3; a += .12) {
        const w = k + Math.sin(a * 3 + k) * .9 + (r() - .5) * .6;
        const x = cx + Math.cos(a) * w, y = cy + Math.sin(a) * w;
        a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.closePath(); g.stroke();
    }
    // radial checks (drying cracks)
    for (let i = 0; i < 3 + r() * 3; i++) {
      const a = r() * 6.28, l = px * (.18 + r() * .3);
      g.strokeStyle = 'rgba(35,18,8,.75)'; g.lineWidth = 1 + r() * 1.6;
      g.beginPath(); g.moveTo(cx + Math.cos(a) * px * .48, cy + Math.sin(a) * px * .48);
      g.lineTo(cx + Math.cos(a + (r() - .5) * .1) * (px * .48 - l), cy + Math.sin(a) * (px * .48 - l)); g.stroke();
    }
    // weathering: grey sun-bleach toward the top
    const wg = g.createLinearGradient(0, 0, 0, px);
    wg.addColorStop(0, 'rgba(210,200,185,.35)'); wg.addColorStop(.55, 'rgba(210,200,185,0)'); wg.addColorStop(1, 'rgba(40,20,10,.35)');
    g.fillStyle = wg; g.fillRect(0, 0, px, px);
    g.restore();
    // bark ring
    g.strokeStyle = 'rgba(60,34,16,.9)'; g.lineWidth = px * .045;
    g.beginPath(); g.arc(px / 2, px / 2, px / 2 - px * .03, 0, 7); g.stroke();
    return c.toDataURL();
  }

  function woodGrain(w = 600, h = 80, seed = 3, tone = [150, 104, 64]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = rng(seed);
    g.fillStyle = `rgb(${tone})`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const y0 = r() * h, amp = 1 + r() * 3, f = .004 + r() * .01, ph = r() * 6;
      g.strokeStyle = `rgba(${50 + r() * 40 | 0},${28 + r() * 20 | 0},12,${.08 + r() * .22})`;
      g.lineWidth = .5 + r() * 1.5;
      g.beginPath();
      for (let x = 0; x <= w; x += 6) { const y = y0 + Math.sin(x * f + ph) * amp; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    // checks along the log
    for (let i = 0; i < 6; i++) {
      const x = r() * w, y = h * (.3 + r() * .4), l = 40 + r() * 140;
      g.strokeStyle = 'rgba(30,15,6,.6)'; g.lineWidth = 1 + r();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + (r() - .5) * 4); g.stroke();
    }
    return c.toDataURL('image/jpeg', .85);
  }

  /* Saltillo: hand-made terracotta tiles, each a little different, waxed. */
  function saltillo(w = 960, h = 480, seed = 9) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), r = rng(seed), T = 120, gr = 7;
    g.fillStyle = '#C9B79C'; g.fillRect(0, 0, w, h); // grout
    for (let y = 0; y < h; y += T) for (let x = 0; x < w; x += T) {
      const hue = [178 + r() * 30, 82 + r() * 26, 50 + r() * 18].map(v => v | 0);
      const x0 = x + gr / 2 + (r() - .5) * 2, y0 = y + gr / 2 + (r() - .5) * 2, s = T - gr;
      g.fillStyle = `rgb(${hue})`;
      g.beginPath(); g.roundRect(x0, y0, s + (r() - .5) * 3, s + (r() - .5) * 3, 6 + r() * 6); g.fill();
      // firing marks and dark flashing
      for (let k = 0; k < 6; k++) {
        const rg = g.createRadialGradient(x0 + r() * s, y0 + r() * s, 0, x0 + r() * s, y0 + r() * s, 20 + r() * 50);
        rg.addColorStop(0, `rgba(${r() < .5 ? '90,40,20' : '230,150,100'},${.12 + r() * .18})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(x0, y0, s, s);
      }
      // the occasional paw print — saltillo tiles dry outdoors
      if (r() < .06) {
        const px = x0 + 30 + r() * 50, py = y0 + 30 + r() * 50;
        g.fillStyle = 'rgba(80,32,14,.28)';
        g.beginPath(); g.ellipse(px, py, 7, 6, 0, 0, 7); g.fill();
        [[-8, -9], [-2, -12], [5, -11], [10, -6]].forEach(([dx, dy]) => { g.beginPath(); g.arc(px + dx, py + dy, 2.6, 0, 7); g.fill(); });
      }
      // wax sheen
      const sh = g.createLinearGradient(x0, y0, x0 + s, y0 + s);
      sh.addColorStop(0, 'rgba(255,230,200,.16)'); sh.addColorStop(.5, 'rgba(255,230,200,0)');
      g.fillStyle = sh; g.fillRect(x0, y0, s, s);
    }
    return c.toDataURL('image/jpeg', .85);
  }

  return { tile, vigaEnd, woodGrain, saltillo, rng };
})();
