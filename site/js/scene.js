/* Scenes: stage scaling, adobe walls, vigas, farolitos, ristra, hour of day. */

const HOURS = {
  noon:  { ext: { base: '#D8A479', light: { az: 285, el: 56 } }, int: { base: '#E6C9A5', light: { az: 300, el: 48 } }, gnd: { base: '#B17C57', light: { az: 285, el: 56 } } },
  dusk:  { ext: { base: '#D9946A', light: { az: 345, el: 30 }, relief: 2.2 }, int: { base: '#DDB08A', light: { az: 340, el: 30 } }, gnd: { base: '#A86E4C', light: { az: 345, el: 30 } } },
  night: { ext: { base: '#857069', light: { az: 90,  el: 30 }, relief: 2.4 }, int: { base: '#9A7458', light: { az: 70,  el: 30 } }, gnd: { base: '#5A4E52', light: { az: 90,  el: 22 } } },
};

const Scene = (() => {
  const mqMobile = matchMedia('(max-width: 760px)');
  const scenes = [...document.querySelectorAll('.scene')];
  const walls = {};

  /* ---------- stage scaling ---------- */
  function fit() {
    scenes.forEach(sc => {
      const W = +sc.dataset.w, H = +sc.dataset.h, wrap = sc.querySelector('.stage-wrap'), stage = sc.querySelector('.stage');
      const vw = sc.clientWidth;
      let k = vw / W, x = 0, scroll = false;
      if (mqMobile.matches) {
        if (sc.dataset.cropMobile) { const c = +sc.dataset.cropMobile; k = vw / (W - c); x = -c * k; }
        if (sc.dataset.cropMobileX) { k = vw / +sc.dataset.cropMobileW; x = -(+sc.dataset.cropMobileX) * k; }
        if (sc.dataset.scrollMobile) { k = +sc.dataset.scrollMobile; scroll = true; }
      }
      sc.classList.toggle('is-scroller', scroll);
      sc.style.setProperty('--k', k);
      wrap.style.height = H * k + 'px';
      stage.style.width = W + 'px'; stage.style.height = H + 'px';
      stage.style.transform = `translate(${x}px,0) scale(${k})`;
      stage.style.marginRight = scroll ? (W * k - W) + 'px' : '';
      sc._k = k; sc._x = x;
    });
  }

  // client point -> stage coordinates
  function toStage(sc, cx, cy) {
    const r = sc.querySelector('.stage').getBoundingClientRect();
    return [(cx - r.left) / sc._k, (cy - r.top) / sc._k];
  }
  function stageRect(sc, el) {
    const s = sc.querySelector('.stage').getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: (r.left - s.left) / sc._k, y: (r.top - s.top) / sc._k, w: r.width / sc._k, h: r.height / sc._k };
  }

  /* ---------- wall geometry ---------- */
  function profile(steps, x0, x1, seed, amp = 2.6) {
    // steps: [[xStart, y], ...] piecewise heights, eased over 34px, plus melted-mud wobble
    const r = Plaster.rng(seed), ph = [r() * 6, r() * 6, r() * 6];
    const pts = [];
    for (let x = x0; x <= x1; x += 8) {
      let y = steps[0][1];
      for (let i = 1; i < steps.length; i++) {
        const [sx, sy] = steps[i], u = Math.min(1, Math.max(0, (x - sx + 17) / 34)), e = u * u * (3 - 2 * u);
        y = y + (sy - y) * e;
      }
      y += Math.sin(x * .013 + ph[0]) * amp + Math.sin(x * .041 + ph[1]) * amp * .45 + Math.sin(x * .11 + ph[2]) * amp * .18;
      pts.push([x, y]);
    }
    return pts;
  }
  const d = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');

  function crack(r, x, y, ang, len) {
    let p = [[x, y]], a = ang;
    for (let i = 0; i < len; i++) { a += (r() - .5) * .9; x += Math.cos(a) * (5 + r() * 6); y += Math.sin(a) * (5 + r() * 6); p.push([x, y]); }
    return d(p);
  }

  function blob(r, cx, cy, rx, ry) {
    const p = [];
    for (let a = 0; a < 6.283; a += .35) { const k = .78 + r() * .32; p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return d(p) + 'Z';
  }

  const WALLS = {
    hero: { w: 1440, h: 900, bottom: 832, seed: 11, kind: 'ext',
      steps: [[0, 136], [820, 92], [1384, 136]],
      canales: [[312, 136], [1100, 92]],
      cracks: [[584, 520, -2.4, 9], [806, 520, -.7, 7], [806, 786, .5, 6], [880, 470, -2.7, 8], [1320, 470, -.4, 6], [120, 136, 1.4, 6]],
      patches: [[200, 735, 92, 52], [1385, 330, 34, 46]],
      splash: true },
    room: { w: 1440, h: 1040, bottom: 776, seed: 23, kind: 'int', steps: [[0, 0]], flat: true,
      cracks: [[56, 520, 2.6, 5], [1384, 470, -.5, 5]], patches: [], splash: false },
    truck: { w: 1440, h: 820, bottom: 712, seed: 37, kind: 'ext',
      steps: [[0, 52], [720, 78], [1180, 40]],
      canales: [[930, 78]],
      cracks: [[120, 420, 2.7, 8], [640, 420, -.3, 9], [1440, 300, 3.0, 6]],
      patches: [[1330, 610, 70, 46]],
      splash: true },
  };

  function buildWall(host) {
    const id = host.dataset.wall, W = WALLS[id], r = Plaster.rng(W.seed);
    const top = W.flat ? [[0, 0], [W.w, 0]] : profile(W.steps, -8, W.w + 8, W.seed);
    const shape = d(top) + ` L ${W.w + 8} ${W.bottom} L -8 ${W.bottom} Z`;
    let s = `<svg viewBox="0 0 ${W.w} ${W.h}" width="${W.w}" height="${W.h}" aria-hidden="true">
<defs>
 <pattern id="pl-${id}" patternUnits="userSpaceOnUse" width="900" height="900"><image class="pl-img" width="900" height="900" preserveAspectRatio="none"/></pattern>
 <filter id="rough-${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${W.seed}"/><feDisplacementMap in="SourceGraphic" scale="16"/></filter>
 <filter id="soft-${id}"><feGaussianBlur stdDeviation="3"/></filter>
 <filter id="soft8-${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>
 <clipPath id="clip-${id}"><path d="${shape}"/></clipPath>
 <linearGradient id="shade-${id}" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="var(--wall-top)"/><stop offset=".35" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="var(--wall-foot)"/>
 </linearGradient>
 <linearGradient id="splash-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(74,40,20,0)"/><stop offset=".45" stop-color="rgba(74,40,20,.16)"/><stop offset="1" stop-color="rgba(60,30,14,.38)"/></linearGradient>
 <linearGradient id="stain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(58,30,14,.55)"/><stop offset="1" stop-color="rgba(58,30,14,0)"/></linearGradient>
</defs>
<g clip-path="url(#clip-${id})">
 <rect x="-10" y="-10" width="${W.w + 20}" height="${W.h + 20}" fill="url(#pl-${id})"/>
 <rect width="${W.w}" height="${W.bottom}" fill="url(#shade-${id})"/>`;
    if (W.kind === 'int') {
      // window light falling across the interior wall from the left
      s += `<rect width="${W.w}" height="${W.bottom}" fill="var(--room-light)" style="mix-blend-mode:soft-light"/>`;
    }
    // rain splash erosion band at the foot of the wall, and mud flecks
    if (W.splash) {
      s += `<rect x="-20" y="${W.bottom - 96}" width="${W.w + 40}" height="130" fill="url(#splash-${id})" filter="url(#rough-${id})"/>`;
      for (let i = 0; i < 220; i++) {
        const x = r() * W.w, y = W.bottom - Math.pow(r(), 2) * 120;
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(.6 + r() * 1.8).toFixed(1)}" fill="rgba(70,36,18,${(.15 + r() * .3).toFixed(2)})"/>`;
      }
    }
    // tannin and water streaks under the canales
    (W.canales || []).forEach(([cx, cy]) => {
      s += `<path d="M ${cx - 16} ${cy} C ${cx - 26} ${cy + 140}, ${cx - 6} ${cy + 260}, ${cx + 2} ${cy + 330} C ${cx + 14} ${cy + 240}, ${cx + 30} ${cy + 120}, ${cx + 16} ${cy} Z" fill="url(#stain)" filter="url(#rough-${id})" opacity=".55"/>`;
    });
    // exposed adobe where the plaster has let go: mud bricks, straw and all
    W.patches.forEach(([cx, cy, rx, ry], pi) => {
      const b = blob(r, cx, cy, rx, ry), pid = `patch-${id}-${pi}`;
      s += `<clipPath id="${pid}"><path d="${b}"/></clipPath><g clip-path="url(#${pid})">
        <rect x="${cx - rx - 10}" y="${cy - ry - 10}" width="${rx * 2 + 20}" height="${ry * 2 + 20}" fill="var(--mortar)"/>`;
      const bw = 64, bh = 22;
      for (let y = cy - ry - bh, row = 0; y < cy + ry + bh; y += bh + 5, row++) {
        for (let x = cx - rx - bw + (row % 2) * bw / 2; x < cx + rx + bw; x += bw + 6) {
          s += `<rect x="${(x + r() * 3).toFixed(1)}" y="${(y + r() * 2).toFixed(1)}" width="${bw - r() * 4}" height="${bh - r() * 3}" rx="3" fill="url(#pl-${id})"/>
                <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw}" height="${bh}" rx="3" fill="var(--brick)" style="mix-blend-mode:multiply"/>`;
        }
      }
      s += `<path d="${b}" fill="none" stroke="rgba(40,18,6,.55)" stroke-width="10" filter="url(#soft-${id})"/></g>
        <path d="${b}" fill="none" stroke="var(--edge-hi)" stroke-width="2.2" class="patch-hi"/>
        <path d="${b}" fill="none" stroke="rgba(50,24,10,.5)" stroke-width="1.2"/>`;
    });
    // hairline cracks running from the corners of openings
    W.cracks.forEach(([x, y, a, n]) => {
      const c = crack(r, x, y, a, n);
      s += `<path d="${c}" fill="none" stroke="var(--edge-hi)" stroke-width="1.2" transform="translate(.8,1.2)" opacity=".7"/><path d="${c}" fill="none" stroke="rgba(45,22,10,.65)" stroke-width="1.1"/>`;
    });
    s += `<rect class="wall-tint" width="${W.w}" height="${W.h}" style="fill:var(--wall-tint);mix-blend-mode:multiply"/>`;
    s += `</g>`;
    if (!W.flat) {
      // the rounded parapet edge catching the light, and its shadow side
      s += `<g clip-path="url(#clip-${id})"><path d="${d(top.map(([x, y]) => [x, y + 5]))}" fill="none" stroke="var(--edge-hi)" stroke-width="9" filter="url(#soft-${id})"/>
            <path d="${d(top.map(([x, y]) => [x, y + 20]))}" fill="none" stroke="var(--edge-lo)" stroke-width="12" filter="url(#soft8-${id})"/></g>`;
      // canales: rough-sawn wood spouts poking through the parapet
      (W.canales || []).forEach(([cx, cy]) => {
        s += `<g class="canal"><rect x="${cx - 20}" y="${cy + 14}" width="40" height="30" rx="3" fill="url(#wood)"/><rect x="${cx - 20}" y="${cy + 14}" width="40" height="30" rx="3" fill="url(#logshade)"/><rect x="${cx - 13}" y="${cy + 14}" width="26" height="6" fill="rgba(30,15,6,.6)"/></g>`;
      });
    }
    s += '</svg>';
    host.innerHTML = s;
    host.style.width = W.w + 'px'; host.style.height = W.h + 'px';
    walls[id] = { host, W };
  }

  /* ---------- vigas, latillas, farolitos, ristra ---------- */
  const vigaEnds = Array.from({ length: 5 }, (_, i) => Plaster.vigaEnd(140, 40 + i * 17, [158 + i * 6, 110 + i * 4, 70 + i * 2]));

  function buildVigas(host) {
    const n = +host.dataset.vigas;
    for (let i = 0; i < n; i++) {
      const v = document.createElement('div');
      v.className = 'viga';
      v.style.setProperty('--img', `url(${vigaEnds[i % vigaEnds.length]})`);
      v.style.setProperty('--rot', (i * 47 % 360) + 'deg');
      v.innerHTML = '<i></i>';
      host.appendChild(v);
    }
  }

  function buildLatillas(host) {
    const c = document.createElement('canvas'); c.width = 1440; c.height = 140;
    const g = c.getContext('2d'), r = Plaster.rng(77);
    g.fillStyle = '#2B1B12'; g.fillRect(0, 0, 1440, 140);
    // herringbone of peeled aspen latillas between the vigas
    const bay = 160;
    for (let b = 0; b < 1440 / bay; b++) {
      const dir = b % 2 ? 1 : -1;
      for (let i = -20; i < 40; i++) {
        const x0 = b * bay + i * 11 * dir, tone = 170 + r() * 50;
        g.save(); g.beginPath(); g.rect(b * bay, 0, bay, 140); g.clip();
        g.strokeStyle = `rgb(${tone | 0},${tone * .82 | 0},${tone * .62 | 0})`; g.lineWidth = 8 + r() * 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + dir * 140 * .55, 140); g.stroke();
        g.strokeStyle = 'rgba(255,240,215,.18)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x0 - 2, 0); g.lineTo(x0 - 2 + dir * 77, 140); g.stroke();
        g.restore();
      }
    }
    const sh = g.createLinearGradient(0, 0, 0, 140); sh.addColorStop(0, 'rgba(20,10,4,.55)'); sh.addColorStop(1, 'rgba(20,10,4,.05)');
    g.fillStyle = sh; g.fillRect(0, 0, 1440, 140);
    host.style.backgroundImage = `url(${c.toDataURL('image/jpeg', .85)})`;
  }

  function buildFarolitos(host) {
    const id = host.dataset.farolitos;
    let pts = [];
    if (id === 'hero-top') { const p = profile(WALLS.hero.steps, 0, 1440, WALLS.hero.seed); for (let x = 70; x < 1400; x += 64) { const q = p[Math.round(x / 8)]; pts.push([x, q[1] - 26]); } }
    if (id === 'hero-ground') for (let x = 40; x < 1440; x += 96) pts.push([x, 846]);
    if (id === 'truck-ground') for (let x = 700; x < 1440; x += 96) pts.push([x, 722]);
    pts.forEach(([x, y], i) => {
      const f = document.createElement('div');
      f.className = 'faro';
      f.style.left = x + 'px'; f.style.top = y + 'px';
      f.style.animationDelay = (-(i * 0.37) % 3).toFixed(2) + 's';
      host.appendChild(f);
    });
  }

  function buildRistra(host) {
    const r = Plaster.rng(5);
    let s = `<svg viewBox="-40 0 80 270" width="80" height="270"><defs>
      <radialGradient id="chile" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#E2492B"/><stop offset=".45" stop-color="#A91F14"/><stop offset="1" stop-color="#4E0B07"/></radialGradient>
      <linearGradient id="stem" x1="0" x2="1"><stop offset="0" stop-color="#6E7A3A"/><stop offset="1" stop-color="#3B4320"/></linearGradient></defs>
      <path d="M0 0 C 2 10, -2 20, 0 30" stroke="#8B7350" stroke-width="2.2" fill="none"/>`;
    const chiles = [];
    for (let y = 26; y < 250; y += 7.5) {
      const spread = 10 + Math.sin((y - 26) / 224 * Math.PI) * 14;
      for (let k = 0; k < 3; k++) {
        const a = (r() - .5) * 2, x = a * spread, rot = a * 32 + (r() - .5) * 18, len = 30 + r() * 12;
        chiles.push({ x, y: y + r() * 4, rot, len, z: r() });
      }
    }
    chiles.sort((a, b) => a.z - b.z).forEach(c => {
      s += `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) rotate(${c.rot.toFixed(1)})">
        <path d="M-4 0 C -7 ${c.len * .35}, -4 ${c.len * .8}, 1 ${c.len} C 4 ${c.len * .75}, 7 ${c.len * .3}, 4 0 Z" fill="url(#chile)"/>
        <path d="M-1 3 C -3 ${c.len * .35}, -2 ${c.len * .6}, 0 ${c.len * .75}" stroke="rgba(255,200,170,.35)" stroke-width="1.1" fill="none"/>
        <path d="M-3.5 -1 L 3.5 -1 L 2 -5 L -2 -5 Z" fill="url(#stem)"/></g>`;
    });
    s += '</svg>';
    host.innerHTML = s;
  }

  /* ---------- hour of day ---------- */
  let hour = 'noon';
  async function applyHour(h) {
    hour = h;
    document.documentElement.dataset.hour = h;
    document.querySelectorAll('[data-set-hour]').forEach(b => b.setAttribute('aria-checked', b.dataset.setHour === h));
    const H = HOURS[h];
    const [ext, int, gnd] = await Promise.all([
      Plaster.tile('ext-' + h, { relief: 3, ...H.ext, seed: 4 }),
      Plaster.tile('int-' + h, { ...H.int, seed: 9, relief: 1.8, coarse: .009, straw: 380, pebbles: 90 }),
      Plaster.tile('gnd-' + h, { ...H.gnd, seed: 15, relief: 5, coarse: .03, fine: .22, straw: 120, pebbles: 1400, strawColor: 'rgba(200,170,130,' }),
    ]);
    if (hour !== h) return;
    const root = document.documentElement.style;
    root.setProperty('--pl-ext', `url(${ext})`);
    root.setProperty('--pl-int', `url(${int})`);
    root.setProperty('--pl-gnd', `url(${gnd})`);
    Object.values(walls).forEach(({ host, W }) => host.querySelector('.pl-img').setAttribute('href', W.kind === 'int' ? int : ext));
    document.documentElement.classList.add('ready');
  }

  function defaultHour() {
    const saved = localStorage.getItem('connyre-hour');
    if (saved && HOURS[saved]) return saved;
    const t = new Date().getHours() + new Date().getMinutes() / 60;
    return t >= 6 && t < 16.5 ? 'noon' : t >= 16.5 && t < 19.5 ? 'dusk' : 'night';
  }

  function init() {
    // shared wood defs for canales
    const defs = document.createElement('div');
    defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <pattern id="wood" patternUnits="userSpaceOnUse" width="600" height="80"><image href="${Plaster.woodGrain(600, 80, 3)}" width="600" height="80"/></pattern>
      <linearGradient id="logshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,235,200,.25)"/><stop offset=".4" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(30,14,5,.55)"/></linearGradient></defs></svg>`;
    document.body.appendChild(defs.firstChild);
    document.querySelectorAll('[data-wall]').forEach(buildWall);
    document.querySelectorAll('[data-vigas]').forEach(buildVigas);
    document.querySelectorAll('.latillas').forEach(buildLatillas);
    document.querySelectorAll('[data-farolitos]').forEach(buildFarolitos);
    document.querySelectorAll('.ristra').forEach(buildRistra);
    const beam = document.querySelector('.ceiling');
    if (beam) beam.style.setProperty('--beam', `url(${Plaster.woodGrain(1440, 60, 8, [128, 86, 52])})`);
    document.querySelector('.floor')?.style.setProperty('--saltillo', `url(${Plaster.saltillo()})`);
    fit();
    addEventListener('resize', fit);
    mqMobile.addEventListener('change', fit);
    applyHour(defaultHour());
    document.querySelectorAll('[data-set-hour]').forEach(b => b.addEventListener('click', () => {
      localStorage.setItem('connyre-hour', b.dataset.setHour);
      applyHour(b.dataset.setHour);
    }));
  }

  return { init, fit, toStage, stageRect, get hour() { return hour; }, scenes };
})();
