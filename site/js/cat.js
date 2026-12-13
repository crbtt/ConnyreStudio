/* The bandit cat (Plate 3, r1c3) lives behind the truck wall's parapet.
   Every so often, when the wall is in view, he pops his head up over it, has a
   look round, and licks his paw, then ducks back down.
   His head is cut from the painting itself, in the browser: the crop is
   clipped to a loose outline, then the painting's pink ground is flooded away
   from the edges in. The flood stops at his thick black outline, so the pink
   inside his ears and on his nose stays. The paw is drawn to match.
   With reduced motion he just peeks over the wall and stays put. */

const Cat = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The coordinates below are painting px of the old 552px r1c3 file. The scan
  // (r1c3.jpg, 1000px) shows a little more canvas round the edge: FRAME is where
  // that old 552px square sits in it, so the same numbers still find his head.
  const FRAME = { x: 32.5, y: 20, s: 946.5 / 552 };
  // crop of the painting and a loose outline around his head, inside the crop
  const CROP = { x: 95, y: 55, w: 330, h: 390 };
  const OUTLINE = [[110, 60], [410, 60], [405, 200], [388, 236], [372, 288], [366, 300], [356, 320], [350, 345], [342, 445], [168, 445], [155, 345], [140, 305], [136, 265], [106, 200]];
  // stage px the head moves through: hidden behind the wall, peeking, all the way up
  const HIDE = 92, PEEK = 22, UP = 0;
  const PAW_DOWN = 0, PAW_UP = -48;
  let visible = false, t0 = -1, next = performance.now() + 1200;

  function cutHead(img, canvas) {
    const { x, y, w, h } = CROP, g = canvas.getContext('2d', { willReadFrequently: true });
    canvas.width = w; canvas.height = h;
    g.beginPath(); OUTLINE.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px - x, py - y)); g.closePath(); g.clip();
    g.drawImage(img, FRAME.x + x * FRAME.s, FRAME.y + y * FRAME.s, w * FRAME.s, h * FRAME.s, 0, 0, w, h);
    const im = g.getImageData(0, 0, w, h), d = im.data, gone = new Uint8Array(w * h), q = [];
    const pink = i => d[i] > 150 && d[i] - d[i + 1] > 50 && d[i] - d[i + 2] > 40;
    for (let p = 0; p < w * h; p++) if (d[p * 4 + 3] < 8) { gone[p] = 1; q.push(p); }
    // flood the pink ground away from the outside in
    while (q.length) {
      const p = q.pop(), px = p % w;
      for (const n of [p - 1, p + 1, p - w, p + w]) {
        if (n < 0 || n >= w * h || gone[n] || (n === p - 1 && px === 0) || (n === p + 1 && px === w - 1)) continue;
        if (pink(n * 4)) { gone[n] = 1; d[n * 4 + 3] = 0; q.push(n); }
      }
    }
    // two passes over the edge for the reddish half-tones left between pink and black
    for (let pass = 0; pass < 2; pass++) {
      const edge = [];
      for (let p = 0; p < w * h; p++) {
        if (gone[p]) continue;
        const i = p * 4, nb = gone[p - 1] || gone[p + 1] || gone[p - w] || gone[p + w];
        if (nb && d[i] > 90 && d[i] - d[i + 1] > 30) edge.push(p);
      }
      edge.forEach(p => { gone[p] = 1; d[p * 4 + 3] = 0; });
    }
    g.putImageData(im, 0, 0);
  }

  function init() {
    const stage = document.querySelector('.truck-wall .stage'); if (!stage) return;
    const cat = document.createElement('div');
    cat.className = 'cat'; cat.setAttribute('aria-hidden', 'true');
    cat.innerHTML = `<div class="cat-move"><div class="cat-face"><canvas class="cat-head"></canvas><i class="cat-tongue"></i></div></div>
      <svg class="cat-paw" viewBox="0 0 22 34"><path d="M3 36 L3.4 12 Q3.4 3 11 3 Q18.6 3 18.6 12 L19 36Z" fill="#A6A0A3" stroke="#14100E" stroke-width="2"/>
        <path d="M5 6.5 Q11 1.8 17 6.5 Q17 9.5 11 9.5 Q5 9.5 5 6.5Z" fill="#EFE5D1"/>
        <path d="M8.2 4.6 v4.4 M11.4 4 v5 M14.6 4.6 v4.4" stroke="#14100E" stroke-width="1.3" stroke-linecap="round"/>
        <path d="M3.6 18 q4 -2.4 8.6 .6 M10 25 q4 -2.2 8.8 .4 M3.4 29.5 q3.4 -1.6 6.4 .4" stroke="#14100E" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
    stage.insertBefore(cat, stage.querySelector('.wall-svg'));
    const move = cat.querySelector('.cat-move'), face = cat.querySelector('.cat-face'), tongue = cat.querySelector('.cat-tongue'), paw = cat.querySelector('.cat-paw');
    const img = new Image();
    img.onload = () => cutHead(img, cat.querySelector('.cat-head'));
    img.src = 'art/r1c3.jpg';

    if (reduce) { move.style.transform = `translateY(${PEEK}px)`; return; }

    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; }), { threshold: .3 }).observe(stage.closest('.scene'));
    const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    const back = u => { const c = 1.7; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };   // a little overshoot
    const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
    // the routine, in ms: up, look round, paw up, four licks, paw down, sit, duck
    const T = { up: 550, look: 1500, paw: 1900, lick: 3700, pawDown: 4100, sit: 4900, down: 5400 };

    function frame(now) {
      requestAnimationFrame(frame);
      if (t0 < 0) {
        if (!visible || now < next) return;
        t0 = now;
      }
      const t = now - t0;
      let y = HIDE, tilt = 0, py = PAW_DOWN, tg = 0;
      if (t < T.up) y = HIDE + (UP - HIDE) * back(t / T.up);
      else if (t < T.sit) y = UP;
      else y = UP + (HIDE - UP) * io(seg(t, T.sit, T.down));
      if (t > T.up && t < T.paw) tilt = Math.sin(seg(t, T.up, T.paw) * Math.PI * 2) * -5;   // a look left, then right
      if (t >= T.look && t < T.pawDown) {
        const up = io(seg(t, T.look, T.paw)), down = io(seg(t, T.lick, T.pawDown));
        py = PAW_DOWN + (PAW_UP - PAW_DOWN) * (up - down);
        tilt += 7 * (up - down);
        if (t > T.paw && t < T.lick) {
          const k = seg(t, T.paw, T.lick) * 4, lick = Math.max(0, Math.sin(k * Math.PI * 2));
          py += lick * 3; tilt += lick * 2.5; tg = lick;
        }
      }
      move.style.transform = `translateY(${y.toFixed(1)}px)`;
      face.style.transform = tilt ? `rotate(${tilt.toFixed(2)}deg)` : '';
      paw.style.transform = `translateY(${py.toFixed(1)}px) rotate(${(-6 * (py / PAW_UP)).toFixed(1)}deg)`;
      tongue.style.opacity = tg.toFixed(2);
      tongue.style.transform = `translateY(${(tg * 1.5).toFixed(1)}px) scaleY(${(.6 + tg * .6).toFixed(2)})`;
      if (t >= T.down) { t0 = -1; next = now + 3500 + Math.random() * 3500; }
    }
    requestAnimationFrame(frame);
  }
  // pop up now (the next time the wall is in view)
  return { init, show() { next = 0; } };
})();
