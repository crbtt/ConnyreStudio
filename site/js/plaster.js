/* Procedural adobe surfaces.
   Everything here is generated in the browser: lit mud plaster (SVG turbulence
   + diffuse lighting, baked to a canvas tile), straw flecks, pebbles, exposed
   adobe brick, viga ends, log and board grain, latillas, and saltillo floor
   tiles. Tiles are cached per light/hour. */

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

  /* ---------- per-pixel relief ----------
     The brick, wood and latillas below are painted pixel by pixel: a height
     map (how far each point stands out) and an albedo map (its colour), then
     lit with a directional light and short cast shadows. No outlines anywhere:
     every edge you see is light and shadow, which is what keeps it from
     reading as a drawing. */
  const RAD = Math.PI / 180;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const hash2 = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  // Value noise. px/py make it repeat every px/py lattice cells, for seamless tiles.
  function noise(seed) {
    const r = rng(seed), P = new Uint8Array(256), V = new Float32Array(256);
    for (let i = 0; i < 256; i++) { P[i] = i; V[i] = r(); }
    for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0, t = P[i]; P[i] = P[j]; P[j] = t; }
    const at = (x, y) => V[P[(P[x & 255] + y) & 255]];
    function n(x, y, px = 4096, py = 4096) {
      const xi = Math.floor(x), yi = Math.floor(y);
      let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const x0 = ((xi % px) + px) % px, y0 = ((yi % py) + py) % py, x1 = (x0 + 1) % px, y1 = (y0 + 1) % py;
      const a = at(x0, y0), b = at(x1, y0), c = at(x0, y1), d = at(x1, y1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y, oct = 4, px = 4096, py = 4096) {
      let s = 0, amp = .5, norm = 0;
      for (let o = 0; o < oct; o++) { s += amp * n(x, y, px, py); norm += amp; x *= 2; y *= 2; px *= 2; py *= 2; amp *= .5; }
      return s / norm;
    }
    return { n, fbm };
  }

  // Light a height map H (in pixels) over albedo A (rgb 0–255). az/el as in plasterSVG.
  function shade(w, h, H, A, { az, el, ambient = .34, shadow = 0, tile = false, alpha = null, gain = 1 }) {
    const lx = Math.cos(az * RAD) * Math.cos(el * RAD), ly = Math.sin(az * RAD) * Math.cos(el * RAD), lz = Math.sin(el * RAD);
    const ll = Math.hypot(lx, ly) || 1, sx = lx / ll, sy = ly / ll, rise = lz / ll;
    const at = tile ? (x, y) => H[((y % h) + h) % h * w + ((x % w) + w) % w]
                    : (x, y) => H[(y < 0 ? 0 : y >= h ? h - 1 : y) * w + (x < 0 ? 0 : x >= w ? w - 1 : x)];
    const img = new ImageData(w, h), o = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (alpha && !alpha[i]) continue;
      const dx = (at(x + 1, y) - at(x - 1, y)) * .5, dy = (at(x, y + 1) - at(x, y - 1)) * .5;
      let lam = Math.max(0, (-dx * lx - dy * ly + lz) / Math.sqrt(dx * dx + dy * dy + 1)) / lz;
      if (shadow) {
        const h0 = H[i];
        for (let t = 1; t <= shadow; t++) {
          const over = at(Math.round(x + sx * t), Math.round(y + sy * t)) - (h0 + t * rise);
          if (over > 0) lam *= 1 - clamp(over * .7);
        }
      }
      const s = (ambient + (1 - ambient) * Math.min(lam, 1.6)) * gain;
      o[i * 4] = A[i * 3] * s; o[i * 4 + 1] = A[i * 3 + 1] * s; o[i * 4 + 2] = A[i * 3 + 2] * s;
      o[i * 4 + 3] = alpha ? alpha[i] * 255 : 255;
    }
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').putImageData(img, 0, 0);
    return c;
  }

  /* Exposed adobe: sun-dried mud bricks (about 14 × 4 in on the face) laid in
     thick mud mortar, edges worn round by weather, straw and grit showing.
     A seamless tile, lit for the hour. tint matches the plaster's colour shift. */
  const brickCache = new Map();
  function adobeBricks({ light, tint = [1, 1, 1], seed = 21, S = 2 }) {
    const key = [light.az, light.el, tint.join(), seed, S].join('|');
    if (brickCache.has(key)) return brickCache.get(key);
    const BW = 38, BH = 11, JX = 5, JY = 4, CW = BW + JX, CH = BH + JY, cols = 12, rows = 16;
    const w = cols * CW * S, h = rows * CH * S, TW = cols * CW;
    const N = noise(seed), r = rng(seed + 5);
    const bricks = [];
    for (let k = 0; k < rows * cols; k++) {
      const pick = r(), base = pick < .16 ? [184, 136, 92] : pick < .34 ? [140, 94, 62] : [164, 112, 74], v = .9 + r() * .18;
      bricks.push({
        x0: JX / 2 + (r() - .5) * 2.2, x1: CW - JX / 2 + (r() - .5) * 2.2,
        y0: JY / 2 + (r() - .5) * 1.6, y1: CH - JY / 2 + (r() - .5) * 1.6,
        rc: 1.5 + r() * 2.5, er: .4 + r() * 1.5, top: 2.4 + r() * 1.1, tilt: (r() - .5) * .8,
        col: base.map(c => c * v),
        chip: r() < .3 ? { x: r() < .5, y: r() < .5, s: 3 + r() * 6 } : null,
      });
    }
    const H = new Float32Array(w * h), A = new Float32Array(w * h * 3), mortar = [176, 134, 98];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = x / S, Y = y / S, row = Math.floor(Y / CH), yy = Y - row * CH;
      let xs = X - (row % 2) * CW / 2; if (xs < 0) xs += TW;
      const col = Math.floor(xs / CW) % cols, xx = xs - Math.floor(xs / CW) * CW, B = bricks[row * cols + col];
      const u = x / w, v = y / h;
      const nE = N.fbm(u * 64, v * 30, 3, 64, 30), nM = N.fbm(u * 12, v * 6, 4, 12, 6), nF = N.n(u * 320, v * 150, 320, 150);
      const ex = Math.min(xx - B.x0, B.x1 - xx), ey = Math.min(yy - B.y0, B.y1 - yy);
      let d = ex < B.rc && ey < B.rc ? B.rc - Math.hypot(B.rc - ex, B.rc - ey) : Math.min(ex, ey);
      let e = B.er * (.25 + 1.6 * nE);
      if (B.chip) e += Math.max(0, B.chip.s - Math.hypot(xx - (B.chip.x ? B.x1 : B.x0), yy - (B.chip.y ? B.y1 : B.y0))) * .9;
      const k = smooth(-.4, 2.4, d - e);
      const face = B.top + B.tilt * ((xx - B.x0) / BW - .5) + (nM - .5) * 1.3 + (nF - .5) * .4;
      const mort = .5 + (nE - .5) * .9 + (nF - .5) * .6;
      H[x + y * w] = (mort + (face - mort) * k) * S;
      const m = (.84 + .3 * nM) * (.92 + .16 * nF), ao = .74 + .26 * k, i3 = (x + y * w) * 3;
      for (let c = 0; c < 3; c++) A[i3 + c] = mix(mortar[c] * (.9 + .2 * nF), B.col[c] * m, k) * ao * tint[c];
    }
    const wrapI = (x, y) => (((y | 0) % h) + h) % h * w + (((x | 0) % w) + w) % w;
    // straw: golden fibres pressed in, and grooves where old straw has rotted out
    const straw = [196, 158, 100].map((c, i) => c * tint[i]);
    for (let s = 0; s < 650 * S; s++) {
      const x = r() * w, y = r() * h, a = r() * Math.PI, len = (2 + r() * 6) * S, groove = r() < .5, al = .15 + r() * .3;
      for (let t = 0; t < len; t += .6) {
        const i = wrapI(x + Math.cos(a) * t, y + Math.sin(a) * t);
        if (groove) { H[i] -= .2 * S; A[i * 3] *= .93; A[i * 3 + 1] *= .93; A[i * 3 + 2] *= .93; }
        else { H[i] += .12 * S; for (let c = 0; c < 3; c++) A[i * 3 + c] = mix(A[i * 3 + c], straw[c], al); }
      }
    }
    // pits and pebbles
    for (let p = 0; p < 1100; p++) {
      const x0 = r() * w, y0 = r() * h, rad = (.5 + Math.pow(r(), 2) * 1.8) * S, dep = (r() < .7 ? -1 : .6) * (.4 + r() * .7) * S;
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        const q = 1 - (x * x + y * y) / (rad * rad); if (q > 0) H[wrapI(x0 + x, y0 + y)] += dep * q;
      }
    }
    const url = shade(w, h, H, A, { az: light.az, el: light.el, ambient: .42, shadow: 7 * S, tile: true, gain: 1.12 }).toDataURL('image/jpeg', .88);
    const out = { url, w: w / S, h: h / S };
    brickCache.set(key, out);
    return out;
  }

  /* Viga end: the sawn end of a weathered ponderosa log, seen head on.
     Growth rings that widen toward the pith, end grain greyed by sun, one deep
     drying check and a few smaller ones, sometimes a scrap of bark at the rim. */
  function vigaEnd(px = 160, seed = 1, tone = [168, 119, 76], light = { az: 255, el: 42 }) {
    const N = noise(seed), r = rng(seed), R = px / 2 - .5, c = px / 2;
    const pcx = c + (r() - .5) * R * .32, pcy = c + (r() - .5) * R * .32;
    const rings = 20 + r() * 18, grey = [124, 114, 102], wx = .4 + r() * .3;
    const checks = [{ a: r() * 6.283, w: px * (.035 + r() * .03), reach: .6 + r() * .3 }];
    for (let k = 0, n = 2 + (r() * 3 | 0); k < n; k++) checks.push({ a: r() * 6.283, w: px * (.01 + r() * .015), reach: .15 + r() * .35 });
    const bark = r() < .6 ? { a: r() * 6.283, span: .6 + r() * 2.4, bw: px * (.025 + r() * .03) } : null;
    const H = new Float32Array(px * px), A = new Float32Array(px * px * 3), M = new Float32Array(px * px);
    const wrapA = a => a > Math.PI ? a - 6.2832 : a < -Math.PI ? a + 6.2832 : a;
    for (let y = 0; y < px; y++) for (let x = 0; x < px; x++) {
      const i = y * px + x, dx = x + .5 - c, dy = y + .5 - c, rr = Math.hypot(dx, dy);
      M[i] = clamp(R + .5 - rr);
      if (rr > R + 2) { H[i] = -3; continue; }
      const qx = x + .5 - pcx, qy = y + .5 - pcy, rp = Math.hypot(qx, qy), ang = Math.atan2(qy, qx);
      const wob = (N.fbm(Math.cos(ang) * 1.6 + 7, Math.sin(ang) * 1.6 + 7, 3) - .5) * 12 * (rp / R) + (N.fbm(qx * .06, qy * .06, 3) - .5) * 4;
      const ri = Math.pow(Math.max(0, rp + wob) / R, .8) * rings, f = ri - Math.floor(ri);
      const late = smooth(.6, .86, f) * (1 - smooth(.9, 1, f)) * (.45 + .55 * N.n(ri * 1.7, 2.2));
      const ray = N.n((ang / 6.2832 + .5) * 150, rp * .12, 150);
      const wth = clamp(wx + .4 * (N.fbm(x * .03, y * .03, 3) - .5) + .3 * smooth(R * .5, R, rr));
      let k = (1 - .13 * late) * (.93 + .1 * ray) * (.86 + .24 * N.fbm(x * .06, y * .06, 3)) * (1 - .16 * smooth(R * .82, R, rr));
      let hh = .25 * late + .2 * ray + .6 * N.fbm(x * .1, y * .1, 2) - 2.8 * Math.pow(smooth(R - px * .07, R, rr), 2);
      let col = [0, 1, 2].map(j => mix(tone[j], grey[j], wth));
      for (const ch of checks) {
        const da = wrapA(ang - ch.a); if (Math.abs(da) > 1.3) continue;
        const along = rp * Math.cos(da), start = (1 - ch.reach) * R; if (along < start) continue;
        const wv = (N.n(along * .08 + ch.a * 10, 3.3) - .5) * px * .035;
        const wid = ch.w * Math.pow(clamp((along - start) / (R - start)), 1.3) * (.7 + .6 * N.n(along * .1, ch.a * 5));
        const inside = 1 - smooth(wid * .5 - .6, wid * .5 + .6, Math.abs(rp * Math.sin(da) - wv));
        if (inside > 0) { hh -= 5 * inside; k *= 1 - .72 * inside; }
      }
      if (bark && Math.abs(wrapA(Math.atan2(dy, dx) - bark.a)) < bark.span / 2) {
        const edge = R - bark.bw * (.5 + .9 * N.n(Math.atan2(dy, dx) * 9, 1.7)), b = smooth(edge - .8, edge + .8, rr);
        const bc = .78 + .45 * N.fbm(x * .2, y * .2, 2);
        col = col.map((v, j) => mix(v, [80, 66, 56][j] * bc, b));
        hh += b * (.9 + .8 * N.n(x * .35, y * .35));
      }
      H[i] = hh;
      for (let j = 0; j < 3; j++) A[i * 3 + j] = col[j] * k;
    }
    return shade(px, px, H, A, { ...light, ambient: .36, shadow: Math.round(px * .05), alpha: M }).toDataURL();
  }

  /* Side grain of a weathered log or rough-sawn board: long fibres that bend
     around knots, faint latewood lines, sun-grey patches, checks along the length. */
  // o: { knots: false } for clear stock, { checks: false } for no splits, { weather: 0 } for no greying
  function woodGrain(w = 600, h = 80, seed = 3, tone = [150, 104, 64], o = {}) {
    const N = noise(seed), r = rng(seed), grey = [140, 128, 114], weather = o.weather ?? 1;
    const knots = Array.from({ length: o.knots === false ? 0 : Math.max(1, Math.round(w / 380 * (1 + r()))) }, () => {
      const rx = 3 + r() * 6; return { x: r() * w, y: h * (.2 + r() * .6), rx, ry: rx * (.55 + r() * .25) };
    });
    const checks = Array.from({ length: o.checks === false ? 0 : Math.round(w / 160) }, () => ({ x: r() * w, len: 50 + r() * 220, y: h * (.2 + r() * .6), w: .8 + r() * 1.4 }));
    const H = new Float32Array(w * h), A = new Float32Array(w * h * 3);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = y + (N.fbm(x / 170, y / 36, 3) - .5) * 9, knot = 0;
      for (const k of knots) {
        const dx = x - k.x, dy = y - k.y;
        v -= Math.sign(dy || 1) * k.ry * 1.5 * Math.exp(-((dx / (k.rx * 3.2)) ** 2 + (dy / (k.ry * 2.2)) ** 2));
        const e = Math.hypot(dx / k.rx, dy / k.ry); if (e < 1.3) knot = Math.max(knot, 1 - smooth(.85, 1.25, e));
      }
      const streak = N.fbm(x * .011, v * .85, 4), fine = N.n(x * .09, v * 2.4);
      const ring = (v * .12 + 2.4 * N.fbm(x * .0035, v * .02, 3)) % 1, late = smooth(0, .05, ring) * (1 - smooth(.1, .2, ring));
      const wth = weather * clamp(.3 + .55 * (N.fbm(x * .004, y * .03 + 9, 3) - .35));
      let k = (.8 + .34 * streak) * (1 - .26 * late) * (.95 + .1 * fine), hh = .7 * streak + .35 * late + .2 * fine;
      for (const ch of checks) {
        const t = (x - ch.x) / ch.len; if (t < 0 || t > 1) continue;
        const wid = ch.w * Math.sin(t * Math.PI) ** .6, dd = Math.abs(y - ch.y - (N.n(x * .03, ch.y) - .5) * 4);
        const inside = 1 - smooth(wid * .5 - .5, wid * .5 + .5, dd);
        if (inside > 0) { hh -= 2.6 * inside; k *= 1 - .7 * inside; }
      }
      const i3 = (y * w + x) * 3;
      for (let j = 0; j < 3; j++) A[i3 + j] = mix(mix(tone[j], grey[j], wth) * k, [72, 46, 30][j] * (.8 + .3 * fine), knot * .85);
      H[y * w + x] = hh - knot * .6;
    }
    return shade(w, h, H, A, { az: 270, el: 50, ambient: .42, shadow: 3 }).toDataURL('image/jpeg', .86);
  }

  /* Latillas: peeled aspen poles laid herringbone between the vigas. Each pole
     is a lit cylinder with its own width, colour, streaks, the black eye-shaped
     branch scars aspen has, and the odd strip of bark left on. */
  function latillas(w = 1440, h = 140, seed = 77, bay = 160, S = 2) {
    const N = noise(seed), r = rng(seed);
    const slope = .55, al = Math.hypot(slope, 1), ax = slope / al, ay = 1 / al;
    const bays = [];
    for (let b = 0; b * bay < w; b++) {
      // tall tiles (a ceiling seen in depth) need poles far enough out to cover every row
      const poles = []; let t = -90 - h * .55;
      while (t < bay + 20 + h * .55) {
        const wd = 9 + r() * 4.5;
        poles.push({ t0: t, wd, cedar: r() < .18, tone: .84 + r() * .24, sd: r() * 100, bark: r() < .35, eyeOff: r() * 90 });
        t += wd + .5 + r() * 1.6;
      }
      bays.push(poles);
    }
    const L = [-.5, .38, .78], Ll = Math.hypot(...L), Lx = L[0] / Ll, Ly = L[1] / Ll, Lz = L[2] / Ll;
    const img = new ImageData(w * S, h * S), o = img.data, gap = [32, 23, 17];
    for (let py = 0; py < h * S; py++) for (let px = 0; px < w * S; px++) {
      const x = (px + .5) / S, y = (py + .5) / S, b = Math.floor(x / bay), dir = b % 2 ? 1 : -1, lx = x - b * bay, poles = bays[b];
      const nx = ay, ny = -ax * dir, t = lx * nx + y * ny, s = lx * ax * dir + y * ay;
      let lo = 0, hi = poles.length - 1;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; poles[m].t0 <= t ? lo = m : hi = m - 1; }
      const p = poles[lo], u = (t - p.t0) / p.wd, de = Math.min(t - p.t0, p.t0 + p.wd - t), cov = smooth(-.4, .8, de);
      let col = gap;
      if (cov > 0) {
        const cx = clamp(2 * u - 1, -1, 1), nz = Math.sqrt(1 - cx * cx);
        const lam = Math.max(0, nx * cx * Lx + ny * cx * Ly + nz * Lz), sh = .38 + .78 * lam;
        const base = p.cedar ? [184, 128, 88] : [226, 206, 172];
        const streak = N.fbm(s * .035, p.sd + u * 2.6, 3), fine = N.n(s * .3, p.sd * 3 + u * 9);
        let k = p.tone * (.86 + .26 * streak) * (.96 + .08 * fine);
        let c = base.map(v => v * k);
        if (p.bark) { const bk = smooth(.55, .62, N.fbm(s * .022, p.sd + 20 + u * .8, 3)); c = c.map((v, j) => mix(v, [96, 84, 74][j] * (.85 + .3 * fine), bk)); }
        const ei = Math.round((s + p.eyeOff) / 90), sc = ei * 90 - p.eyeOff + (hash2(ei, p.sd * 7 | 0) - .5) * 30;
        if (hash2(ei + 11, p.sd * 13 | 0) < .55) {
          const e = ((s - sc) / 2.4) ** 2 + ((u - .5 - (hash2(ei, 3) - .5) * .3) * p.wd / (p.wd * .3)) ** 2;
          const eye = 1 - smooth(.6, 1.1, e); if (eye > 0) c = c.map((v, j) => mix(v, [52, 44, 40][j], eye * .9));
        }
        col = c.map((v, j) => mix(gap[j], v * sh, cov));
      }
      const edge = Math.min(lx, bay - lx), f = (1 - .55 * Math.exp(-((edge / 7) ** 2))) * (.55 + .45 * y / h), i = (py * w * S + px) * 4;
      o[i] = col[0] * f; o[i + 1] = col[1] * f; o[i + 2] = col[2] * f; o[i + 3] = 255;
    }
    const c = document.createElement('canvas'); c.width = w * S; c.height = h * S;
    c.getContext('2d').putImageData(img, 0, 0);
    return c.toDataURL('image/jpeg', .86);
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

  /* A Rio Grande banded rug: hand-spun churro wool in natural cream, brown and
     grey, with indigo and a thread of cochineal red, and a serrated diamond in
     the centre band. Weft-faced, so the stripes run across the width and every
     band wavers a little where the weaver beat it in. Fringe on both ends. */
  function rug(w = 980, h = 520, seed = 31, S = 1) {
    const N = noise(seed), r = rng(seed), F = 22, W = w + F * 2;
    // the natural grounds are sun-warmed wool: more yellow-red, less grey
    const C = { cream: [235, 214, 178], oat: [215, 188, 147], brown: [86, 62, 46], grey: [158, 142, 124], indigo: [44, 58, 92], sky: [104, 128, 160], red: [152, 44, 36], gold: [196, 152, 70] };
    // half the stripe sequence from the end inward; mirrored about the centre
    const half = [['brown', 24], ['cream', 14], ['indigo', 8], ['cream', 6], ['red', 3], ['cream', 6], ['indigo', 8], ['cream', 34], ['grey', 18], ['brown', 5], ['grey', 18], ['cream', 30], ['indigo', 22], ['sky', 6], ['indigo', 22], ['cream', 26], ['brown', 4], ['oat', 40], ['cream', 0]];
    const tot = half.reduce((a, b) => a + b[1], 0), scale = (w / 2) / (tot + 140);
    const bands = []; let x0 = 0;
    half.forEach(([c, bw]) => { bands.push([x0, c]); x0 += bw * scale; });
    const centreStart = x0;
    const img = new ImageData(W * S, h * S), o = img.data;
    for (let py = 0; py < h * S; py++) for (let px = 0; px < W * S; px++) {
      const X = px / S - F, Y = py / S, i = (py * W * S + px) * 4;
      if (X < 0 || X > w) {
        // fringe: twisted warp ends with a slight fan
        const fx = X < 0 ? -X : X - w, lane = (Y + Math.sin(fx * .2 + Y) * 1.5) / 6.5, f = lane - Math.floor(lane);
        const len = F - 3 - hash2(Math.floor(lane), X < 0 ? 1 : 2) * 7, on = f < .55 && fx < len ? 1 : 0;
        const t = .82 + .18 * Math.sin(fx * 1.6 + Math.floor(lane)), a = on * (1 - smooth(len - 3, len, fx));
        o[i] = 232 * t; o[i + 1] = 222 * t; o[i + 2] = 200 * t; o[i + 3] = a * 255; continue;
      }
      // selvage edges waver; beyond them is floor
      const edge = Math.min(Y - 2 - (N.n(X * .02, 3) - .5) * 4, h - 2 - Y - (N.n(X * .02, 7) - .5) * 4);
      if (edge < 0) { o[i + 3] = 0; continue; }
      const xm = X < w / 2 ? X : w - X, wob = (N.fbm(Y * .012, xm * .01 + 4, 3) - .5) * 7;
      const xx = xm + wob;
      let col;
      if (xx >= centreStart) {
        // centre band with a serrated diamond: stepped edges, red heart
        const dx = Math.abs(X - w / 2) / 62, dy = Math.abs(Y - h / 2) / 150;
        const step = Math.floor((Y - h / 2) / 9), sx = dx + ((step & 1) ? .05 : 0);
        const d = sx + dy;
        col = d < .26 ? C.red : d < .5 ? C.cream : d < .8 ? C.indigo : d < .9 ? C.cream : C.oat;
        if (d > 1.02 && d < 1.12) col = C.brown;
      } else {
        let k = 0; while (k < bands.length - 1 && bands[k + 1][0] <= xx) k++;
        col = C[bands[k][1]];
      }
      // abrash: each skein dyes a little differently, so colours drift in streaks
      const abrash = .9 + .16 * N.fbm(X * .004 + 11, Y * .05, 3);
      // weft ribs and the warp showing through between them
      const rib = .86 + .14 * Math.sin(X * 2.1 + N.n(X * .3, Y * .3) * 2), warp = .94 + .06 * Math.sin(Y * 1.4);
      const fuzz = .93 + .14 * N.n(X * .7, Y * .7);
      const lip = .72 + .28 * smooth(0, 3, edge);
      const k = abrash * rib * warp * fuzz * lip * .9;
      o[i] = clamp(col[0] * k / 255) * 255; o[i + 1] = clamp(col[1] * k / 255) * 255; o[i + 2] = clamp(col[2] * k / 255) * 255; o[i + 3] = 255;
    }
    const c = document.createElement('canvas'); c.width = W * S; c.height = h * S;
    c.getContext('2d').putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  // A canvas image turned on its side (for logs that run toward you).
  function turn(url, w, h) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => { const c = document.createElement('canvas'); c.width = h; c.height = w; const g = c.getContext('2d'); g.translate(h, 0); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0); res(c.toDataURL('image/jpeg', .86)); };
      im.src = url;
    });
  }

  return { tile, vigaEnd, woodGrain, latillas, adobeBricks, saltillo, rug, turn, rng };
})();
