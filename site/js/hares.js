/* The boxing hares (r2c2) in About.
   Cut out of the painting in the browser: the cream ground is taken out,
   the yellow-and-red earth along the bottom is taken out except the hares'
   black feet, and what's left falls into separate pieces. The two biggest are
   the hares, and the little strokes between their noses are the "pow". Then
   they do a battle dance: hopping in turn, jabbing, ducking back, and the pow
   flashes each time a jab lands. Only while About is on screen.
   With reduced motion they stand as painted. */

const Hares = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 549, CUT_H = 530;                       // painting size; nothing of theirs is below 530
  const GROUND = 440;                               // painting y where the earth starts
  // All coordinates are painting px of the old 549px r2c2 file. The scan (r2c2.jpg,
  // 1000px) shows a little more canvas round the edge; FRAME is where that old
  // 549px square sits in it.
  const FRAME = [21, 21, 942, 942];
  const RINGS = [[100, 278], [468, 318]];           // the cream target on each hare's haunch: keep it
  const POW = { x0: 245, x1: 345, y0: 55, y1: 192 };
  const FEET = { l: [200, 505], r: [378, 515] };    // what each hare pivots on

  function cut(img) {
    const c = document.createElement('canvas'); c.width = N; c.height = N;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, ...FRAME, 0, 0, N, N);
    const src = g.getImageData(0, 0, N, N), d = src.data, keep = new Uint8Array(N * N);
    const ring = (x, y) => RINGS.some(([cx, cy]) => (x - cx) ** 2 + (y - cy) ** 2 < 26 * 26);
    for (let y = 0; y < CUT_H; y++) for (let x = 0; x < N; x++) {
      const p = y * N + x, i = p * 4, r = d[i], gg = d[i + 1], b = d[i + 2];
      const cream = r > 190 && gg > 160 && b > 115 && r - b < 100;
      if (y >= GROUND) keep[p] = Math.max(r, gg, b) < 95 ? 1 : 0;   // in the earth only the black feet stay
      else keep[p] = cream && !ring(x, y) ? 0 : 1;
    }
    // shave the pale half-tones left along every edge
    for (let pass = 0; pass < 3; pass++) {
      const drop = [];
      for (let p = N; p < N * (CUT_H - 1); p++) {
        if (!keep[p]) continue;
        const i = p * 4, x = p % N;
        if (ring(x, (p / N) | 0)) continue;
        const edge = !keep[p - 1] || !keep[p + 1] || !keep[p - N] || !keep[p + N];
        if (edge && (d[i] + d[i + 1] + d[i + 2]) / 3 > 158 && d[i + 2] > 90) drop.push(p);
      }
      drop.forEach(p => { keep[p] = 0; });
    }
    // sort what's left into connected pieces
    const label = new Int32Array(N * N), pieces = [];
    for (let s = 0; s < N * CUT_H; s++) {
      if (!keep[s] || label[s]) continue;
      const id = pieces.length + 1, stack = [s], px = []; label[s] = id;
      let sx = 0, sy = 0;
      while (stack.length) {
        const p = stack.pop(), x = p % N, y = (p / N) | 0; px.push(p); sx += x; sy += y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= N || ny >= CUT_H) continue;
          const q = ny * N + nx; if (keep[q] && !label[q]) { label[q] = id; stack.push(q); }
        }
      }
      pieces.push({ px, cx: sx / px.length, cy: sy / px.length });
    }
    pieces.sort((a, b) => b.px.length - a.px.length);
    const [a, b] = pieces;
    const left = a.cx < b.cx ? a : b, right = left === a ? b : a;
    const pow = pieces.slice(2).filter(q => q.px.length > 12 && q.px.length < 600 && q.cx > POW.x0 && q.cx < POW.x1 && q.cy > POW.y0 && q.cy < POW.y1).flatMap(q => q.px);
    // the hares' own small bits (an eye, a claw) that came loose: give each to the nearer hare
    pieces.slice(2).forEach(q => {
      if (q.px.length < 6 || (q.cx > POW.x0 && q.cx < POW.x1 && q.cy > POW.y0 && q.cy < POW.y1) || q.cy > GROUND) return;
      ((q.cx - left.cx) ** 2 + (q.cy - left.cy) ** 2 < (q.cx - right.cx) ** 2 + (q.cy - right.cy) ** 2 ? left : right).px.push(...q.px);
    });
    const paint = px => {
      const out = document.createElement('canvas'); out.width = N; out.height = CUT_H;
      const og = out.getContext('2d'), im = og.createImageData(N, CUT_H);
      px.forEach(p => { const i = p * 4; im.data[i] = d[i]; im.data[i + 1] = d[i + 1]; im.data[i + 2] = d[i + 2]; im.data[i + 3] = 255; });
      og.putImageData(im, 0, 0); return out;
    };
    return { l: paint(left.px), r: paint(right.px), pow: paint(pow) };
  }

  function init() {
    const host = document.querySelector('.hares'); if (!host) return;
    const img = new Image();
    img.onload = () => {
      const parts = cut(img);
      const shadow = (x, w) => { const s = document.createElement('i'); s.className = 'hare-shadow'; s.style.left = `${(x - w / 2) / N * 100}%`; s.style.width = `${w / N * 100}%`; host.appendChild(s); return s; };
      const sl = shadow(FEET.l[0], 120), sr = shadow(FEET.r[0], 130);
      const place = (cv, foot) => { cv.style.setProperty('--ox', `${foot[0] / N * 100}%`); cv.style.setProperty('--oy', `${foot[1] / CUT_H * 100}%`); host.appendChild(cv); return cv; };
      const L = place(parts.l, FEET.l), R = place(parts.r, FEET.r), P = place(parts.pow, [292, 140]);
      if (reduce) return;
      P.style.opacity = 0;
      animate(host, L, R, P, sl, sr);
    };
    img.src = 'art/r2c2.jpg';
  }

  function animate(host, L, R, P, sl, sr) {
    let on = false, t0 = performance.now();
    new IntersectionObserver(es => es.forEach(e => { on = e.isIntersecting; if (on) t0 = performance.now(); })).observe(host);
    const bump = (t, at, w) => { const u = (t - at) / w; return Math.abs(u) < 1 ? .5 + .5 * Math.cos(u * Math.PI) : 0; };
    const PERIOD = 3600;   // ms: right jabs, a shuffle, left jabs, a shuffle
    function frame(now) {
      requestAnimationFrame(frame);
      if (!on) return;
      const t = ((now - t0) % PERIOD) / PERIOD, w = Math.PI * 2;
      // hopping in turn, four hops each a round
      const hl = Math.max(0, Math.sin(t * w * 4)), hr = Math.max(0, Math.sin(t * w * 4 + Math.PI));
      // the jabs: whoever jabs leans in hard, the other sways back
      const jr = bump(t, .22, .11), jl = bump(t, .72, .11);
      const leanL = 9 * jl - 4 * jr + 2 * Math.sin(t * w * 2);
      const leanR = -9 * jr + 4 * jl - 2 * Math.sin(t * w * 2 + .6);
      const dxL = 2.2 * jl - 1.6 * jr, dxR = -2.2 * jr + 1.6 * jl;   // % of the width
      L.style.transform = `translate(${dxL.toFixed(2)}%, ${(-hl * 3.2).toFixed(2)}%) rotate(${leanL.toFixed(2)}deg)`;
      R.style.transform = `translate(${dxR.toFixed(2)}%, ${(-hr * 3.2).toFixed(2)}%) rotate(${leanR.toFixed(2)}deg)`;
      sl.style.transform = `scale(${(1 - hl * .3).toFixed(3)})`; sl.style.opacity = (1 - hl * .45).toFixed(2);
      sr.style.transform = `scale(${(1 - hr * .3).toFixed(3)})`; sr.style.opacity = (1 - hr * .45).toFixed(2);
      // the pow lands just as a jab peaks
      const pw = Math.max(bump(t, .25, .07), bump(t, .75, .07));
      P.style.opacity = pw.toFixed(2);
      P.style.transform = `scale(${(.85 + pw * .3).toFixed(3)})`;
    }
    requestAnimationFrame(frame);
  }
  return { init };
})();
