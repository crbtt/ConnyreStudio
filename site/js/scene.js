/* Scenes: stage scaling, adobe walls, vigas, farolitos, ristra, cholla, nicho titles, hour of day. */

const HOURS = {
  noon:  { ext: { base: '#D8A479', light: { az: 285, el: 56 } }, int: { base: '#E6C9A5', light: { az: 300, el: 48 } }, gnd: { base: '#B17C57', light: { az: 285, el: 56 } } },
  dusk:  { ext: { base: '#D9946A', light: { az: 345, el: 30 }, relief: 2.2 }, int: { base: '#DDB08A', light: { az: 340, el: 30 } }, gnd: { base: '#A86E4C', light: { az: 345, el: 30 } } },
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

  // a broken plaster edge: big lazy bites plus small crumbly jags
  function rag(r, cx, cy, rx, ry, jag = .03) {
    const p = [], ph = [r() * 6, r() * 6, r() * 6];
    for (let a = 0; a < 6.283; a += .07) {
      const k = .84 + Math.sin(a * 2 + ph[0]) * .07 + Math.sin(a * 5 + ph[1]) * .05 + Math.sin(a * 9 + ph[2]) * .025 + Math.sin(a * 17 + ph[0] * 3) * .012 + (r() - .5) * jag;
      p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return d(p) + 'Z';
  }

  const WALLS = {
    hero: { w: 1440, h: 900, bottom: 832, seed: 11, kind: 'ext',
      steps: [[0, 136], [820, 92], [1384, 136]],
      canales: [[1100, 92]],
      // a patch of better light on the plaster behind the copy: [cx, cy, rx, ry, strength]
      wash: [340, 440, 520, 340, .64],
      cracks: [[584, 520, -2.4, 9], [806, 520, -.7, 7], [806, 786, .5, 6], [880, 470, -2.7, 8], [1320, 470, -.4, 6], [120, 136, 1.4, 6]],
      patches: [[200, 735, 92, 52], [1385, 330, 34, 46]],
      splash: true },
    room: { w: 1440, h: 852, bottom: 676, seed: 23, kind: 'int', steps: [[0, 0]], flat: true,
      cracks: [[56, 420, 2.6, 5], [1384, 370, -.5, 5]], patches: [], splash: false },
    truck: { w: 1440, h: 820, bottom: 712, seed: 37, kind: 'ext',
      steps: [[0, 52], [720, 78], [1180, 40]],
      canales: [[930, 78]],
      wash: [1050, 370, 420, 250, .3],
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
 <filter id="soft2-${id}"><feGaussianBlur stdDeviation="1.6"/></filter>
 <filter id="hair-${id}"><feGaussianBlur stdDeviation=".45"/></filter>
 <filter id="stainf-${id}" x="-20%" y="-10%" width="140%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${W.seed + 1}"/><feDisplacementMap in="SourceGraphic" scale="16"/><feGaussianBlur stdDeviation="2.5"/></filter>
 <filter id="coat-${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2" seed="${W.seed + 2}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"/><feDiffuseLighting surfaceScale="2.2" lighting-color="#fff"><feDistantLight azimuth="285" elevation="50"/></feDiffuseLighting><feComponentTransfer><feFuncR type="linear" slope=".55" intercept=".5"/><feFuncG type="linear" slope=".55" intercept=".5"/><feFuncB type="linear" slope=".55" intercept=".5"/></feComponentTransfer></filter>
 <filter id="soft8-${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>
 <clipPath id="clip-${id}"><path d="${shape}"/></clipPath>
 <linearGradient id="shade-${id}" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="var(--wall-top)"/><stop offset=".35" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="var(--wall-foot)"/>
 </linearGradient>
 <linearGradient id="splash-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(74,40,20,0)"/><stop offset=".45" stop-color="rgba(74,40,20,.16)"/><stop offset="1" stop-color="rgba(60,30,14,.38)"/></linearGradient>
 <radialGradient id="wash-${id}"><stop offset="0" stop-color="rgb(255,249,238)" stop-opacity="${W.wash ? W.wash[4] : 0}"/><stop offset=".55" stop-color="rgb(255,247,234)" stop-opacity="${W.wash ? (W.wash[4] * .72).toFixed(3) : 0}"/><stop offset="1" stop-color="rgb(255,245,230)" stop-opacity="0"/></radialGradient>
 <linearGradient id="stain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(58,30,14,.55)"/><stop offset="1" stop-color="rgba(58,30,14,0)"/></linearGradient>
</defs>
<g clip-path="url(#clip-${id})">
 <rect x="-10" y="-10" width="${W.w + 20}" height="${W.h + 20}" fill="url(#pl-${id})"/>
 <rect width="${W.w}" height="${W.bottom}" fill="url(#shade-${id})"/>`;
    if (W.wash) { const [cx, cy, rx, ry] = W.wash; s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#wash-${id})"/>`; }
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
      s += `<path d="M ${cx - 16} ${cy} C ${cx - 26} ${cy + 140}, ${cx - 6} ${cy + 260}, ${cx + 2} ${cy + 330} C ${cx + 14} ${cy + 240}, ${cx + 30} ${cy + 120}, ${cx + 16} ${cy} Z" fill="url(#stain)" filter="url(#stainf-${id})" opacity=".5"/>`;
    });
    // exposed adobe where the plaster has let go. Two layers break away: the
    // finish coat (outer edge) and the rougher brown coat under it (inner edge),
    // and each casts a short shadow into the hole that moves with the sun.
    W.patches.forEach(([cx, cy, rx, ry], pi) => {
      const outer = rag(r, cx, cy, rx, ry), inner = rag(r, cx, cy, rx * .9, ry * .86, .05);
      const po = `po-${id}-${pi}`, pn = `pn-${id}-${pi}`, box = `x="${cx - rx - 12}" y="${cy - ry - 12}" width="${rx * 2 + 24}" height="${ry * 2 + 24}"`;
      const big = `M ${cx - rx * 2} ${cy - ry * 2} H ${cx + rx * 2} V ${cy + ry * 2} H ${cx - rx * 2} Z `;
      s += `<clipPath id="${po}"><path d="${outer}"/></clipPath><clipPath id="${pn}"><path d="${inner}"/></clipPath>
        <g clip-path="url(#${po})">
          <rect ${box} fill="url(#pl-${id})"/>
          <rect ${box} fill="rgba(158,104,66,.5)" style="mix-blend-mode:multiply"/>
          <rect ${box} fill="#fff" filter="url(#coat-${id})" style="mix-blend-mode:multiply"/>
          <g clip-path="url(#${pn})">
            <rect ${box} fill="url(#adobe)"/>
            <path d="${big}${inner}" fill-rule="evenodd" fill="rgba(34,15,6,.62)" filter="url(#soft2-${id})" class="lip"/>
          </g>
          <path d="${big}${outer}" fill-rule="evenodd" fill="rgba(34,15,6,.5)" filter="url(#soft2-${id})" class="lip"/>
        </g>
        <path d="${outer}" fill="none" stroke="var(--edge-hi)" stroke-width="1.1" class="patch-hi" opacity=".5" filter="url(#hair-${id})"/>`;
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
      // canales: rough-sawn board troughs poking through the parapet, seen end on
      (W.canales || []).forEach(([cx, cy]) => {
        const x = cx - 20, y = cy + 14;
        s += `<g class="canal">
          <rect x="${x}" y="${y}" width="40" height="30" rx="1.5" fill="rgba(36,16,6,.5)" filter="url(#soft-${id})" class="canal-shadow"/>
          <rect x="${x}" y="${y}" width="40" height="30" rx="1.2" fill="url(#wood)"/>
          <rect x="${x}" y="${y}" width="40" height="30" rx="1.2" fill="url(#logshade)"/>
          <path d="M ${x + 1} ${y + 30} H ${x + 39} L ${x + 36} ${y + 37} H ${x + 4} Z" fill="url(#wood)"/>
          <path d="M ${x + 1} ${y + 30} H ${x + 39} L ${x + 36} ${y + 37} H ${x + 4} Z" fill="rgba(28,12,4,.55)"/>
          <path d="M ${x + 7} ${y} V ${y + 6} Q ${x + 7} ${y + 8} ${x + 9} ${y + 8} H ${x + 31} Q ${x + 33} ${y + 8} ${x + 33} ${y + 6} V ${y} Z" fill="url(#trough)"/>
          <path d="M ${x + 7} ${y} V ${y + 30} M ${x + 33} ${y} V ${y + 30}" stroke="rgba(30,14,6,.28)" stroke-width=".6"/></g>`;
      });
    }
    s += '</svg>';
    host.innerHTML = s;
    host.style.width = W.w + 'px'; host.style.height = W.h + 'px';
    walls[id] = { host, W };
  }

  /* ---------- vigas, latillas, farolitos, ristra ---------- */
  // heavy textures that are off screen at load wait for an idle moment
  const idle = fn => (window.requestIdleCallback || (f => setTimeout(f, 1)))(fn, { timeout: 800 });
  const vigaEnds = Array.from({ length: 6 }, (_, i) => Plaster.vigaEnd(112, 40 + i * 17, [158 + i * 5, 112 + i * 3, 72 + i * 2]));

  function buildVigas(host) {
    const n = +host.dataset.vigas, r = Plaster.rng(n * 31 + 7);
    for (let i = 0; i < n; i++) {
      const v = document.createElement('div'), dia = 41 + r() * 10;
      v.className = 'viga';
      v.style.setProperty('--img', `url(${vigaEnds[(i * 5 + 2) % vigaEnds.length]})`);
      v.style.width = v.style.height = dia.toFixed(1) + 'px';
      v.style.marginTop = ((r() - .5) * 4).toFixed(1) + 'px';
      v.innerHTML = '<i></i>';
      host.appendChild(v);
    }
  }

  function buildLatillas(host) {
    idle(() => { host.style.backgroundImage = `url(${Plaster.latillas(1440, 140, 77, 160, 1.5)})`; });
  }

  function buildFarolitos(host) {
    const id = host.dataset.farolitos;
    let pts = [];
    if (id === 'hero-top') { const p = profile(WALLS.hero.steps, 0, 1440, WALLS.hero.seed); for (let x = 70; x < 1400; x += 64) { const q = p[Math.round(x / 8)]; pts.push([x, q[1] - 26]); } }
    // along the bottom edge of the ground strip, below the line its text sits on (css: .ground)
    if (id === 'hero-ground') for (let x = 40; x < 1440; x += 96) pts.push([x, 872]);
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
      <radialGradient id="chile" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#CB7458"/><stop offset=".45" style="stop-color:var(--clay)"/><stop offset="1" stop-color="#46190F"/></radialGradient>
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

  /* ---------- a tree cholla beyond the truck wall ---------- */
  // Cylindropuntia imbricata, the cholla of the Rio Grande valley: jointed arms
  // studded with tubercles, a few yellow fruits held over winter. One plant,
  // mostly hidden by the parapet. Lit from the left at noon, rimmed from the
  // right at cocktail hour; the light groups shift with --lx/--ly.
  function buildCactus(host) {
    // jointed arms as chains of points (local px; the parapet hides everything below y≈84)
    const chains = [
      [[75, 140], [74, 108], [76, 82]],                                  // trunk
      [[75, 88], [58, 74], [44, 68], [36, 52], [33, 34]],               // left arm
      [[44, 68], [27, 63], [19, 49]],
      [[76, 82], [80, 62], [78, 44], [82, 27], [80, 12]],               // centre
      [[78, 44], [95, 37], [103, 22]],
      [[76, 90], [97, 78], [113, 73], [121, 57], [123, 40]],            // right arm
      [[113, 73], [131, 69], [139, 56]],
    ];
    const widths = [17, 13, 11.5, 13.5, 11.5, 13, 11.5];
    const f = v => v.toFixed(1), segs = [];
    chains.forEach((c, ci) => c.slice(1).forEach((q, i) => segs.push([...c[i], ...q, widths[ci] * (1 - i * .03)])));
    const line = ([x, y, x2, y2, w]) => `<path d="M${f(x)} ${f(y)} L${f(x2)} ${f(y2)}" stroke-width="${f(w)}"/>`;
    // a segment slid sideways by k widths (+ is to the right of an upward joint), w times as thick
    const off = (q, k, w) => { const [x, y, x2, y2, ww] = q, L = Math.hypot(x2 - x, y2 - y), nx = -(y2 - y) / L, ny = (x2 - x) / L; return [x + nx * ww * k, y + ny * ww * k, x2 + nx * ww * k, y2 + ny * ww * k, ww * w]; };
    // tubercles in a diamond lattice down each joint, and the pale spines on them
    let bumps = '', spines = '';
    segs.forEach(([x, y, x2, y2, w]) => {
      const L = Math.hypot(x2 - x, y2 - y), ux = (x2 - x) / L, uy = (y2 - y) / L;
      for (let t = 3.5, k = 0; t < L - 2; t += 3.6, k++) for (const side of k % 2 ? [-.3, 0, .3] : [-.15, .15]) {
        const px = x + ux * t - uy * w * side, py = y + uy * t + ux * w * side;
        bumps += `<circle cx="${f(px)}" cy="${f(py)}" r="1.05"/>`;
        spines += `<path d="M${f(px)} ${f(py)} l${f(-uy * 2.4 - ux)} ${f(ux * 2.4 - uy)}"/>`;
      }
    });
    // the joints pinch a little where one segment meets the next
    const knots = chains.flatMap((c, ci) => c.slice(1, -1).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(widths[ci] * .5)}"/>`)).join('');
    const fruit = [[33, 33], [103, 21], [139, 55], [80, 11]].map(([x, y]) => `<ellipse cx="${f(x + 1)}" cy="${f(y - 5)}" rx="4" ry="5" fill="#C9A540"/><ellipse cx="${f(x)}" cy="${f(y - 6.5)}" rx="1.5" ry="1.8" fill="#EAD27C"/>`).join('');
    host.innerHTML = `<svg viewBox="0 0 150 140" width="150" height="140" aria-hidden="true"><g class="body" fill="none" stroke-linecap="round">
      <g stroke="#5D7445">${segs.map(q => line(q)).join('')}</g>
      <g fill="#3E5231" opacity=".35">${knots}</g>
      <g class="lit-noon" style="transform:translate(calc(var(--lx) * -.1), calc(var(--ly) * -.03))">
        <g stroke="#3D5130" opacity=".7">${segs.map(q => line(off(q, .22, .42))).join('')}</g>
        <g stroke="#A9BA7E" opacity=".75">${segs.map(q => line(off(q, -.2, .3))).join('')}</g></g>
      <g class="lit-dusk" style="transform:translate(calc(var(--lx) * -.03), 0)">
        <g stroke="#34452A" opacity=".75">${segs.map(q => line(off(q, -.22, .46))).join('')}</g>
        <g stroke="#C8996A" opacity=".6">${segs.map(q => line(off(q, .24, .26))).join('')}</g></g>
      <g fill="#2C3A21" opacity=".55">${bumps}</g>
      <g stroke="#EFE6CC" stroke-width=".7" opacity=".7">${spines}</g>
      ${fruit}</g>
      <g class="rim" fill="none" stroke="#FFB874" stroke-linecap="round" opacity=".85">${segs.map(q => line(off(q, .46, 1.4 / q[4]))).join('')}</g></svg>`;
  }

  /* ---------- nicho titles ---------- */
  // Each painting in a nicho gets its title (from TITLES in data.js) just under it.
  // In the long room it's a flex sibling, so painting and title centre as one block.
  function buildTitles() {
    document.querySelectorAll('.nicho > .work-hit[data-work]').forEach(hit => {
      const w = WORK[hit.dataset.work], nicho = hit.parentElement, hang = nicho.querySelector('.hang');
      if (!w || !hang || nicho.querySelector('.niche-title')) return;
      const t = document.createElement('p');
      t.className = 'niche-title'; t.setAttribute('aria-hidden', 'true'); t.textContent = w.title;
      if (nicho.closest('.room-nichos')) hang.after(t); else hang.appendChild(t);
    });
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
      Plaster.tile('int-' + h, { ...H.int, seed: 9, relief: 1.15, coarse: .006, mottle: .3, straw: 150, pebbles: 30 }),
      Plaster.tile('gnd-' + h, { ...H.gnd, seed: 15, relief: 5, coarse: .03, fine: .22, straw: 120, pebbles: 1400, strawColor: 'rgba(200,170,130,' }),
    ]);
    if (hour !== h) return;
    // exposed brick, lit by the same sun and shifted by the same colour as the plaster
    const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), n0 = hex(HOURS.noon.ext.base);
    idle(() => {
      if (hour !== h) return;
      const brick = Plaster.adobeBricks({ light: H.ext.light, tint: hex(H.ext.base).map((v, i) => v / n0[i]), S: 1.5 });
      document.getElementById('adobe-img')?.setAttribute('href', brick.url);
    });
    const root = document.documentElement.style;
    root.setProperty('--pl-ext', `url(${ext})`);
    root.setProperty('--pl-int', `url(${int})`);
    root.setProperty('--pl-gnd', `url(${gnd})`);
    Object.values(walls).forEach(({ host, W }) => host.querySelector('.pl-img').setAttribute('href', W.kind === 'int' ? int : ext));
    document.documentElement.classList.add('ready');
  }

  function defaultHour() {
    // there used to be a third setting, 'night' (Porch light); anyone who chose it gets dusk
    let saved = localStorage.getItem('connyre-hour');
    if (saved === 'night') { saved = 'dusk'; localStorage.setItem('connyre-hour', saved); }
    if (saved && HOURS[saved]) return saved;
    const t = new Date().getHours() + new Date().getMinutes() / 60;
    return t >= 6 && t < 16.5 ? 'noon' : 'dusk';
  }

  function init() {
    // shared defs: board grain for canales, the canal trough, exposed adobe brick
    const defs = document.createElement('div');
    defs.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
      <pattern id="wood" patternUnits="userSpaceOnUse" width="160" height="60"><image href="${Plaster.woodGrain(160, 60, 3, [132, 96, 66])}" width="160" height="60"/></pattern>
      <pattern id="adobe" patternUnits="userSpaceOnUse" width="516" height="240"><image id="adobe-img" width="516" height="240" preserveAspectRatio="none"/></pattern>
      <linearGradient id="trough" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(18,8,3,.92)"/><stop offset=".7" stop-color="rgba(40,20,9,.82)"/><stop offset="1" stop-color="rgba(70,40,20,.7)"/></linearGradient>
      <linearGradient id="logshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,235,200,.25)"/><stop offset=".4" stop-color="rgba(0,0,0,0)"/><stop offset="1" stop-color="rgba(30,14,5,.55)"/></linearGradient></defs></svg>`;
    document.body.appendChild(defs.firstChild);
    document.querySelectorAll('[data-wall]').forEach(buildWall);
    document.querySelectorAll('[data-vigas]').forEach(buildVigas);
    document.querySelectorAll('.latillas').forEach(buildLatillas);
    document.querySelectorAll('[data-farolitos]').forEach(buildFarolitos);
    document.querySelectorAll('.ristra').forEach(buildRistra);
    document.querySelectorAll('[data-cactus]').forEach(buildCactus);
    buildTitles();
    const beam = document.querySelector('.ceiling');
    if (beam) idle(() => beam.style.setProperty('--beam', `url(${Plaster.woodGrain(1440, 60, 8, [128, 86, 52])})`));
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
