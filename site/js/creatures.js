/* The residents.
   Snake in the Glass: watches your cursor, flicks his tongue, rattles when you
   lean in, and takes his drink down to the sunny window sill.
   Plate 14: watches you from the nicho, hops down and trots along the saltillo
   after your cursor (or your scroll), hat bobbing, tail going.
   Don’t Tell Mom We Took Her Truck: the band plays when you come close; take
   the truck and it rolls out of the painting, down to the road and away. */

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
  function snake() {
    const sc = document.querySelector('.hero'), home = document.getElementById('snake-home'), trav = document.getElementById('snake-trav');
    const nicho = sc.querySelector('.nicho'), sill = sc.querySelector('.sill');
    const rig = new Rig(home, RIGS.snake); home.classList.add('home'); vis.observe(sc);
    const st = { mode: 'home', t0: 0, head: 0, nextFlick: 1500, flick: -1, rattle: 0, lastRun: -1e9, ran: 0, from: null, to: null };
    const W2H = RIGS.snake.h / RIGS.snake.w;

    function sillSpot() {
      const s = Scene.stageRect(sc, sill), w = 138, h = w * W2H;
      return { x: s.x + s.w / 2 - w * .55, y: s.y + 4 - h * .93, w };
    }
    function start() {
      if (st.mode !== 'home') return;
      st.from = Scene.stageRect(sc, home); st.to = sillSpot();
      st.mode = 'out'; st.t0 = performance.now(); st.ran++;
      Sound.rattle(.6);
    }
    function tick(now) {
      const t = (now - st.t0) / 1000;
      // tongue: painted extended; a flick retracts and shoots it out again
      if (now > st.nextFlick && st.flick < 0) { st.flick = now; st.nextFlick = now + 1800 + Math.random() * 3200 * (st.mode === 'bask' ? 1.6 : 1); }
      let tongue = 'none';
      if (st.flick >= 0) {
        const u = (now - st.flick) / 420;
        if (u >= 1) st.flick = -1;
        else { const s = 1 - .85 * Math.pow(Math.sin(u * Math.PI * 2), 2); tongue = `scaleX(${s.toFixed(3)}) rotate(${(Math.sin(u * 40) * 6).toFixed(2)}deg)`; }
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
        rig.set('body', '');
        // he goes for a stroll on his own now and then
        if (!reduce && visible.get(sc) && now - st.lastRun > (st.ran ? 26000 : 2600) && now > 2600) start();
        return;
      }
      const { from: A, to: B } = st;
      const cA = [A.x + A.w / 2, A.y + A.w * W2H / 2], cB = [B.x + B.w / 2, B.y + B.w * W2H / 2];
      const P1 = [cA[0] - 120, cA[1] + 40], P2 = [cB[0] + 220, cB[1] - 200];
      const bez = (u) => { const v = 1 - u; return [0, 1].map(i => v * v * v * cA[i] + 3 * v * v * u * P1[i] + 3 * v * u * u * P2[i] + u * u * u * cB[i]); };
      let u = 0, wig = 0, out = true;
      if (st.mode === 'out') {
        if (t < .7) u = 0;
        else if (t < 3.6) { u = io((t - .7) / 2.9); wig = Math.sin(t * 9) * 9 * (1 - u * .6); }
        else { st.mode = 'bask'; st.t0 = now; u = 1; }
      } else if (st.mode === 'bask') {
        u = 1;
        if (t > 7.5) { st.mode = 'back'; st.t0 = now; }
      } else if (st.mode === 'back') {
        if (t < 2.9) { u = 1 - io(t / 2.9); wig = Math.sin(t * 9) * 9 * (1 - (1 - u) * .6); }
        else { st.mode = 'home'; st.lastRun = now; out = false; }
      }
      if (!out || (st.mode === 'out' && t < .7)) {
        trav.classList.remove('on'); if (rig.el.parentNode !== home) home.appendChild(rig.el);
        rig.set('head', `rotate(${(st.head += (want - 10 * (st.mode === 'out' ? t / .7 : 0) - st.head) * .12).toFixed(2)}deg)`);
        return;
      }
      if (rig.el.parentNode !== trav) { trav.appendChild(rig.el); trav.classList.add('on'); }
      const [cx, cy] = bez(u), w = lerp(A.w, B.w, io(u));
      place(trav, cx - w / 2, cy - w * W2H / 2, w);
      trav.style.transform = `rotate(${wig.toFixed(2)}deg)`;
      if (st.mode === 'bask') {
        // basking: slow breaths, head resting toward the sun, a lazy look at you
        const breathe = Math.sin(t * 1.4) * .012;
        rig.set('body', `scale(${1 + breathe},${1 - breathe})`);
        rig.set('head', `rotate(${(st.head += ((want * .5) - 6 + Math.sin(t * .7) * 2 - st.head) * .05).toFixed(2)}deg)`);
      } else rig.set('head', `rotate(${(st.head += (-wig * .8 - st.head) * .3).toFixed(2)}deg)`);
    }
    document.querySelectorAll('[data-wake="snake"]').forEach(b => b.addEventListener('click', start));
    return tick;
  }

  /* ===================== PLATE 14 ===================== */
  function fox() {
    const sc = document.querySelector('.long-room'), home = document.getElementById('fox-home'), trav = document.getElementById('fox-trav');
    const stage = sc.querySelector('.stage');
    const shadow = document.createElement('div'); shadow.className = 'fox-shadow'; stage.appendChild(shadow);
    const rig = new Rig(home, RIGS.fox); home.classList.add('home'); vis.observe(sc);
    const W2H = RIGS.fox.h / RIGS.fox.w, FLOOR = 818;
    const f = { mode: 'home', x: 0, dir: -1, dist: 0, hop: 0, hopT: 0, head: 0, hat: 0, hatV: 0, lastIn: 0, twitch: 3000 };
    let roomPtr = false;
    sc.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') roomPtr = true; });
    sc.addEventListener('pointerleave', () => { roomPtr = false; f.lastIn = performance.now(); });
    const scroller = sc.querySelector('.stage-wrap');

    function target(H) {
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
    return function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const hr = Scene.stageRect(sc, home), H = hr.x + hr.w / 2, w = hr.w, h = w * W2H;
      // idle twitches: hat flick, ear wiggle
      if (now > f.twitch) { f.hatV += (Math.random() < .5 ? -1 : 1) * 60; f.twitch = now + 2500 + Math.random() * 4000; }
      f.hatV += (-f.hat * 90 - f.hatV * 9) * dt; f.hat += f.hatV * dt;

      let want = 0;
      if (ptr.t && now - ptr.t < 6000) { const a = lookAngle(rig, 112, 200); want = clamp((a > 90 || a < -90 ? (180 - Math.abs(a)) * Math.sign(-a) : -a) * -.12, -9, 9); }

      let tx = reduce ? null : target(H);
      if (tx == null) tx = f.mode === 'home' ? H : H + f.x;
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
          else { f.mode = 'home'; trav.classList.remove('on'); home.appendChild(rig.el); shadow.style.opacity = 0; rig.set('body', ''); trav.style.transform = ''; return; }
        }
      } else {
        const d = tx - (H + f.x), step = Math.sign(d) * Math.min(Math.abs(d), 300 * dt);
        f.x += step; moving = Math.abs(step) > .3;
        if (moving) { f.dir = Math.sign(step); f.dist += Math.abs(step); }
        bob = moving ? -Math.abs(Math.sin(f.dist / 20)) * 9 : 0;
        rot = moving ? Math.sin(f.dist / 20) * 2.5 : 0;
        if (!moving && Math.abs(tx - H) < 4 && Math.abs(f.x) < 4) { f.mode = 'hopIn'; f.hopT = now; f.x = 0; }
      }
      const cx = H + f.x;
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
    const ticks = [snake(), fox(), truck()];
    const loop = now => { for (const t of ticks) { try { t(now); } catch (e) { console.error(e); } } requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  return { init };
})();
