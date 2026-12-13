/* Scenes: stage scaling, adobe walls, vigas, farolitos, ristra, the truck wall's garden, nicho titles, hour of day. */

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
      patches: [[214, 774, 128, 30], [1392, 300, 24, 36]],
      splash: true },
    room: { w: 1440, h: 852, bottom: 676, seed: 23, kind: 'int', steps: [[0, 0]], flat: true,
      cracks: [[56, 420, 2.6, 5], [1384, 370, -.5, 5]], patches: [], splash: false },
    truck: { w: 1440, h: 820, bottom: 712, seed: 37, kind: 'ext',
      steps: [[0, 52], [720, 78], [1180, 40]],
      canales: [[930, 78]],
      wash: [1050, 370, 420, 250, .3],
      cracks: [[120, 420, 2.7, 8], [640, 420, -.3, 9], [1440, 300, 3.0, 6]],
      patches: [[1236, 676, 96, 22]],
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
    // along the front edge of the road, well below the line the truck's wheels run on (creatures.js ROAD = 752)
    if (id === 'truck-ground') for (let x = 700; x < 1440; x += 96) pts.push([x, 786]);
    pts.forEach(([x, y], i) => {
      const f = document.createElement('div');
      f.className = 'faro';
      f.style.left = x + 'px'; f.style.top = y + 'px';
      f.style.animationDelay = (-(i * 0.37) % 3).toFixed(2) + 's';
      host.appendChild(f);
    });
  }

  // A ristra as they hang in Chimayó and Hatch: dried red chiles tied in bunches
  // up a cord, so each one splays out from the core, tip down and out, thickest
  // in the upper third and tapering to a point. The stems are buried in the
  // bundle, so no green shows. The top is a tassel of pale raffia: a cord to
  // hang it by, a short tuft standing up, a tight wrapped neck, and below it the
  // strands flare out and spill down over the shoulders of the top chiles.
  function buildRistra(host) {
    const r = Plaster.rng(5), f = v => v.toFixed(1);
    let s = `<svg viewBox="-46 0 92 282" width="92" height="282" aria-hidden="true"><defs>
      <!-- each pod is shaded as a cylinder lit from the upper left (across its width, in its own
           frame), with shade where it tucks under the pods above and at its tip -->
      <linearGradient id="chile" x1="0" x2="1"><stop offset="0" stop-color="#6E2414"/><stop offset=".14" stop-color="#B8472E"/><stop offset=".3" stop-color="#D8694C"/><stop offset=".42" stop-color="#C2492F"/><stop offset=".68" stop-color="#8E2C19"/><stop offset=".9" stop-color="#521709"/><stop offset="1" stop-color="#6A2213"/></linearGradient>
      <linearGradient id="chile-dk" x1="0" x2="1"><stop offset="0" stop-color="#4A160B"/><stop offset=".25" stop-color="#7E2B19"/><stop offset=".45" stop-color="#6C2413"/><stop offset=".85" stop-color="#36100A"/><stop offset="1" stop-color="#42140B"/></linearGradient>
      <linearGradient id="chile-len" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E0602" stop-opacity=".55"/><stop offset=".28" stop-color="#1E0602" stop-opacity="0"/><stop offset=".78" stop-color="#1E0602" stop-opacity="0"/><stop offset="1" stop-color="#1E0602" stop-opacity=".35"/></linearGradient>
      <linearGradient id="raffia" x1="0" x2="1"><stop offset="0" stop-color="#CDBF9E"/><stop offset=".45" stop-color="#F6EFDF"/><stop offset="1" stop-color="#D8CCAF"/></linearGradient></defs>`;
    // the raffia tassel, in strands; some of the skirt falls behind the chiles, most in front
    const RAF = ['#F6F0E2', '#ECE2CB', '#FBF7EE', '#E0D3B5', '#F1E8D4', '#D8C9A8'];
    const strand = (x0, y0, ang, L, curl, wd) => {
      const a = ang * Math.PI / 180, x1 = x0 + Math.sin(a) * L, y1 = y0 + Math.cos(a) * L;
      const cx = x0 + Math.sin(a) * L * .5 + curl, cy = y0 + Math.cos(a) * L * .5;
      const c = RAF[Math.floor(r() * RAF.length)];
      return `<path d="M${f(x0)} ${f(y0)} Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}" stroke="${c}" stroke-width="${f(wd)}" fill="none" stroke-linecap="round"/>`
        + (r() < .35 ? `<path d="M${f(x1)} ${f(y1)} l${f(Math.sin(a + .5) * 2.5)} ${f(Math.cos(a + .5) * 2.5)}" stroke="${c}" stroke-width=".6" fill="none"/>` : '');
    };
    const NECK = 24, SKIRT = 31;
    let skirtBack = '', skirtFront = '', tuft = '';
    for (let i = 0; i < 26; i++) { const ang = -80 + 160 * r(); skirtBack += strand((r() - .5) * 5, SKIRT, ang, 12 + r() * 14 * (1 - Math.abs(ang) / 160), (r() - .5) * 5, 1 + r() * .8); }
    for (let i = 0; i < 84; i++) {
      // the skirt bursts out all round and down, spread evenly, the outer strands
      // shorter and lifted by the chiles under them; the longest fall over the front
      const u = (i % 21) / 10 - 1 + (r() - .5) * .08, ang = u * 96 + (r() - .5) * 10;
      const L = (15 + r() * 15) * (1 - Math.abs(u) * .3);
      skirtFront += strand(u * 4.5, SKIRT - 1 + r() * 2, ang, L, (r() - .5) * 7, .7 + r() * .9);
    }
    for (let i = 0; i < 18; i++) { const ang = 180 + (r() - .5) * 70; tuft += strand((r() - .5) * 4, NECK + 1, ang, 7 + r() * 8, (r() - .5) * 4, .8 + r() * .7); }
    // the cord it hangs by
    s += `<path d="M-2.2 ${NECK} C -6 14, -4 3, 0 1.5 C 4 3, 6 14, 2.2 ${NECK}" fill="none" stroke="#B9A57E" stroke-width="1.3"/>`;
    s += `<g>${tuft}</g><g>${skirtBack}</g>`;
    // the chiles, bunch by bunch down the cord: fat glossy pods, more down than out
    const chiles = [];
    for (let y = 36; y < 250; y += 8.2) {
      const t = (y - 36) / 214, R = 40 * (t < .22 ? .55 + .45 * t / .22 : 1 - .8 * Math.pow((t - .22) / .78, 1.3));
      for (let k = 0; k < 4; k++) {
        const side = k < 2 ? (k ? 1 : -1) : (r() - .5) * .6, th = side * (14 + r() * 44);
        const sin = Math.max(.42, Math.abs(Math.sin(th * Math.PI / 180)));
        const L = Math.min(42, Math.max(22, R / sin * (.85 + r() * .25)));
        chiles.push({ x: (r() - .5) * 6, y: y + r() * 4, th, L, w: 2.4 + L * .13, bend: (r() - .5) * L * .3, z: k === 3 ? r() * .4 : r() });
      }
    }
    chiles.sort((p, q) => p.z - q.z).forEach(c => {
      const { L, w, bend } = c, back = c.z < .3;
      const pod = `M${f(-w * .8)} 0 C ${f(-w * 1.25)} ${f(L * .2)}, ${f(-w * .8 + bend * .3)} ${f(L * .66)}, ${f(bend)} ${f(L)} C ${f(w * .7 + bend * .4)} ${f(L * .62)}, ${f(w * 1.2)} ${f(L * .22)}, ${f(w * .8)} 0 Q 0 -3 ${f(-w * .8)} 0Z`;
      s += `<g transform="translate(${f(c.x)} ${f(c.y)}) rotate(${f(c.th)})">
        <path d="${pod}" transform="translate(2.2 2.6)" fill="#2A0A04" opacity="${back ? .18 : .3}"/>
        <path d="${pod}" fill="url(#${back ? 'chile-dk' : 'chile'})"/>
        <path d="${pod}" fill="url(#chile-len)" stroke="rgba(46,12,6,.55)" stroke-width=".6"/>
        <path d="M${f(w * .1)} ${f(L * .1)} q ${f(-w * .5)} ${f(L * .25)} ${f(-w * .1 + bend * .3)} ${f(L * .55)}" fill="none" stroke="rgba(40,9,4,.5)" stroke-width=".8"/>
        <path d="M${f(w * .45)} ${f(L * .18)} q ${f(-w * .15)} ${f(L * .2)} ${f(bend * .25)} ${f(L * .38)}" fill="none" stroke="rgba(40,9,4,.35)" stroke-width=".6"/>
        ${back ? '' : `<path d="M${f(-w * .5)} ${f(L * .12)} C ${f(-w * .72)} ${f(L * .32)}, ${f(-w * .45 + bend * .2)} ${f(L * .55)}, ${f(-w * .15 + bend * .5)} ${f(L * .72)}" fill="none" stroke="rgba(255,214,190,.2)" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M${f(-w * .48)} ${f(L * .16)} C ${f(-w * .66)} ${f(L * .32)}, ${f(-w * .44 + bend * .2)} ${f(L * .48)}, ${f(-w * .3 + bend * .4)} ${f(L * .58)}" fill="none" stroke="rgba(255,236,222,.6)" stroke-width=".8" stroke-linecap="round"/>`}
        <path d="M${f(-w * .75)} .6 Q 0 ${f(2.6 + w * .1)} ${f(w * .75)} .6 Q 0 -2.4 ${f(-w * .75)} .6Z" fill="${back ? '#3E3418' : '#655525'}"/>
        <path d="M0 -.6 l-.6 -3.4" stroke="#4D4220" stroke-width="1.1" stroke-linecap="round"/></g>`;
    });
    // the skirt over the top chiles, a soft shadow under it, then the wrapped neck
    s += `<ellipse cx="0" cy="${SKIRT + 10}" rx="22" ry="10" fill="rgba(60,20,8,.22)"/><g>${skirtFront}</g>
      <path d="M-4.6 ${NECK - 1} L4.6 ${NECK - 1} L5.4 ${SKIRT + 1} L-5.4 ${SKIRT + 1}Z" fill="url(#raffia)"/>
      <path d="M-4.8 ${NECK + 1.4} H4.8 M-5 ${NECK + 3.6} H5 M-5.2 ${NECK + 5.8} H5.2" stroke="#A8936C" stroke-width=".8"/>`;
    s += '</svg>';
    host.innerHTML = s;
  }

  /* ---------- the truck wall's landscaping ---------- */
  // Where the wall meets the dirt: a few rocks and the succulents a Northern New
  // Mexico yard keeps going on no water: Parry's agave, a soapweed yucca, and
  // hens and chicks tucked between the stones. Kept low and muted, clear of the
  // nicho, the copy and the luminarias. Lit from the hour's sun (--lx/--ly).
  function buildGarden(host) {
    const r = Plaster.rng(61), f = v => v.toFixed(1);
    const rock = (cx, base, w, h, tone) => {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10, j = .82 + r() * .3; pts.push([cx - Math.cos(a) * w / 2 * j, base - Math.sin(a) * h * j]); }
      const d = 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + 'Z';
      return `<ellipse cx="${f(cx + 3)}" cy="${f(base + 1)}" rx="${f(w * .58)}" ry="3.2" fill="rgba(40,18,6,.35)"/>
        <path d="${d}" fill="${tone}"/>
        <path d="${d}" fill="url(#g-rockshade)"/>
        <path d="M${f(cx - w * .36)} ${f(base - h * .55)} q${f(w * .2)} ${f(-h * .4)} ${f(w * .42)} ${f(-h * .3)}" stroke="rgba(255,240,215,.5)" stroke-width="1.6" fill="none" stroke-linecap="round" class="g-lit"/>`;
    };
    const rosette = (cx, base, s, n, spread, len, wid, col, mid, edge, tip) => {
      let leaves = '';
      const order = Array.from({ length: n }, (_, i) => -spread + 2 * spread * i / (n - 1)).sort((p, q) => Math.abs(q) - Math.abs(p));
      order.forEach(a => {
        const L = len * s * (1 - Math.abs(a) / (spread * 1.9)) * (.9 + r() * .2), W = wid * s, rad = (a + (r() - .5) * 6) * Math.PI / 180;
        const tx = cx + Math.sin(rad) * L, ty = base - Math.cos(rad) * L, nx = Math.cos(rad) * W, ny = Math.sin(rad) * W;
        const mx = cx + Math.sin(rad) * L * .45, my = base - Math.cos(rad) * L * .45;
        leaves += `<path d="M${f(cx - nx * .5)} ${f(base - ny * .5)} Q${f(mx - nx)} ${f(my - ny)} ${f(tx)} ${f(ty)} Q${f(mx + nx)} ${f(my + ny)} ${f(cx + nx * .5)} ${f(base + ny * .5)}Z" fill="${col}" stroke="${edge}" stroke-width=".7"/>
          <path d="M${f(cx)} ${f(base)} Q${f(mx)} ${f(my)} ${f(tx)} ${f(ty)}" stroke="${mid}" stroke-width="${f(W * .35)}" fill="none" opacity=".7"/>`
          + (tip ? `<path d="M${f(tx)} ${f(ty)} l${f(Math.sin(rad) * 3.5)} ${f(-Math.cos(rad) * 3.5)}" stroke="${tip}" stroke-width="1.2" stroke-linecap="round"/>` : '');
      });
      return `<ellipse cx="${f(cx + 2)}" cy="${f(base + 1)}" rx="${f(len * s * .75)}" ry="3" fill="rgba(40,18,6,.3)"/>${leaves}`;
    };
    const agave = (cx, base, s) => rosette(cx, base, s, 13, 82, 36, 6.5, '#7D9A8C', '#A9C3B6', '#4E6A5E', '#3A2A1E');
    const yucca = (cx, base, s) => rosette(cx, base, s, 26, 72, 58, 2.4, '#6F8A50', '#9CB26E', '#46592F', '#2E2418')
      + Array.from({ length: 6 }, () => { const x = cx + (r() - .5) * 30 * s, y = base - 8 - r() * 20 * s; return `<path d="M${f(x)} ${f(y)} q${f((r() - .5) * 8)} ${f(-4 - r() * 5)} ${f((r() - .5) * 10)} ${f(-8 - r() * 6)}" stroke="#EFE6D0" stroke-width=".6" fill="none" opacity=".8"/>`; }).join('');
    const hens = (cx, base, s) => [[-9, 0, .8], [0, -1, 1], [9, .5, .75]].map(([dx, dy, k]) => rosette(cx + dx * s, base + dy, s * k, 9, 70, 10, 3.6, '#8FA57C', '#B7C7A2', '#5C7050', '#B67C72')).join('');
    host.innerHTML = `<svg viewBox="0 0 1440 820" width="1440" height="820" aria-hidden="true"><defs>
      <linearGradient id="g-rockshade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#2a1206" stop-opacity=".38"/></linearGradient></defs>
      ${rock(50, 708, 30, 13, '#B39B80')}${agave(84, 707, .95)}${rock(112, 709, 16, 8, '#9C8670')}
      ${hens(668, 707, 1)}${rock(700, 709, 26, 11, '#C2A88A')}${rock(724, 710, 13, 7, '#A08A72')}
      ${rock(1012, 709, 18, 8, '#B09A80')}${agave(1038, 707, .62)}
      ${rock(1344, 709, 28, 12, '#B49C82')}${yucca(1386, 707, .9)}${hens(1420, 708, .8)}
    </svg>`;
  }

  /* ---------- nicho titles ---------- */
  // Each painting in a nicho gets its title (from TITLES in data.js) just under it.
  // In the long room it's a flex sibling, so painting and title centre as one block.
  function buildTitles() {
    document.querySelectorAll('.nicho > .work-hit[data-work]').forEach(hit => {
      const w = WORK[hit.dataset.work], nicho = hit.parentElement, hang = nicho.querySelector('.hang');
      if (!w || !hang || nicho.querySelector('.niche-title')) return;
      const t = document.createElement('p');
      t.className = w.titled ? 'niche-title' : 'niche-title is-plate'; t.setAttribute('aria-hidden', 'true'); t.textContent = w.titled ? `“${w.title}”` : w.title;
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
    document.querySelectorAll('[data-garden]').forEach(buildGarden);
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
