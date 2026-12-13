/* The long room wakes up.
   In Woman’s Two Best Friends she raises her rifle and fires one shot into the sky, and her
   Dalmatian whips his head round (Woman’s Two Best Friends). The bang startles
   the knitter in Count Stitches Twice & Blessings Thrice: her ball of yarn drops
   straight out of the painting onto the ledge below, rolls left, tips off onto
   the saltillo, trailing yarn. The coyote in Dress for the Party You Want hops
   down after it and bats it back, and she reels it in.
   The cowboy in Wanted… lowers his sunglasses to watch it go by, then winks
   and sends a heart her way, and her fire flares up on the plaster.
   Each of them also does a small thing of their own when you lean in. */

const LongRoom = (() => {
  const sc = document.querySelector('.long-room');
  if (!sc) return { init() {}, tick() {} };
  const stage = sc.querySelector('.stage');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const io = u => u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const FLOOR = 718, SEAT = 622, GRAV = 1500;   // stage px; the room's floor starts at 676, the banco at 620
  const LEDGE_STOP = 448;                       // stage x of the cushions' right side on the banco (room.js)
  const svgNS = 'http://www.w3.org/2000/svg';
  const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent?.appendChild(e); return e; };

  // the three paintings, in each PNG's own pixel space
  const P = {
    shooter: { id: 'r5c2', W: 549, H: 552 },
    stories: { id: 'r6c4', W: 555, H: 552 },
    wanted: { id: 'r3c2', W: 549, H: 549 },
  };
  for (const p of Object.values(P)) {
    p.nicho = sc.querySelector(`.work-hit[data-work="${p.id}"]`).parentElement;
    p.hang = p.nicho.querySelector('.hang');
  }
  const pct = (p, x, y) => `${(x / p.W * 100).toFixed(2)}% ${(y / p.H * 100).toFixed(2)}%`;
  function layer(p, src, pivot) {
    const im = el('img', 'layer', p.hang); Art.set(im, src); im.alt = ''; im.draggable = false; im.decoding = 'async';
    im.style.transformOrigin = pct(p, ...pivot);
    return im;
  }
  // painting point -> stage point, plus stage px per painting px
  function at(p, x, y) { const r = Scene.stageRect(sc, p.hang); return [r.x + x / p.W * r.w, r.y + y / p.H * r.h, r.w / p.W]; }
  function smooth(pts) {
    const f = q => q[0].toFixed(1) + ' ' + q[1].toFixed(1);
    let d = 'M' + f(pts[0]);
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
    }
    return d;
  }
  const hour = () => document.documentElement.dataset.hour;

  /* ---------- Woman’s Two Best Friends: the Dalmatian and the rifle ---------- */
  // Two cut-outs over plate22-empty.png: his head (turns on its neck) and her
  // rifle with the hand that holds it (swings up from that hand).
  const dog = layer(P.shooter, 'art/cut/plate22-dog.png', [392, 408]);
  const rifle = layer(P.shooter, 'art/cut/plate22-rifle.png', [104, 514]);
  const GRIP = [104, 514], MUZZLE = [357, 463], AIM = -32, LIFT = [10, -16];
  const flash = el('div', 'flash', stage);
  flash.innerHTML = '<svg viewBox="-23 -23 46 46" aria-hidden="true"><path d="M0 -22 L4 -7 L19 -13 L8 -1 L22 6 L5 5 L3 21 L-3 7 L-17 14 L-7 1 L-21 -8 L-5 -5Z" fill="#FFCF5C"/><path d="M0 -11 L3 -3 L10 -6 L4 1 L10 7 L1 4 L-2 11 L-3 3 L-9 5 L-4 -1 L-10 -6 L-2 -3Z" fill="#FFF8E0"/></svg>';
  const smoke = Array.from({ length: 5 }, () => ({ el: el('div', 'smoke', stage), life: 0 }));
  const G = { t0: -1e9, fired: true, flash: -1e9, head: 0, headV: 0, look: 0 };
  const RAISE = 480, FIRE = 560, LOWER = 1300, DONE = 1900;
  function shoot() {
    const now = performance.now();
    if (now - G.t0 < DONE + 300) return;
    G.t0 = now; G.fired = false;
  }
  const turnHead = (ms = 1500) => { G.look = performance.now() + ms; };
  // where the muzzle is, in painting px, for a given aim
  function muzzleAt(a, lx, ly) {
    const r = a * Math.PI / 180, dx = MUZZLE[0] - GRIP[0], dy = MUZZLE[1] - GRIP[1];
    return [GRIP[0] + dx * Math.cos(r) - dy * Math.sin(r) + lx, GRIP[1] + dx * Math.sin(r) + dy * Math.cos(r) + ly];
  }

  /* ---------- Plate 29: fire, shooting star, yarn ---------- */
  const fire = layer(P.stories, 'art/cut/stories-fire.png', [402, 428]);
  const firelight = el('div', 'firelight', P.stories.hang);
  el('div', 'meteor', P.stories.hang);
  const F = { flare: 0 };
  const flare = a => { F.flare = Math.min(1.2, F.flare + a); };

  const strandSvg = document.createElementNS(svgNS, 'svg');
  strandSvg.setAttribute('class', 'strand'); strandSvg.setAttribute('aria-hidden', 'true');
  const strand = document.createElementNS(svgNS, 'path'); strandSvg.appendChild(strand); stage.appendChild(strandSvg);
  const yarn = el('img', 'yarn', stage); Art.set(yarn, 'art/cut/stories-yarn.png'); yarn.alt = '';
  // where the ball sits in the painting (crop box and centre) and where its yarn leaves the canvas
  const BALL = { x: 80, y: 386, w: 73, h: 71, cx: 116, cy: 421 }, ANCHOR = [150, 447];
  const Y = { mode: 'home', x: 0, y: 0, vx: 0, vy: 0, rot: 0, still: 0, t0: 0, hopFrom: null };
  function dropYarn() {
    if (Y.mode !== 'home') return;
    const [x, y] = at(P.stories, BALL.cx, BALL.cy);
    Object.assign(Y, { mode: 'loose', x, y, vx: 0, vy: 30, still: 0, t0: performance.now(), batted: false, on: 'ledge', landed: false });
    flare(.5); Sound.crackle();
  }

  /* ---------- Plate 12: the sunglasses ---------- */
  // His near eye sits right under his red brow (whose lower edge runs at
  // about y 229–233 across the eye in wanted-empty.png), at 87.5% of the size
  // it was first drawn. Everything is in painting px, centred on EYE.
  const EYE = [267, 240];
  const eye = document.createElementNS(svgNS, 'svg');
  eye.setAttribute('class', 'layer eye'); eye.setAttribute('viewBox', `0 0 ${P.wanted.W} ${P.wanted.H}`); eye.setAttribute('aria-hidden', 'true');
  eye.innerHTML = `<defs><clipPath id="eye-clip"><path d="M249.5 240.9 Q266.1 230.4 284.5 239.1 Q267.9 247.9 249.5 240.9Z"/></clipPath></defs>
    <g class="eye-lid" style="transform-origin:267px 240px">
      <path d="M249.5 240.9 Q266.1 230.4 284.5 239.1 Q267.9 247.9 249.5 240.9Z" fill="#F4E6CF"/>
      <g clip-path="url(#eye-clip)"><g class="eye-iris"><ellipse cx="267" cy="240" rx="5.25" ry="5.6" fill="#16110E"/><circle cx="268.75" cy="237.9" r="1.2" fill="#F4E6CF"/></g></g>
      <path d="M247.75 241.3 Q266.1 228.2 286.25 238.7" fill="none" stroke="#16110E" stroke-width="3" stroke-linecap="round"/>
    </g>
    <g transform="translate(322 243) scale(.86) translate(-267 -240)">
      <path d="M249.5 240.9 Q266.1 230.4 284.5 239.1 Q267.9 247.9 249.5 240.9Z" fill="#E6D4B8"/>
      <g clip-path="url(#eye-clip)"><g class="eye-iris"><ellipse cx="267" cy="240" rx="5.25" ry="5.6" fill="#16110E"/><circle cx="268.75" cy="237.9" r="1.2" fill="#F4E6CF"/></g></g>
      <path d="M247.75 241.3 Q266.1 228.2 286.25 238.7" fill="none" stroke="#16110E" stroke-width="3" stroke-linecap="round"/>
    </g>`;
  P.wanted.hang.appendChild(eye);
  // the near eye winks; both irises follow what he's watching
  const lid = eye.querySelector('.eye-lid'), irises = eye.querySelectorAll('.eye-iris');
  const glasses = layer(P.wanted, 'art/cut/wanted-glasses.png', [300, 250]);
  const C = { peek: 0, until: 0, wink: -1e9, lx: 0, ly: 0 };
  const hearts = Array.from({ length: 4 }, () => {
    const h = el('div', 'heart', stage);
    h.innerHTML = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 C5 15 1 11.5 1 7 C1 3.5 3.6 1 6.8 1 C9 1 10.9 2.3 12 4.2 C13.1 2.3 15 1 17.2 1 C20.4 1 23 3.5 23 7 C23 11.5 19 15 12 21Z"/></svg>';
    return { el: h, life: 0 };
  });
  function charm() {
    const now = performance.now();
    C.until = Math.max(C.until, now + 2600);
    C.wink = now + 650;
    setTimeout(() => {
      const h = hearts.find(q => !q.life); if (!h) return;
      Object.assign(h, { life: 1, t0: performance.now() });
      Sound.pop();
    }, 900);
  }

  /* ---------- the whole room at once ---------- */
  const R = { on: false, last: -1e9, ran: 0, visible: false };
  new IntersectionObserver(es => es.forEach(e => { R.visible = e.isIntersecting; }), { threshold: .35 }).observe(sc);
  function ruckus() {
    if (R.on || Y.mode !== 'home') return;
    R.on = true; R.ran++;
    shoot();
    setTimeout(dropYarn, 650);   // the shot goes off at 560ms; the yarn drops just after it
  }

  // leaning in: each one has a small thing of their own
  const cool = {};
  const once = (k, ms, fn) => { const now = performance.now(); if ((cool[k] || 0) > now) return; cool[k] = now + ms; fn(); };
  P.shooter.nicho.addEventListener('pointerenter', () => once('shooter', 1800, () => turnHead(1300)));
  P.stories.nicho.addEventListener('pointerenter', () => once('stories', 2200, () => { flare(.8); Sound.crackle(); }));
  P.wanted.nicho.addEventListener('pointerenter', () => once('wanted', 4200, charm));
  P.wanted.nicho.addEventListener('pointerleave', () => { C.hover = false; });
  P.wanted.nicho.addEventListener('pointerenter', () => { C.hover = true; });

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;

    // ----- Woman’s Two Best Friends: raise, fire once, recoil, lower
    const g = now - G.t0;
    let aim = 0, lx = 0, ly = 0;
    if (!reduce && g < DONE) {
      const up = g < RAISE ? io(g / RAISE) : g < LOWER ? 1 : 1 - io((g - LOWER) / (DONE - LOWER));
      aim = AIM * up; lx = LIFT[0] * up; ly = LIFT[1] * up;
      const k = g >= FIRE ? Math.exp(-(g - FIRE) / 70) * Math.min(1, (g - FIRE) / 25) : 0;   // recoil
      aim -= 5 * k; lx -= 7 * k; ly += 4 * k;
    }
    if (!G.fired && g >= FIRE) {
      G.fired = true; G.flash = now; turnHead(1600); Sound.bang();
      if (!reduce) {
        const [mx, my] = at(P.shooter, ...muzzleAt(AIM, ...LIFT));
        let n = 0;
        for (const p of smoke) if (!p.life && n < 3) Object.assign(p, { life: 1, x: mx + n * 4, y: my - n * 5, vx: 10 + Math.random() * 14, vy: -26 - Math.random() * 14, s: .5 + n * .15 }), n++;
      }
    }
    rifle.style.transform = aim || lx || ly ? `translate(${(lx / P.shooter.W * 100).toFixed(2)}%,${(ly / P.shooter.H * 100).toFixed(2)}%) rotate(${aim.toFixed(2)}deg)` : '';
    const fl = (now - G.flash) / 130;
    if (fl >= 0 && fl < 1 && !reduce) {
      const [fx, fy] = at(P.shooter, ...muzzleAt(aim, lx, ly)), r = (AIM - 11) * Math.PI / 180;
      flash.style.opacity = (fl < .45 ? 1 : 1 - (fl - .45) / .55).toFixed(2);
      flash.style.transform = `translate(${(fx + Math.cos(r) * 12).toFixed(1)}px,${(fy + Math.sin(r) * 12).toFixed(1)}px) rotate(${(fl * 40).toFixed(0)}deg) scale(${(.6 + fl * .7).toFixed(2)})`;
    } else flash.style.opacity = 0;
    for (const p of smoke) {
      if (!p.life) continue;
      p.life = Math.max(0, p.life - dt / 1.9); p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - .5 * dt;
      p.el.style.opacity = (Math.min(1, (1 - p.life) * 8) * p.life * .85).toFixed(2);
      p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${(p.s + (1 - p.life) * 1.6).toFixed(2)})`;
      if (!p.life) p.el.style.opacity = 0;
    }
    // the Dalmatian: a quick turn up toward the sound, a small settle, then back
    const want = now < G.look ? -11 : Math.sin(now / 1700) * 1.2;
    G.headV += ((want - G.head) * 95 - G.headV * 11) * dt; G.head += G.headV * dt;
    dog.style.transform = reduce ? '' : `rotate(${G.head.toFixed(2)}deg)`;

    // ----- fire
    F.flare *= Math.exp(-dt * 1.3);
    const n1 = Math.sin(now / 90) * .5 + Math.sin(now / 37 + 1) * .3 + Math.sin(now / 213) * .2;
    const n2 = Math.sin(now / 71 + 2) * .6 + Math.sin(now / 151) * .4;
    fire.style.transform = `skewX(${(n2 * 3 + F.flare * n1 * 4).toFixed(2)}deg) scale(${(1.01 + n2 * .015 + F.flare * .12).toFixed(3)},${(1.04 + n1 * .045 + F.flare * .34).toFixed(3)})`;
    const base = { noon: .3, dusk: .6 }[hour()] ?? .5;
    firelight.style.opacity = clamp(base * (.86 + n1 * .14) + F.flare * .55, 0, 1).toFixed(2);

    // ----- yarn
    const [hx, hy, k] = at(P.stories, BALL.x, BALL.y);
    const r0 = BALL.w * k / 2, R1 = r0 * 1.25, floorY = FLOOR - R1;
    const [hcx, hcy] = at(P.stories, BALL.cx, BALL.cy);
    let size = r0, show = Y.mode !== 'home';
    if (Y.mode === 'loose') {
      Y.vy += GRAV * dt; Y.x += Y.vx * dt; Y.y += Y.vy * dt;
      const grow = clamp((Y.y - hcy) / (floorY - hcy), 0, 1); size = lerp(r0, R1, grow);
      // it lands on the ledge under the painting (the banco), then on the floor
      const groundY = Y.on === 'ledge' ? SEAT - size : floorY;
      if (Y.y >= groundY) {
        Y.y = groundY;
        if (Y.vy > 90) {
          Sound.boing(Math.min(1, Y.vy / 600)); Y.vy = -Y.vy * (Y.on === 'ledge' ? .34 : .4);
          if (Y.on === 'ledge' && !Y.landed) { Y.landed = true; Y.vx = -95; }   // the first bounce kicks it off to the left
        } else Y.vy = 0;
      }
      // rolling left along the ledge it meets the cushions, and tips off the front onto the floor
      if (Y.on === 'ledge' && Y.landed && Y.x - size < LEDGE_STOP) { Y.on = 'floor'; Y.vx = -70; Y.vy = Math.min(Y.vy, -60); }
      const onFloor = Y.on === 'floor' && Y.y >= floorY - .5 && Y.vy === 0;
      const rolling = Y.y >= groundY - .5 && Y.vy === 0;
      if (rolling) { const fr = (Y.on === 'ledge' ? 18 : 95) * dt; Y.vx = Math.abs(Y.vx) <= fr ? 0 : Y.vx - Math.sign(Y.vx) * fr; }
      if (Y.on === 'ledge' && Y.landed && rolling && Y.vx === 0) { Y.on = 'floor'; Y.vx = -60; }   // never left sitting on the ledge
      if (Y.x > 1400) { Y.x = 1400; Y.vx = -Math.abs(Y.vx) * .4; }
      Y.rot += Y.vx * dt / size * 57.3;
      Y.still = onFloor && Y.vx === 0 ? Y.still + dt : 0;
      // the coyote (Dress for the Party You Want) comes down to play with it
      if (!Y.batted && !reduce) {
        Room.chase = Y.x + 50;
        if (Room.foxX != null && onFloor && Math.abs(Room.foxX - (Y.x + 50)) < 12 && Math.abs(Y.vx) < 40) {
          Y.batted = true; Room.chase = null; Y.vx = -175; Y.vy = -280; Y.still = 0; Sound.boing(.7);
        }
      } else Room.chase = null;
      // then she reels it back in
      if ((Y.batted && Y.still > .9) || Y.still > 5.5) { Y.mode = 'reel'; Room.chase = null; }
    } else if (Y.mode === 'reel') {
      size = R1;
      const tx = hcx + 30, d = tx - Y.x, step = Math.sign(d) * Math.min(Math.abs(d), 170 * dt);
      Y.x += step; Y.y = floorY; Y.rot += step / size * 57.3;
      if (Math.abs(d) < 1) { Y.mode = 'hop'; Y.t0 = now; Y.hopFrom = [Y.x, Y.y]; }
    } else if (Y.mode === 'hop') {
      const v = clamp((now - Y.t0) / 650, 0, 1), e = io(v);
      Y.x = lerp(Y.hopFrom[0], hcx, e); Y.y = lerp(Y.hopFrom[1], hcy, e) - Math.sin(Math.PI * v) * 70;
      Y.rot = lerp(Y.rot, Math.round(Y.rot / 360) * 360, e * .3);
      size = lerp(R1, r0, e);
      if (v >= 1) {
        Y.mode = 'home'; Y.rot = 0; show = false;
        if (R.on) { R.on = false; R.last = now; setTimeout(charm, 450); }
      }
    }
    if (Y.mode === 'home') {
      yarn.style.width = (BALL.w * k).toFixed(1) + 'px';
      yarn.style.transform = `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px)`;
      strand.setAttribute('d', '');
    } else {
      const sz = size / r0;
      yarn.style.width = (BALL.w * k).toFixed(1) + 'px';
      yarn.style.transform = `translate(${(Y.x - (BALL.cx - BALL.x) * k).toFixed(1)}px,${(Y.y - (BALL.cy - BALL.y) * k).toFixed(1)}px) rotate(${Y.rot.toFixed(1)}deg) scale(${sz.toFixed(3)})`;
      yarn.style.transformOrigin = `${((BALL.cx - BALL.x) / BALL.w * 100).toFixed(1)}% ${((BALL.cy - BALL.y) / BALL.h * 100).toFixed(1)}%`;
      // the strand leaves the canvas sideways and runs down the nicho wall left of
      // the painting, so it never crosses the title under it
      const [ax, ay] = at(P.stories, ...ANCHOR), dx = at(P.stories, 0, 0)[0] - 33, end = [Y.x, Y.y + size * .55];
      let pts;
      if (Y.y < SEAT - 6) pts = [[ax, ay], [(ax + end[0]) / 2, Math.max(ay, end[1]) + 26], end];
      else if (Y.x < dx + 40) pts = [[ax, ay], [dx, ay + 18], [dx + 2, SEAT], end];
      else pts = [[ax, ay], [dx, ay + 18], [dx + 1, SEAT + 1], [dx + 10, SEAT + 24], [dx + 22, FLOOR - 3], [(dx + 22 + end[0]) / 2, FLOOR - 1], end];
      strand.setAttribute('d', smooth(pts));
    }
    yarn.classList.toggle('out', show);

    // ----- the cowboy
    const loose = Y.mode !== 'home';
    const wantPeek = (C.hover || now < C.until || (loose && Y.mode !== 'hop')) ? 1 : 0;
    C.peek += (wantPeek - C.peek) * (wantPeek ? .14 : .08);
    glasses.style.transform = `translateY(${(C.peek * 4.2).toFixed(3)}%) rotate(${(C.peek * -1.5).toFixed(2)}deg)`;
    const [ex, ey] = at(P.wanted, ...EYE);
    let tx = ex - 200, ty = ey + 40; // toward her, by default
    if (loose) { tx = Y.x; ty = Y.y; }
    else if (Room.pointer && now - Room.pointer.t < 5000) { const [px, py] = Scene.toStage(sc, Room.pointer.x, Room.pointer.y); tx = px; ty = py; }
    C.lx += (clamp((tx - ex) / 160, -1, 1) * 5 - C.lx) * .15;
    C.ly += (clamp((ty - ey) / 160, -1, 1) * 2.4 - C.ly) * .15;
    irises.forEach(i => i.setAttribute('transform', `translate(${C.lx.toFixed(2)} ${C.ly.toFixed(2)})`));
    const w = (now - C.wink) / 320;
    lid.style.transform = w > 0 && w < 1 ? `scaleY(${(1 - .9 * Math.sin(w * Math.PI)).toFixed(3)})` : '';

    // ----- hearts: from him to her fire
    for (const h of hearts) {
      if (!h.life) continue;
      const v = (now - h.t0) / 1700;
      if (v >= 1) { h.life = 0; h.el.style.opacity = 0; flare(1); Sound.crackle(); continue; }
      // a leap: it shoots up fast (peak ~220px a third of the way along), then floats down onto her fire
      const [x0, y0] = at(P.wanted, 262, 258), [x1, y1] = at(P.stories, 402, 340), e = io(v);
      const x = lerp(x0, x1, e), y = lerp(y0, y1, e) - Math.sin(Math.PI * Math.pow(v, .62)) * 220 + Math.sin(v * 18) * 3;
      const sc2 = v < .15 ? lerp(.3, 1.15, v / .15) : lerp(1.15, .55, (v - .15) / .85);
      h.el.style.opacity = (v > .85 ? (1 - v) / .15 : 1).toFixed(2);
      h.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(Math.sin(v * 12) * 12).toFixed(1)}deg) scale(${sc2.toFixed(2)})`;
    }

    // ----- now and then the whole room goes off on its own
    if (!reduce && R.visible && !R.on && now - R.last > (R.ran ? 38000 : 3200) && now > 3200) {
      const rr = sc.getBoundingClientRect();
      if (rr.top < innerHeight * .45 && rr.bottom > innerHeight * .55) ruckus();
    }
  }

  function init() {
    document.querySelectorAll('[data-wake="room"]').forEach(b => b.addEventListener('click', () => { R.last = -1e9; ruckus(); }));
  }
  return { init, tick };
})();
