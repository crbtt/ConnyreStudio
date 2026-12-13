/* The residents.
   Snake in the Glass: watches your cursor, flicks his tongue, rattles when you
   lean in, and slithers off to coil up on the sunny window sill (the glass stays put).
   The coyote (Dress for the Party You Want): watches you from the nicho, hops down and trots along the saltillo
   after your cursor (or your scroll), hat bobbing, tail going. Each nicho's
   candle catches as he trots past it and burns a few seconds after he's gone.
   Don’t Tell Mom We Took Her Truck: the band plays when you come close; take
   the truck and it rolls out of the painting, down to the road and away. */

// shared between the residents: who is chasing what, and where the fox is
const Room = { chase: null, foxX: null, pointer: null };

const Sound = (() => {
  let ctx = null, on = false;
  const ensure = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
  function noiseBurst(t, dur, gain, freq) {
    const c = ensure(), len = Math.ceil(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = gain;
    src.connect(f).connect(g).connect(c.destination); src.start(t);
  }
  return {
    get on() { return on; },
    toggle() { on = !on; if (on) ensure().resume(); return on; },
    rattle(sec = .9) { if (!on) return; const c = ensure(); for (let t = 0; t < sec; t += .028) noiseBurst(c.currentTime + t, .022, .18 * (1 - t / sec * .5), 5200); },
    honk() {
      if (!on) return; const c = ensure(), g = c.createGain(); g.connect(c.destination);
      [[0, .16], [.22, .34]].forEach(([a, b]) => { [370, 466].forEach(fq => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fq; const og = c.createGain(); og.gain.setValueAtTime(0, c.currentTime + a); og.gain.linearRampToValueAtTime(.05, c.currentTime + a + .01); og.gain.setValueAtTime(.05, c.currentTime + b - .02); og.gain.linearRampToValueAtTime(0, c.currentTime + b); o.connect(og).connect(g); o.start(c.currentTime + a); o.stop(c.currentTime + b + .02); }); });
    },
    // Woman’s Two Best Friends' rifle: a sharp crack, a low thump, a short ring off the plaster
    bang() {
      if (!on) return; const c = ensure(), t = c.currentTime;
      noiseBurst(t, .07, .34, 1500);
      noiseBurst(t + .004, .32, .16, 360);
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + .24);
      g.gain.setValueAtTime(.2, t); g.gain.exponentialRampToValueAtTime(.001, t + .3);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + .32);
    },
    boing(v = 1) {
      if (!on) return; const c = ensure(), t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(170, t + .22);
      g.gain.setValueAtTime(.09 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + .25);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + .27);
    },
    pop() {
      if (!on) return; const c = ensure(), t = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1500, t + .1);
      g.gain.setValueAtTime(.06, t); g.gain.exponentialRampToValueAtTime(.001, t + .14);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + .15);
    },
    crackle() { if (!on) return; const c = ensure(); for (let i = 0; i < 7; i++) noiseBurst(c.currentTime + Math.random() * .5, .015, .12, 1800 + Math.random() * 2400); },
    toot(n = 0) {
      if (!on) return; const c = ensure(), o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
      const scale = [392, 440, 494, 587, 659]; o.type = 'sawtooth'; o.frequency.value = scale[n % scale.length];
      f.type = 'lowpass'; f.frequency.value = 1800; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(.06, c.currentTime + .03); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + .35);
      o.connect(f).connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + .4);
    },
  };
})();

const Creatures = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const lerp = (a, b, u) => a + (b - a) * u;
  const ptr = { x: -1e4, y: -1e4, t: 0 };
  Room.pointer = ptr;
  addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); }, { passive: true });
  const inRect = (el, pad = 0) => { const r = el.getBoundingClientRect(); return ptr.x > r.left - pad && ptr.x < r.right + pad && ptr.y > r.top - pad && ptr.y < r.bottom + pad; };
  const visible = new Map();
  const vis = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)), { threshold: .15 });
  // angle from a sprite point to the pointer, in degrees
  function lookAngle(rig, px, py) {
    const [x, y] = rig.toClient(px, py);
    return Math.atan2(ptr.y - y, ptr.x - x) * 180 / Math.PI;
  }
  function place(host, x, y, w) { host.style.left = x + 'px'; host.style.top = y + 'px'; host.style.width = w + 'px'; }

  /* ===================== SNAKE ===================== */
  // At home he is the painted cut-out. When he leaves, a drawn snake in the same
  // colours takes over. Its body follows the trail its head leaves, so the
  // sideways wave in the head's path runs down the whole length, the way a real
  // snake moves. He coils up on the sill, then winds back into the frame tail-end
  // first so he settles into his painted pose around the glass.
  function snake() {
    const sc = document.querySelector('.hero'), home = document.getElementById('snake-home');
    const nicho = sc.querySelector('.nicho'), sill = sc.querySelector('.sill'), stage = sc.querySelector('.stage');
    const rig = new Rig(home, RIGS.snake); home.classList.add('home'); vis.observe(sc);
    const SW = RIGS.snake.w, SH = RIGS.snake.h, BODY_W = 46, HEAD_AT = [130, 32], FWD = -.07, D = 2.5, SPEED = 170, K_SILL = .4;
    const RED = '#b0473a', DARK = '#3b1a10', YEL = '#e2a83a', OCHRE = '#c8733a', BLK = '#1d1410';
    const st = { mode: 'home', t0: 0, head: 0, look: 0, nextFlick: 1500, flick: -1, rattle: 0, lastRun: -1e9, ran: 0, s: 0, path: null, hist: [], k: .5, flip: false };

    /* ---- geometry helpers ---- */
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const length = p => { let L = 0; for (let i = 1; i < p.length; i++) L += dist(p[i - 1], p[i]); return L; };
    function smooth(p, n = 10) { // Catmull-Rom through the points
      const out = [];
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
        for (let j = 0; j < n; j++) {
          const t = j / n, t2 = t * t, t3 = t2 * t;
          out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
        }
      }
      out.push(p[p.length - 1].slice()); return out;
    }
    function resample(p, step) {
      const out = [p[0].slice()]; let need = step;
      for (let i = 1; i < p.length; i++) {
        let a = p[i - 1]; const b = p[i]; let seg = dist(a, b);
        while (seg >= need) { const u = need / seg; a = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; out.push(a); seg -= need; need = step; }
        need -= seg;
      }
      return out;
    }
    const bez = (P0, P1, P2, P3, n = 80) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, v = 1 - u; return [0, 1].map(q => v * v * v * P0[q] + 3 * v * v * u * P1[q] + 3 * v * u * u * P2[q] + u * u * u * P3[q]); });
    // a travelling sideways wave along a path, easing in and out at its ends
    function wave(p, amp, len) {
      const r = resample(p, 2), L = (r.length - 1) * 2;
      return r.map((q, i) => {
        const s = i * 2, a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
        const tx = b[0] - a[0], ty = b[1] - a[1], m = Math.hypot(tx, ty) || 1;
        const o = Math.sin(s / len * Math.PI * 2) * amp * clamp(Math.min(s, L - s) / 90, 0, 1);
        return [q[0] - ty / m * o, q[1] + tx / m * o];
      });
    }
    const makePath = (pts, kAt) => { const p = resample(pts, 2); return { p, len: (p.length - 1) * 2, kAt }; };
    const pathAt = (P, s) => { const f = clamp(s / 2, 0, P.p.length - 1), i = Math.floor(f), j = Math.min(i + 1, P.p.length - 1), u = f - i; return [lerp(P.p[i][0], P.p[j][0], u), lerp(P.p[i][1], P.p[j][1], u)]; };

    // his spine in the painting, head to rattle (sprite pixels)
    const SPINE = smooth([[130, 32], [100, 26], [74, 40], [58, 72], [55, 110], [62, 150], [80, 185], [110, 208], [150, 222], [195, 234], [230, 246], [262, 248], [300, 248], [325, 265], [328, 290], [305, 310], [265, 320], [220, 322], [175, 320], [135, 325], [112, 345], [108, 380], [100, 405], [75, 385], [45, 350], [22, 320], [8, 302]]);
    const SPINE_LEN = length(SPINE);
    let A = null; // the painting's rig box, in stage px
    const kHome = () => A.w / SW;
    const toStage = ([x, y]) => [A.x + x * A.w / SW, A.y + y * A.w / SW];

    function coil() { // a flat spiral on the sill, outside in; then the head lifts
      const s = Scene.stageRect(sc, sill), cx = s.x + s.w * .5, R0 = 82, R1 = 26, turns = 2.25, FLAT = .45, w = BODY_W * K_SILL;
      const cy = s.y - w * .5 - R0 * FLAT + 3, pts = [];
      for (let i = 0; i <= 400; i++) { const u = i / 400, th = u * turns * Math.PI * 2, r = lerp(R0, R1, u); pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r * FLAT]); }
      const e = pts[pts.length - 1], dir = Math.sign(e[0] - cx) || 1; pts.push([e[0] - dir * 6, e[1] - 10], [e[0] - dir * 14, e[1] - 18]);
      return pts;
    }
    function exitPath() {
      const P0 = toStage(SPINE[0]), cl = coil(), E = cl[0];
      const wall = wave(bez(P0, [P0[0] - 20, P0[1] - 120], [E[0] + 30, E[1] - 240], E), 15, 150), wl = length(wall);
      return makePath(wall.concat(cl.slice(1)), s => lerp(kHome(), K_SILL, io(clamp(s / wl, 0, 1))));
    }
    function backPath() {
      const H = st.hist[0], T = toStage(SPINE[SPINE.length - 1]), T2 = toStage(SPINE[SPINE.length - 6]);
      const dx = T2[0] - T[0], dy = T2[1] - T[1], m = Math.hypot(dx, dy) || 1;
      const wall = wave(bez(H, [H[0] + 70, H[1] - 150], [T[0] - dx / m * 150, T[1] - dy / m * 150], T), 15, 150), wl = length(wall);
      return makePath(wall.concat(SPINE.slice().reverse().map(toStage).slice(1)), s => lerp(K_SILL, kHome(), io(clamp(s / wl, 0, 1))));
    }

    /* ---- the trail the body follows ---- */
    function advance(p) {
      const h = st.hist;
      if (!h.length || dist(p, h[0]) > .8) h.unshift(p);
      const need = SPINE_LEN * Math.max(st.k, kHome()) + 60; let L = 0, i = 1;
      for (; i < h.length && L < need; i++) L += dist(h[i - 1], h[i]);
      if (h.length > i + 1) h.length = i + 1;
    }
    function move(dt) {
      const P = st.path, ease = Math.min(1, .35 + st.s / 120) * (.5 + .5 * Math.min(1, (P.len - st.s) / 160));
      const s1 = Math.min(P.len, st.s + SPEED * ease * dt);
      for (let s = st.s + 2; s < s1; s += 2) advance(pathAt(P, s));
      advance(pathAt(P, s1)); st.s = s1; st.k = P.kAt(s1);
    }
    function bodyPoints(k) {
      const h = st.hist, L = SPINE_LEN * k, out = [h[0]]; let need = D, acc = 0;
      for (let i = 1; i < h.length && acc < L; i++) {
        let a = h[i - 1]; const b = h[i]; let seg = dist(a, b);
        while (seg >= need && acc < L) { const u = need / seg; a = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; out.push(a); acc += need; seg -= need; need = D; }
        need -= seg;
      }
      return out;
    }

    /* ---- drawing ---- */
    const cv = document.createElement('canvas'), off = document.createElement('canvas');
    cv.className = 'snake-canvas'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv);
    const ctx = cv.getContext('2d'), o = off.getContext('2d');
    const img = src => { const i = new Image(); i.src = src; return i; };
    const sprite = img(RIGS.snake.src), glassOver = img('art/cut/snake-glass-over.png'), grain = img('art/grain.png');
    let headCv = null, tongueCv = null, grainPat = null;
    const crop = poly => {
      const c = document.createElement('canvas'); c.width = SW; c.height = SH; const x = c.getContext('2d');
      x.beginPath(); poly.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); x.drawImage(sprite, 0, 0); return c;
    };
    sprite.decode().then(() => {
      headCv = crop([[130, 6], [140, 2], [165, 0], [200, 8], [225, 18], [230, 30], [212, 36], [190, 40], [190, 52], [205, 56], [212, 72], [205, 82], [180, 80], [160, 68], [140, 58], [128, 50], [126, 25]]);
      tongueCv = crop([[196, 52], [240, 40], [258, 40], [258, 54], [240, 53], [205, 66]]);
    }).catch(() => {});
    const widthAt = (u, w) => w * (u < .06 ? .82 + 3 * u : u > .55 ? Math.max(.3, 1 - .75 * Math.pow((u - .55) / .45, 1.4)) : 1);

    function draw(now, alpha, rattling, tongueS, lookDeg) {
      const k = st.k, w = BODY_W * k, B = bodyPoints(k), n = B.length;
      if (n < 8) return;
      const sk = sc._k * Math.min(1.5, devicePixelRatio || 1), Wd = Math.round(1440 * sk), Hd = Math.round(900 * sk);
      if (cv.width !== Wd || cv.height !== Hd) { cv.width = off.width = Wd; cv.height = off.height = Hd; grainPat = null; st.box = null; }
      const pad = Math.ceil(30 * sk), clr = st.box ? [st.box[0] - pad, st.box[1] - pad, st.box[2] + 2 * pad, st.box[3] + 2 * pad] : [0, 0, Wd, Hd];
      o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(...clr); o.setTransform(sk, 0, 0, sk, 0, 0);
      o.lineCap = 'round'; o.lineJoin = 'round';
      const tan = i => { const a = B[Math.max(0, i - 1)], b = B[Math.min(n - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / m, (b[1] - a[1]) / m]; };
      const wAt = i => widthAt(i / (n - 1), w), ow = 2.8 * k;
      const iR = Math.floor(n * .86);

      // rattle: stacked buttons at the tail tip, buzzing when he's cross
      const shake = rattling ? Math.sin(now / 1000 * 70) : 0, rs = Math.max(1, Math.round(w * .2 / D));
      for (let i = n - 1, c = 0; i >= iR - rs; i -= rs, c++) {
        const [tx, ty] = tan(i), r = Math.max(wAt(i), w * .48 * (1 - .35 * (i - iR) / (n - iR))) * .6, j = shake * w * .28 * (i - iR) / (n - iR);
        o.save(); o.translate(B[i][0] - ty * j, B[i][1] + tx * j); o.rotate(Math.atan2(ty, tx));
        o.beginPath(); o.ellipse(0, 0, r * .6, r, 0, 0, Math.PI * 2);
        o.fillStyle = c % 2 ? OCHRE : YEL; o.fill(); o.lineWidth = ow * .7; o.strokeStyle = DARK; o.stroke(); o.restore();
      }

      // body, tail end first so nearer coils lie over the ones beneath
      const step = Math.max(3, Math.round(w * 3.4 / D)), ext = Math.max(1, Math.round(w * .55 / D));
      // short runs of segments share one stroke (the taper steps are too small to see)
      const grp = Math.max(1, Math.round(w * .8 / D));
      const run = (a, b, wid, col) => {
        o.strokeStyle = col;
        for (let i = a; i < b; i += grp) {
          const e = Math.min(b, i + grp); o.lineWidth = wid((i + e) >> 1); o.beginPath(); o.moveTo(B[i][0], B[i][1]);
          for (let j = i + 1; j <= e; j++) o.lineTo(B[j][0], B[j][1]);
          o.stroke();
        }
      };
      const dia = (p, t, L, Wd, col) => { const [px, py] = p, [tx, ty] = t; o.fillStyle = col; o.beginPath(); o.moveTo(px + tx * L, py + ty * L); o.lineTo(px - ty * Wd, py + tx * Wd); o.lineTo(px - tx * L, py - ty * L); o.lineTo(px + ty * Wd, py - tx * Wd); o.closePath(); o.fill(); };
      for (let m = Math.ceil(iR / step) - 1; m >= 0; m--) {
        const a = m * step, b = Math.min(iR, (m + 1) * step);
        run(a, b, i => wAt(i) + ow, DARK);
        run(a, Math.min(iR, b + ext), wAt, RED);
        // the painting's pattern: black diamonds set in yellow, yellow nicks on the flanks
        const c = a + (step >> 1);
        if (c > 1 && c < iR - 1) { const t = tan(c), ww = wAt(c); dia(B[c], t, ww * .72, ww * .47, YEL); dia(B[c], t, ww * .4, ww * .24, BLK); }
        const e = b - 1;
        if (e > c + 2 && e < iR - 1) {
          const [tx, ty] = tan(e), [px, py] = B[e], hw = wAt(e) / 2;
          o.fillStyle = YEL;
          for (const sd of [1, -1]) { o.beginPath(); o.moveTo(px + tx * hw * .7 - ty * hw * sd, py + ty * hw * .7 + tx * hw * sd); o.lineTo(px - tx * hw * .7 - ty * hw * sd, py - ty * hw * .7 + tx * hw * sd); o.lineTo(px - ty * hw * .3 * sd, py + tx * hw * .3 * sd); o.closePath(); o.fill(); }
        }
      }
      // only the patch around him gets the expensive passes
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const [x, y] of B) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const mg = 140 * k + 16; x0 = Math.max(0, x0 - mg); y0 = Math.max(0, y0 - mg); x1 = Math.min(1440, x1 + mg); y1 = Math.min(900, y1 + mg);
      // canvas grain over the paint
      if (grain.complete && grain.naturalWidth) {
        grainPat ||= o.createPattern(grain, 'repeat');
        o.globalCompositeOperation = 'source-atop'; o.globalAlpha = .9; o.fillStyle = grainPat; o.fillRect(x0, y0, x1 - x0, y1 - y0);
        o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
      }
      // the painted head, turned to wherever he's going
      if (headCv) {
        const hb = B[Math.min(n - 1, Math.round(w * 1.2 / D))], ang = Math.atan2(B[0][1] - hb[1], B[0][0] - hb[0]), c = Math.cos(ang);
        if (c < -.25) st.flip = true; else if (c > .25) st.flip = false;
        o.save(); o.translate(B[0][0], B[0][1]); o.rotate(ang + lookDeg * Math.PI / 180 * (st.flip ? -1 : 1)); if (st.flip) o.scale(1, -1); o.rotate(-FWD);
        o.scale(k, k); o.translate(-HEAD_AT[0], -HEAD_AT[1]);
        o.save(); o.translate(202, 58); o.scale(tongueS, 1); o.translate(-202, -58); o.drawImage(tongueCv, 0, 0); o.restore();
        o.drawImage(headCv, 0, 0); o.restore();
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(...clr); ctx.globalAlpha = alpha;
      ctx.shadowColor = 'rgba(40,16,6,.38)'; ctx.shadowOffsetX = 3 * sk; ctx.shadowOffsetY = 7 * sk; ctx.shadowBlur = 6 * sk;
      const bx = Math.floor(x0 * sk), by = Math.floor(y0 * sk), bw = Math.ceil((x1 - x0) * sk), bh = Math.ceil((y1 - y0) * sk);
      if (bw > 0 && bh > 0) ctx.drawImage(off, bx, by, bw, bh, bx, by, bw, bh);
      st.box = [bx, by, bw, bh];
      ctx.shadowColor = 'transparent'; ctx.globalAlpha = 1;
      // while any of him is still in the frame, the glass stays in front
      const Ah = A.w * SH / SW;
      if (glassOver.complete && B.some(p => p[0] > A.x && p[0] < A.x + A.w && p[1] > A.y && p[1] < A.y + Ah)) {
        ctx.setTransform(sk, 0, 0, sk, 0, 0); ctx.drawImage(glassOver, A.x, A.y, A.w, Ah);
        const gx = Math.floor(A.x * sk), gy = Math.floor(A.y * sk), gx1 = Math.ceil((A.x + A.w) * sk), gy1 = Math.ceil((A.y + Ah) * sk), [qx, qy, qw, qh] = st.box;
        st.box = [Math.min(qx, gx), Math.min(qy, gy), Math.max(qx + qw, gx1) - Math.min(qx, gx), Math.max(qy + qh, gy1) - Math.min(qy, gy)];
      }
    }

    function show(on) { cv.style.display = on ? 'block' : 'none'; if (!on) st.box = null; }
    function start() {
      if (st.mode !== 'home' || !headCv) return;
      A = Scene.stageRect(sc, home); st.k = kHome();
      st.hist = resample(SPINE.map(toStage), 1.5); st.path = exitPath(); st.s = 0;
      st.mode = 'out'; st.t0 = performance.now(); st.ran++;
      Sound.rattle(.6);
    }
    let last = performance.now();
    function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const t = (now - st.t0) / 1000;
      // tongue: painted extended; a flick retracts and shoots it out again
      if (now > st.nextFlick && st.flick < 0) { st.flick = now; st.nextFlick = now + 1800 + Math.random() * 3200 * (st.mode === 'bask' ? 1.6 : 1); }
      let tongue = 'none', tS = 1;
      if (st.flick >= 0) {
        const u = (now - st.flick) / 420;
        if (u >= 1) st.flick = -1;
        else { tS = 1 - .85 * Math.pow(Math.sin(u * Math.PI * 2), 2); tongue = `scaleX(${tS.toFixed(3)}) rotate(${(Math.sin(u * 40) * 6).toFixed(2)}deg)`; }
      }
      rig.set('tongue', tongue);
      // head follows the cursor, a little
      let want = 0;
      if (ptr.t && now - ptr.t < 6000) want = clamp((lookAngle(rig, 96, 60) + 20) * .22, -14, 12);
      // rattle when you lean in close
      const near = st.mode === 'home' && inRect(nicho, -20);
      if (near && !st.wasNear) { st.rattle = now; Sound.rattle(.9); }
      st.wasNear = near;
      const rattling = (near && now - st.rattle < 1100) || (st.mode === 'out' && t < .7);
      rig.set('rattle', rattling ? `rotate(${(Math.sin(now / 1000 * 70) * 7).toFixed(2)}deg)` : `rotate(${(Math.sin(now / 1000 * 1.3) * 1.2).toFixed(2)}deg)`);

      if (st.mode === 'home') {
        rig.set('head', `rotate(${(st.head += (want + Math.sin(now / 900) * 1.5 - st.head) * .08).toFixed(2)}deg)`);
        // he goes for a stroll on his own now and then
        if (!reduce && visible.get(sc) && now - st.lastRun > (st.ran ? 26000 : 2600) && now > 2600) start();
        return;
      }
      rig.set('head', `rotate(${(st.head += (want - 10 * (st.mode === 'out' ? Math.min(1, t / .7) : 0) - st.head) * .12).toFixed(2)}deg)`);
      let alpha = 1;
      if (st.mode === 'out') {
        if (t < .7) alpha = clamp((t - .3) / .4, 0, 1); else move(dt);
        if (st.s >= st.path.len) { st.mode = 'bask'; st.t0 = now; }
      } else if (st.mode === 'bask') {
        if (t > 7.5) { st.path = backPath(); st.s = 0; st.mode = 'back'; st.t0 = now; }
      } else if (st.mode === 'back') {
        move(dt);
        if (st.s >= st.path.len) { st.mode = 'settle'; st.t0 = now; }
      } else if (st.mode === 'settle') {
        alpha = 1 - clamp(t / .45, 0, 1);
        if (t >= .45) { st.mode = 'home'; st.lastRun = now; show(false); rig.el.style.opacity = ''; return; }
      }
      rig.el.style.opacity = (1 - alpha).toFixed(3);
      show(true);
      // basking: a lazy sway and a look your way
      st.look += ((st.mode === 'bask' ? clamp(want * .5 + Math.sin(t * .7) * 5, -14, 14) : 0) - st.look) * .06;
      draw(now, alpha, rattling, tS, st.look);
    }
    document.querySelectorAll('[data-wake="snake"]').forEach(b => b.addEventListener('click', start));
    return tick;
  }

  /* ============ THE COYOTE (DRESS FOR THE PARTY YOU WANT) ============ */
  function fox() {
    const sc = document.querySelector('.long-room'), home = document.getElementById('fox-home'), trav = document.getElementById('fox-trav');
    const stage = sc.querySelector('.stage');
    const shadow = document.createElement('div'); shadow.className = 'fox-shadow'; stage.appendChild(shadow);
    const rig = new Rig(home, RIGS.fox); home.classList.add('home'); vis.observe(sc);
    const W2H = RIGS.fox.h / RIGS.fox.w, FLOOR = 718;   // stage px, a little way into the saltillo (floor starts at 676)
    // the votive in each nicho, and the stage x of the nicho's centre
    const candles = [...sc.querySelectorAll('.room-nichos .nicho')].map((n, i) => ({ glow: n.querySelector('.candle i'), x: n.offsetLeft + n.offsetWidth / 2, until: 0, on: 0, i }));
    const f = { mode: 'home', x: 0, dir: -1, dist: 0, hop: 0, hopT: 0, head: 0, hat: 0, hatV: 0, lastIn: 0, twitch: 3000 };
    let roomPtr = false;
    sc.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') roomPtr = true; });
    sc.addEventListener('pointerleave', () => { roomPtr = false; f.lastIn = performance.now(); });
    const scroller = sc.querySelector('.stage-wrap');

    function target(H) {
      if (Room.chase != null) return clamp(Room.chase, 90, 1360); // the yarn is loose
      if (roomPtr && canHover) { const [sx] = Scene.toStage(sc, ptr.x, ptr.y); f.lastIn = performance.now(); return clamp(sx, 90, 1360); }
      if (canHover && performance.now() - f.lastIn < 1800) return null; // linger a moment
      if (sc.classList.contains('is-scroller')) {
        // phone: walk to the middle of what you can see in the room
        const mid = (scroller.scrollLeft + scroller.clientWidth / 2) / sc._k;
        return Math.abs(mid - H) < 120 ? H : clamp(mid, 90, 1360);
      }
      if (!canHover) {
        const rr = sc.getBoundingClientRect(), p = clamp((innerHeight * .75 - rr.top) / (rr.height * .9), 0, 1);
        return H - clamp((p - .25) / .7, 0, 1) * 1060;
      }
      return H;
    }

    let last = performance.now();
    function candlelight(now, dt) {
      for (const c of candles) {
        if (f.mode !== 'home' && f.cx != null && Math.abs(f.cx - c.x) < 28) c.until = now + 3400;
        const want = now < c.until || document.documentElement.dataset.hour === 'dusk' ? 1 : 0;   // always lit at cocktail hour
        c.on += (want - c.on) * Math.min(1, (want ? 3.4 : .85) * dt);
        if (c.on < .004 && !want) { if (c.lit) { c.glow.style.opacity = 0; c.lit = false; } continue; }
        const fl = .8 + .1 * Math.sin(now / 83 + c.i * 2.1) + .07 * Math.sin(now / 211 + c.i) + .03 * Math.sin(now / 37);
        c.glow.style.opacity = (c.on * fl).toFixed(3); c.lit = true;
      }
    }

    return function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      candlelight(now, dt);
      const hr = Scene.stageRect(sc, home), H = hr.x + hr.w / 2, w = hr.w, h = w * W2H;
      // idle twitches: hat flick, ear wiggle
      if (now > f.twitch) { f.hatV += (Math.random() < .5 ? -1 : 1) * 60; f.twitch = now + 2500 + Math.random() * 4000; }
      f.hatV += (-f.hat * 90 - f.hatV * 9) * dt; f.hat += f.hatV * dt;

      let want = 0;
      if (ptr.t && now - ptr.t < 6000) { const a = lookAngle(rig, 112, 200); want = clamp((a > 90 || a < -90 ? (180 - Math.abs(a)) * Math.sign(-a) : -a) * -.12, -9, 9); }

      let tx = reduce ? null : target(H);
      if (tx == null) tx = f.mode === 'home' ? H : H + f.x;
      Room.foxX = f.mode === 'out' ? H + f.x : null;
      if (f.mode === 'home') {
        rig.set('tail', `rotate(${(Math.sin(now / 1000 * 1.4) * 3).toFixed(2)}deg)`);
        rig.set('head', `rotate(${(f.head += (want - f.head) * .08).toFixed(2)}deg)`);
        rig.set('hat', `rotate(${f.hat.toFixed(2)}deg)`);
        if (Math.abs(tx - H) > 90 && visible.get(sc)) { f.mode = 'hopOut'; f.hopT = now; f.x = 0; }
        else return;
      }
      if (rig.el.parentNode !== trav) { trav.appendChild(rig.el); trav.classList.add('on'); }
      const floorY = FLOOR - h * .97;
      let y = floorY, bob = 0, rot = 0, moving = false;
      if (f.mode === 'hopOut' || f.mode === 'hopIn') {
        let u = clamp((now - f.hopT) / 520, 0, 1); const e = io(u);
        if (f.mode === 'hopIn') u = 1 - u;
        const ee = f.mode === 'hopIn' ? io(u) : e;
        y = lerp(hr.y, floorY, ee) - Math.sin(Math.PI * ee) * 70;
        f.hatV += (f.mode === 'hopOut' ? 1 : -1) * 4;
        if ((now - f.hopT) >= 520) {
          if (f.mode === 'hopOut') f.mode = 'out';
          else { f.mode = 'home'; f.cx = null; trav.classList.remove('on'); home.appendChild(rig.el); shadow.style.opacity = 0; rig.set('body', ''); trav.style.transform = ''; return; }
        }
      } else {
        const d = tx - (H + f.x), step = Math.sign(d) * Math.min(Math.abs(d), 300 * dt);
        f.x += step; moving = Math.abs(step) > .3;
        if (moving) { f.dir = Math.sign(step); f.dist += Math.abs(step); }
        bob = moving ? -Math.abs(Math.sin(f.dist / 20)) * 9 : 0;
        rot = moving ? Math.sin(f.dist / 20) * 2.5 : 0;
        if (!moving && Math.abs(tx - H) < 4 && Math.abs(f.x) < 4) { f.mode = 'hopIn'; f.hopT = now; f.x = 0; }
      }
      const cx = H + f.x; f.cx = cx;
      place(trav, cx - w / 2, y + bob, w);
      trav.style.transform = `rotate(${rot}deg) scaleX(${f.dir > 0 ? -1 : 1})`;
      const ph = f.dist / 20;
      rig.set('tail', `rotate(${(moving ? Math.sin(ph * .9) * 12 : Math.sin(now / 1000 * 3) * 6).toFixed(2)}deg)`);
      const look = moving ? Math.sin(ph) * 3 : want * (f.dir > 0 ? -1 : 1);
      rig.set('head', `rotate(${(f.head += (look - f.head) * .15).toFixed(2)}deg)`);
      if (moving) f.hatV += Math.cos(ph) * 3;
      rig.set('hat', `rotate(${f.hat.toFixed(2)}deg)`);
      shadow.style.left = cx + 'px'; shadow.style.top = (FLOOR - 9) + 'px';
      const air = clamp(1 - (floorY - y) / 140, 0, 1);
      shadow.style.opacity = (f.mode === 'out' ? 1 : air).toFixed(2);
      shadow.style.transform = `scale(${(.6 + .4 * air).toFixed(2)})`;
    };
  }

  /* ===================== THE TRUCK ===================== */
  function truck() {
    const sc = document.querySelector('.truck-wall'), home = document.getElementById('truck-home'), trav = document.getElementById('truck-trav');
    const nicho = sc.querySelector('.nicho'), dust = document.getElementById('dust'), stage = sc.querySelector('.stage');
    const rig = new Rig(home, RIGS.truck); home.classList.add('home'); vis.observe(sc);
    const W2H = RIGS.truck.h / RIGS.truck.w, ROAD = 752;
    const shadow = document.createElement('div'); shadow.className = 'truck-shadow'; stage.appendChild(shadow);
    const puffs = Array.from({ length: 22 }, () => { const p = document.createElement('div'); p.className = 'puff'; dust.appendChild(p); return { el: p, life: 0 }; });
    const notes = Array.from({ length: 6 }, () => { const n = document.createElement('div'); n.className = 'note'; n.textContent = '♪'; dust.appendChild(n); return { el: n, life: 0 }; });
    const T = { mode: 'home', t0: 0, wheel: 0, x: 0, lastX: 0, nextNote: 0, noteN: 0, ran: 0, lastRun: -1e9 };
    const band = ['bass', 'guitar', 'horn', 'fiddle'];

    function puff(x, y, big = 1) { const p = puffs.find(q => q.life <= 0); if (!p) return; Object.assign(p, { life: 1, x, y, vx: -40 - Math.random() * 60, vy: -20 - Math.random() * 30, s: big }); }
    function note(x, y) { const n = notes.find(q => q.life <= 0); if (!n) return; Object.assign(n, { life: 1, x, y, vx: 10 + Math.random() * 20 }); n.el.textContent = Math.random() < .5 ? '♪' : '♫'; Sound.toot(T.noteN++); }
    function start() { if (T.mode !== 'home') return; T.mode = 'drive'; T.t0 = performance.now(); T.ran++; Sound.honk(); }
    document.querySelectorAll('[data-wake="truck"]').forEach(b => b.addEventListener('click', start));

    let last = performance.now();
    return function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const hr = Scene.stageRect(sc, home), w = hr.w, h = w * W2H, roadY = ROAD - h;
      const near = inRect(nicho, -10);
      let x = hr.x, y = hr.y, playing = near, out = false, vib = 0, landing = 0;
      if (T.mode === 'home') {
        if (!reduce && visible.get(sc) && now - T.lastRun > (T.ran ? 30000 : 1500)) {
          const r = sc.getBoundingClientRect();
          if (r.top < innerHeight * .5 && r.bottom > innerHeight * .4) start();
        }
      } else {
        const t = (now - T.t0) / 1000; out = true; playing = true;
        const exitX = 1500, enterX = -w - 60, parkX = hr.x;
        if (t < .8) { out = false; vib = Math.sin(t * 90) * 1.4; }
        else if (t < 1.5) { const u = (t - .8) / .7; x = hr.x + 90 * u; y = lerp(hr.y, roadY, io(u)) - Math.sin(Math.PI * u) * 60; if (u > .93 && !T.landed) { T.landed = 1; for (let i = 0; i < 6; i++) puff(x + w * (.1 + i * .15), ROAD - 6, 1.6); } }
        else if (t < 1.75) { x = hr.x + 90; y = roadY; landing = Math.sin((t - 1.5) / .25 * Math.PI) * 5; }
        else if (t < 4.2) { const u = (t - 1.75) / 2.45; x = hr.x + 90 + (exitX - hr.x - 90) * u * u; y = roadY + Math.sin(t * 28) * 1.2; }
        else if (t < 5.6) { x = exitX; y = roadY; }
        else if (t < 8.4) { const u = (t - 5.6) / 2.8, e = 1 - Math.pow(1 - u, 2.2); x = lerp(enterX, parkX + 30, e); y = roadY + Math.sin(t * 28) * 1.2 * (1 - u); }
        else if (t < 8.8) { x = parkX + 30; y = roadY; landing = -Math.sin((t - 8.4) / .4 * Math.PI) * 3; }
        else if (t < 9.5) { const u = (t - 8.8) / .7; x = lerp(parkX + 30, parkX, u); y = lerp(roadY, hr.y, io(u)) - Math.sin(Math.PI * u) * 70; }
        else { T.mode = 'home'; T.lastRun = now; T.landed = 0; out = false; }
        if (t >= 1.75 && t < 8.4 && Math.abs(x - T.lastX) > .5 && x > -w && x < 1440) {
          if (Math.random() < .55) puff(x + w * .08, ROAD - 8, 1);
        }
      }
      // wheels roll with distance travelled
      const r = 40 / RIGS.truck.w * w;
      if (out) T.wheel += (x - T.lastX) / r * 57.3;
      T.lastX = x;
      rig.set('wheelR', `rotate(${T.wheel.toFixed(1)}deg)`); rig.set('wheelF', `rotate(${T.wheel.toFixed(1)}deg)`);
      rig.set('chassis', `translateY(${(vib + landing).toFixed(2)}px)`);
      band.forEach((b, i) => {
        if (!playing) { rig.set(b, `translateY(${(landing * .6).toFixed(2)}px)`); return; }
        const beat = now / 1000 * 2.4 * Math.PI + i * 1.1, j = Math.abs(Math.sin(beat));
        const tilt = b === 'horn' ? -4 - j * 4 : b === 'bass' ? Math.sin(beat) * 3 : Math.sin(beat) * 2;
        rig.set(b, `translateY(${(-j * 4 + landing * .8).toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`);
      });
      if (playing && now > T.nextNote) { T.nextNote = now + 480 + Math.random() * 300; const bx = (out ? x : hr.x) + 272 / RIGS.truck.w * w, by = (out ? y : hr.y) + 26 / RIGS.truck.h * h; note(bx, by); }

      if (out) {
        if (rig.el.parentNode !== trav) { trav.appendChild(rig.el); trav.classList.add('on'); }
        place(trav, x, y, w);
        const onRoad = Math.abs(y - roadY) < 30;
        shadow.style.opacity = onRoad ? 1 : clamp(1 - (roadY - y) / 200, 0, 1);
        shadow.style.left = (x + 10) + 'px'; shadow.style.width = (w - 20) + 'px'; shadow.style.top = (ROAD - 12) + 'px';
      } else {
        if (rig.el.parentNode !== home) { home.appendChild(rig.el); trav.classList.remove('on'); }
        shadow.style.opacity = 0;
      }
      puffs.forEach(p => {
        if (p.life <= 0) { p.el.style.opacity = 0; return; }
        p.life -= dt / 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= .98;
        const s = (.5 + (1 - p.life) * 1.8) * p.s;
        p.el.style.opacity = (p.life * .75).toFixed(2);
        p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(2)})`;
      });
      notes.forEach(n => {
        if (n.life <= 0) { n.el.style.opacity = 0; return; }
        n.life -= dt / 1.6; n.x += n.vx * dt; n.y -= 40 * dt;
        n.el.style.opacity = Math.min(1, n.life * 2).toFixed(2);
        n.el.style.transform = `translate(${(n.x + Math.sin(n.life * 9) * 6).toFixed(1)}px,${n.y.toFixed(1)}px) rotate(${(Math.sin(n.life * 6) * 14).toFixed(1)}deg)`;
      });
    };
  }

  function init() {
    const ticks = [snake(), fox(), truck(), LongRoom.tick];
    LongRoom.init();
    const loop = now => { for (const t of ticks) { try { t(now); } catch (e) { console.error(e); } } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  return { init };
})();
