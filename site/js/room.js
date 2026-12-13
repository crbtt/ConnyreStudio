/* The long room, dressed. A ceiling and saltillo floor seen in real perspective,
   a Rio Grande rug, sun through a two-light window (with an olive branch in it)
   that moves with the hour, and the things a Northern New Mexico room collects:
   an aspen ladder with a Chimayó-style blanket, a sheepskin on the banco,
   cushions (one a Pendleton), a punched-tin lantern and beeswax pillars (lit at
   cocktail hour), a potted cactus in micaceous clay, a ristra. Nothing touches a painting:
   every prop sits clear of the art, and the light passes under it. */

const Interior = (() => {
  // The room's ceiling was lowered by 100px: the wall, banco, floor, props and
  // light all sit 100px higher than they were drawn. DY moves the props, which
  // keep their original coordinates; everything else is in final stage px.
  const EYE = 340, P = 1300, DY = -100;  // eye level (stage px), camera distance, prop shift
  const FLOOR_TOP = 676, H = 852;        // keep in step with index.html (.floor top, section data-h)
  const VIGA_X = [80, 240, 400, 560, 720, 880, 1040, 1200, 1360];
  // the paintings, in stage px (each centred with its title in its nicho; see .room-nichos)
  const ART = [[98, 288, 220, 221], [439, 307, 220, 219], [780, 296, 220, 220], [1121, 290, 220, 218]];
  const idle = fn => (window.requestIdleCallback || (f => setTimeout(f, 1)))(fn, { timeout: 900 });
  const f1 = v => (+v).toFixed(1);
  const poly = pts => pts.map(p => f1(p[0]) + ',' + f1(p[1])).join(' ');

  /* ---------- ceiling: latillas between vigas, running away from the wall ---------- */
  function buildCeiling(host) {
    host.innerHTML = '<div class="ceil-view"><div class="ceil-plane"></div></div>';
    const plane = host.querySelector('.ceil-plane');
    host.querySelector('.ceil-view').style.perspectiveOrigin = `720px ${EYE}px`;
    VIGA_X.forEach((x, i) => {
      const v = document.createElement('div');
      v.className = 'viga-run';
      const d = 44 + ((i * 7) % 5) * 2;
      v.style.left = (1440 + x - d / 2) + 'px'; v.style.width = d + 'px';
      plane.appendChild(v);
    });
    idle(async () => {
      plane.style.backgroundImage = `url(${Plaster.latillas(1440, 420, 77, 160, 1)})`;
      const grain = await Plaster.turn(Plaster.woodGrain(900, 60, 8, [150, 104, 64]), 900, 60);
      plane.style.setProperty('--viga', `url(${grain})`);
    });
  }

  /* ---------- floor: saltillo in perspective, with the rug laid on it ---------- */
  function buildFloor(host) {
    host.classList.add('persp');
    host.style.perspectiveOrigin = `720px ${EYE - FLOOR_TOP}px`;
    host.innerHTML = '<div class="floor-plane"><div class="rug"></div></div>';
    idle(() => { host.querySelector('.rug').style.backgroundImage = `url(${Plaster.rug(760, 520)})`; });
  }

  /* ---------- light ---------- */
  // Map window coordinates (u across, v down, both 0–1) onto the surfaces the
  // sun lands on. Each segment is a surface: wall, banco front, floor.
  const SUN = {
    noon: {
      cols: 2, rows: 3, mu: .026, mv: .018, blur: 3.2,
      segs: [
        { v0: 0, v1: .62, at: (u, t) => { const y = 100 + 516 * t; return [452 + 330 * u + .3 * (y - 100), y]; } },
        { v0: .62, v1: .70, at: (u, t) => { const y = 624 + 52 * t; return [578 + 330 * u + .3 * (y - 624), y]; } },
        { v0: .70, v1: 1, at: (u, t) => { const y = 686 + 166 * t; return [556 - 250 * t + u * (330 + 150 * t), y]; } },
      ],
      branch: { from: [812, 68], c: [720, 150], to: [604, 352], leaves: 46, len: 15 },
    },
    dusk: {
      cols: 2, rows: 3, mu: .02, mv: .03, blur: 5.5,
      segs: [{ v0: 0, v1: 1, at: (u, t) => [700 + 470 * u + 70 * t, 200 + 46 * u + 228 * t] }],
      branch: { from: [640, 150], c: [760, 200], to: [860, 280], leaves: 30, len: 26 },
    },
  };

  function panes(S) {
    const out = [];
    for (let c = 0; c < S.cols; c++) for (let r = 0; r < S.rows; r++) {
      const u0 = c / S.cols + (c ? S.mu : 0), u1 = (c + 1) / S.cols - (c < S.cols - 1 ? S.mu : 0);
      const v0 = r / S.rows + (r ? S.mv : 0), v1 = (r + 1) / S.rows - (r < S.rows - 1 ? S.mv : 0);
      S.segs.forEach(g => {
        const a = Math.max(v0, g.v0), b = Math.min(v1, g.v1);
        if (b <= a) return;
        const ta = (a - g.v0) / (g.v1 - g.v0), tb = (b - g.v0) / (g.v1 - g.v0);
        out.push(poly([g.at(u0, ta), g.at(u1, ta), g.at(u1, tb), g.at(u0, tb)]));
      });
    }
    return out;
  }

  // olive leaves along a curved twig, for the shadow in the window light
  function branch(B, seed) {
    const r = Plaster.rng(seed), q = t => {
      const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
      return [a * B.from[0] + b * B.c[0] + c * B.to[0], a * B.from[1] + b * B.c[1] + c * B.to[1]];
    };
    let s = `<path d="M${B.from} Q${B.c} ${B.to}" stroke="#000" stroke-width="3" fill="none"/>`;
    for (let i = 0; i < B.leaves; i++) {
      const t = .04 + .94 * (i / B.leaves) + (r() - .5) * .02, [x, y] = q(t), [x2, y2] = q(Math.min(1, t + .01));
      const ang = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI, side = i % 2 ? 1 : -1;
      const a = ang + side * (28 + r() * 30), L = B.len * (.7 + r() * .5);
      const cx = x + Math.cos(a * Math.PI / 180) * L * .6, cy = y + Math.sin(a * Math.PI / 180) * L * .6;
      s += `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${f1(L * .62)}" ry="${f1(2.4 + r() * 1.6)}" transform="rotate(${f1(a)} ${f1(cx)} ${f1(cy)})"/>`;
    }
    return s;
  }

  function sunMask(id, S, seed) {
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="1440" height="${H}">
      <g filter="url(#rl-b${id})"><g fill="#fff">${panes(S).map(p => `<polygon points="${p}"/>`).join('')}</g>
      <g fill="#000" filter="url(#rl-leaf)">${branch(S.branch, seed)}</g></g></mask>
      <filter id="rl-b${id}" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="${S.blur}"/></filter>`;
  }

  function lightLayers(stage, before) {
    const mk = (cls, inner) => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('class', 'room-fx ' + cls); s.setAttribute('viewBox', `0 0 1440 ${H}`);
      s.setAttribute('width', 1440); s.setAttribute('height', H); s.setAttribute('aria-hidden', 'true');
      s.innerHTML = inner; stage.insertBefore(s, before); return s;
    };
    // ambient occlusion: the room darkens into its corners, under the beam,
    // where the wall meets the banco, and away from the window
    mk('room-ao', `<defs>
      <linearGradient id="ao-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3420" stop-opacity=".5"/><stop offset="1" stop-color="#5a3420" stop-opacity="0"/></linearGradient>
      <linearGradient id="ao-l" x1="0" x2="1"><stop offset="0" stop-color="#4a2a18" stop-opacity=".42"/><stop offset="1" stop-color="#4a2a18" stop-opacity="0"/></linearGradient>
      <linearGradient id="ao-r" x1="1" x2="0"><stop offset="0" stop-color="#4a2a18" stop-opacity=".5"/><stop offset="1" stop-color="#4a2a18" stop-opacity="0"/></linearGradient>
      <linearGradient id="ao-banco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2a18" stop-opacity="0"/><stop offset="1" stop-color="#4a2a18" stop-opacity=".34"/></linearGradient>
      <radialGradient id="ao-room" cx=".42" cy=".42" r=".75"><stop offset=".45" stop-color="#6a4028" stop-opacity="0"/><stop offset="1" stop-color="#4a2a18" stop-opacity=".38"/></radialGradient>
    </defs>
    <rect width="1440" height="${H}" fill="url(#ao-room)"/>
    <rect y="128" width="1440" height="140" fill="url(#ao-top)"/>
    <rect width="200" height="${H}" fill="url(#ao-l)"/>
    <rect x="1220" width="220" height="${H}" fill="url(#ao-r)"/>
    <rect y="590" width="1440" height="32" fill="url(#ao-banco)"/>`);
    // sun: one overlay layer for the warm lift, one screen layer for the glare
    const defs = `<defs><filter id="rl-leaf" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>
      ${sunMask('sun-noon', SUN.noon, 41)}${sunMask('sun-dusk', SUN.dusk, 43)}</defs>`;
    mk('room-sun', `${defs}
      <rect class="sun-noon" width="1440" height="${H}" fill="#FFE7C2" mask="url(#sun-noon)"/>
      <rect class="sun-dusk" width="1440" height="${H}" fill="#FF9F5A" mask="url(#sun-dusk)"/>`);
    mk('room-glare', `<rect class="sun-noon" width="1440" height="${H}" fill="#FFF1D8" mask="url(#sun-noon)"/>
      <rect class="sun-dusk" width="1440" height="${H}" fill="#FFB070" mask="url(#sun-dusk)"/>`);
  }

  /* ---------- the things in the room ---------- */

  // a columnar cactus in the olla: three ribbed stems (a tall one and two
  // elbowed arms), areoles with pale spines down each rib
  const CACTUS = [
    { pts: [[1056, 614], [1041, 602], [1036, 588], [1036, 502]], w: 17 },
    { pts: [[1064, 620], [1079, 607], [1083, 594], [1083, 548]], w: 16 },
    { pts: [[1060, 636], [1060, 432]], w: 23 },
  ];
  function cactusSVG(shadowOnly) {
    // each segment slid sideways by k widths (+ is to the right going up), w wide
    const seg = (p, q, w, k, ww, attrs) => {
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L, ny = (q[0] - p[0]) / L;
      return `<path d="M${f1(p[0] + nx * w * k)} ${f1(p[1] + ny * w * k)} L${f1(q[0] + nx * w * k)} ${f1(q[1] + ny * w * k)}" stroke-width="${f1(ww)}" ${attrs}/>`;
    };
    const each = (c, fn) => c.pts.slice(1).map((q, i) => fn(c.pts[i], q)).join('');
    if (shadowOnly) return CACTUS.map(c => each(c, (p, q) => seg(p, q, c.w, 0, c.w, ''))).join('');
    return CACTUS.map(c => {
      let spines = '';
      c.pts.slice(1).forEach((q, i) => {
        const p = c.pts[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
        for (const k of [-.3, 0, .3]) for (let t = 4 + (k ? 3 : 0); t < L; t += 7) {
          const x = p[0] + ux * t - uy * c.w * k, y = p[1] + uy * t + ux * c.w * k;
          spines += `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.1" fill="#D9D0B4"/><path d="M${f1(x)} ${f1(y)} l-2.6 -1.4 M${f1(x)} ${f1(y)} l2.6 -1.4 M${f1(x)} ${f1(y)} l0 -2.8" stroke="#F1EBD6" stroke-width=".5"/>`;
        }
      });
      return `<g stroke-linecap="round" fill="none">
        ${each(c, (p, q) => seg(p, q, c.w, 0, c.w, 'stroke="#58744A"'))}
        ${each(c, (p, q) => seg(p, q, c.w, .24, c.w * .46, 'stroke="#3C5434"'))}
        ${each(c, (p, q) => seg(p, q, c.w, -.22, c.w * .3, 'stroke="#8EA873" opacity=".85"'))}
        ${each(c, (p, q) => [-.17, .17].map(k => seg(p, q, c.w, k, .9, 'stroke="#2E4128" opacity=".55"')).join(''))}
        ${spines}</g>`;
    }).join('');
  }

  function propsSVG() {
    const r = Plaster.rng(7);
    // clip that keeps branch tips and their shadows off the paintings
    // (it's used inside the shifted group, so the paintings go back down by DY)
    const keepOff = `M-50 -50 H1500 V1100 H-50 Z ` + ART.map(([x, y, w, h]) => `M${x - 8} ${y - 8 - DY} h${w + 16} v${h + 16} h${-w - 16} Z`).join(' ');
    // the sheepskin: a whole pelt thrown over the banco, lying flat on the seat and
    // hanging down the front, with a leg at each corner and long shaggy locks
    const PELT = 'M120 716 C150 708 200 712 232 709 C262 707 292 711 312 714 C318 724 320 740 323 754 C327 768 334 784 338 803 C326 798 316 788 306 776 C292 780 278 774 264 779 C252 783 240 776 228 781 C214 785 200 777 188 782 C176 786 164 778 150 776 C140 786 128 796 112 804 C114 786 116 770 115 754 C113 740 114 732 114 728 C108 722 100 716 92 712 C102 710 112 712 120 716Z';
    // wool in tight curly clumps, each with a little shadow under it, and the
    // same clumps standing proud of the edge so the outline is fluffy, not cut
    const WOOL = ['#FCF8EE', '#F5EDDC', '#EADDC4', '#FFFDF7'];
    const clump = (x, y, rr) => `<circle cx="${f1(x + .9)}" cy="${f1(y + 1.5)}" r="${f1(rr)}" fill="rgba(128,100,70,.32)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${WOOL[Math.floor(r() * 4)]}"/>`
      + (r() < .7 ? `<path d="M${f1(x - rr * .5)} ${f1(y + rr * .1)} a${f1(rr * .45)} ${f1(rr * .45)} 0 1 1 ${f1(rr * .6)} ${f1(rr * .35)}" fill="none" stroke="rgba(160,134,100,.55)" stroke-width=".8"/>` : '');
    const tufts = [];
    for (let i = 0; i < 680; i++) tufts.push([92 + r() * 250, 704 + r() * 102, 2.8 + r() * 2.6]);
    const locks = tufts.sort((p, q) => p[1] - q[1]).map(([x, y, rr]) => clump(x, y, rr)).join('');
    const rim = [[120, 716], [140, 711], [165, 711], [190, 711], [215, 710], [240, 708], [265, 708], [290, 710], [312, 714], [326, 710], [340, 707], [328, 716], [320, 728], [321, 744], [325, 760], [330, 774], [335, 790], [337, 802], [327, 795], [316, 786], [306, 777], [292, 779], [278, 775], [264, 780], [250, 782], [236, 778], [222, 783], [208, 781], [194, 780], [180, 785], [164, 779], [150, 777], [140, 787], [128, 795], [114, 803], [115, 788], [116, 772], [115, 756], [114, 740], [112, 726], [102, 716], [92, 712], [108, 713]];
    const wisps = rim.map(([x, y]) => clump(x + (r() - .5) * 3, y + (r() - .5) * 3, 3.6 + r() * 2.2)).join('');
    const mica = Array.from({ length: 70 }, () => `<circle cx="${f1(1024 + r() * 72)}" cy="${f1(640 + r() * 78)}" r="${f1(.35 + r() * .6)}" opacity="${f1(.35 + r() * .6)}"/>`).join('');
    // ladder: aspen rails leaning on the wall, feet out on the floor
    const rail = (x0, x1, w0, w1) => poly([[x0 - w0 / 2, 222], [x0 + w0 / 2, 222], [x1 + w1 / 2, 914], [x1 - w1 / 2, 914]]);
    const railX = (x0, x1, y) => x0 + (x1 - x0) * (y - 222) / 692;
    let rungs = '', eyes = '';
    [276, 382, 486, 590, 694, 798].forEach((y, i) => {
      const a = railX(4, -16, y) - 8, b = railX(62, 78, y) + 8, th = 8.5 + (y - 222) / 692 * 4;
      rungs += `<rect x="${f1(a)}" y="${f1(y - th / 2)}" width="${f1(b - a)}" height="${f1(th)}" rx="${f1(th / 2)}" fill="url(#aspen-h)"/>`;
      [railX(4, -16, y), railX(62, 78, y)].forEach(x => { rungs += `<rect x="${f1(x - 7)}" y="${f1(y - th / 2 - 2)}" width="14" height="${f1(th + 4)}" rx="3" fill="url(#lash)"/>`; });
    });
    for (let i = 0; i < 9; i++) {
      const y = 250 + r() * 640, side = r() < .5, x = side ? railX(4, -16, y) : railX(62, 78, y);
      eyes += `<path d="M${f1(x - 4)} ${f1(y)} q4 ${f1(-2 - r() * 2)} 8 0 q-4 ${f1(2 + r() * 2)} -8 0Z" fill="#2E2620" opacity=".75"/>`;
    }
    // blanket bands, top to bottom of the hanging panel
    const bandsY = [[0, 9, '#5A3E2E'], [9, 5, '#E4D6BC'], [14, 5, '#2F3E5E'], [19, 4, '#E4D6BC'], [23, 3, '#9C2E24'], [26, 4, '#E4D6BC'], [30, 5, '#2F3E5E'], [35, 96, '#DCCDB0'], [130, 5, '#2F3E5E'], [135, 4, '#E4D6BC'], [139, 3, '#9C2E24'], [142, 4, '#E4D6BC'], [146, 5, '#2F3E5E'], [151, 5, '#E4D6BC'], [156, 44, '#5A3E2E']];
    const blanket = bandsY.map(([y, h, c]) => `<rect x="-20" y="${494 + y}" width="110" height="${h + .5}" fill="${c}"/>`).join('');
    // the striped cushion is a Pendleton trade-blanket pillow: turquoise, red,
    // ochre gold, black and cream, with a band of stepped diamonds and arrows
    const TQ = '#2C9A97', RED = 'style="fill:var(--clay)"', GOLD = '#C49A45', BLK = '#1F1A17', CRM = '#E9DCC2';
    const fill = c => c.startsWith('style') ? c : `fill="${c}"`;
    const bands = [[BLK, 6], [CRM, 3], [TQ, 4], [CRM, 2.5], [RED, 3], [CRM, 2.5], [BLK, 23], [CRM, 2.5], [RED, 3], [CRM, 2.5], [TQ, 4], [CRM, 3], [BLK, 7]];
    let py = 663, pStripes = '';
    bands.forEach(([c, h]) => { pStripes += `<rect x="340" y="${f1(py)}" width="110" height="${h + .4}" ${fill(c)}/>`; py += h; });
    const mid = 663 + 6 + 3 + 4 + 2.5 + 3 + 2.5 + 11.5;
    const step = (cx, hw, hh, k) => { // a stepped diamond, k steps per side, walked clockwise from the top
      const topL = [];
      for (let i = 0; i < k; i++) topL.push([cx - hw * i / k, mid - hh + hh * i / k], [cx - hw * (i + 1) / k, mid - hh + hh * i / k]);
      topL.push([cx - hw, mid]);
      const mx = ([x, y]) => [2 * cx - x, y], my = ([x, y]) => [x, 2 * mid - y];
      const topR = topL.map(mx), botR = topR.map(my).reverse(), botL = topL.map(my);
      return topR.concat(botR, botL, topL.slice().reverse());
    };
    for (let cx = 352; cx < 452; cx += 22) {
      pStripes += `<polygon points="${poly(step(cx, 8.5, 10, 4))}" fill="${GOLD}"/><polygon points="${poly(step(cx, 4.8, 5.6, 2))}" ${RED}/>`;
      pStripes += `<path d="M${cx + 8} ${mid - 3.5} l3 3.5 l-3 3.5 M${cx + 11} ${mid - 3.5} l3 3.5 l-3 3.5" stroke="${TQ}" stroke-width="1.6" fill="none"/>`;
    }

    return `<defs>
      <linearGradient id="aspen" x1="0" x2="1"><stop offset="0" stop-color="#8A7E6C"/><stop offset=".25" stop-color="#EEE6D4"/><stop offset=".55" stop-color="#D6CBB6"/><stop offset=".85" stop-color="#9A8C76"/><stop offset="1" stop-color="#6A5E4C"/></linearGradient>
      <linearGradient id="aspen-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0E8D6"/><stop offset=".45" stop-color="#D2C6B0"/><stop offset="1" stop-color="#7E7260"/></linearGradient>
      <linearGradient id="lash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A6440"/><stop offset=".5" stop-color="#5E3E24"/><stop offset="1" stop-color="#3A2414"/></linearGradient>
      <linearGradient id="fold" x1="0" x2="1"><stop offset="0" stop-color="#3a2014" stop-opacity=".4"/><stop offset=".18" stop-color="#3a2014" stop-opacity="0"/><stop offset=".42" stop-color="#3a2014" stop-opacity=".16"/><stop offset=".6" stop-color="#fff" stop-opacity=".08"/><stop offset=".82" stop-color="#3a2014" stop-opacity=".12"/><stop offset="1" stop-color="#3a2014" stop-opacity=".45"/></linearGradient>
      <radialGradient id="puff" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a1408" stop-opacity=".42"/></radialGradient>
      <radialGradient id="olla" cx=".36" cy=".34" r=".78"><stop offset="0" stop-color="#B07A4E"/><stop offset=".45" stop-color="#7A4A2C"/><stop offset="1" stop-color="#2E190E"/></radialGradient>
      <linearGradient id="iron" x1="0" x2="1"><stop offset="0" stop-color="#070504"/><stop offset=".24" stop-color="#2A211A"/><stop offset=".42" stop-color="#15100C"/><stop offset=".8" stop-color="#0D0A08"/><stop offset="1" stop-color="#050403"/></linearGradient>
      <radialGradient id="kokoglow"><stop offset="0" stop-color="#FFD58A" stop-opacity=".55"/><stop offset="1" stop-color="#FF9E4A" stop-opacity="0"/></radialGradient>
      <linearGradient id="wax" x1="0" x2="1"><stop offset="0" stop-color="#8E5F22"/><stop offset=".3" stop-color="#E5B45C"/><stop offset=".6" stop-color="#C98F3A"/><stop offset="1" stop-color="#7E521C"/></linearGradient>
      <radialGradient id="candleglow"><stop offset="0" stop-color="#FFE2A0" stop-opacity=".8"/><stop offset=".4" stop-color="#FFAE5A" stop-opacity=".28"/><stop offset="1" stop-color="#FFAE5A" stop-opacity="0"/></radialGradient>
      <radialGradient id="flame" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#FFF8DC"/><stop offset=".5" stop-color="#FFC75E"/><stop offset="1" stop-color="#F08A2E"/></radialGradient>
      <radialGradient id="contact"><stop offset="0" stop-color="#2a1206" stop-opacity=".55"/><stop offset="1" stop-color="#2a1206" stop-opacity="0"/></radialGradient>
      <filter id="weave" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .35" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="gi"/><feBlend in="gi" in2="SourceGraphic" mode="soft-light"/></filter>
      <filter id="fleece" x="-6%" y="-20%" width="112%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="9" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="9"/></filter>
      <filter id="tuft" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".25" numOctaves="2" seed="3" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="3"/></filter>
      <linearGradient id="wool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF5EA"/><stop offset=".25" stop-color="#F1E7D4"/><stop offset=".8" stop-color="#DCCDB4"/><stop offset="1" stop-color="#BBA98C"/></linearGradient>
      <filter id="sh4" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
      <filter id="sh2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter>
      <clipPath id="keep-off"><path d="${keepOff}" clip-rule="evenodd"/></clipPath>
      <clipPath id="olla-c"><path id="olla-p" d="M1043 628 h34 l-2 6 q-2 6 6 14 q22 18 22 40 q0 26 -20 32 h-46 q-20 -6 -20 -32 q0 -22 22 -40 q8 -8 6 -14Z"/></clipPath>
      <clipPath id="drape-c"><path d="M-22 490 Q30 482 82 490 L84 560 Q86 620 80 676 Q30 690 -22 680 Z"/></clipPath>
    </defs>
    <g transform="translate(0 ${DY})">

    <!-- shadows on the wall, cast by the light of the hour -->
    <g class="cast" filter="url(#sh4)" fill="#3a1c0c">
      <polygon points="${rail(4, -16, 11, 15)}"/><polygon points="${rail(62, 78, 11, 15)}"/>
      <path d="M-22 490 Q30 482 82 490 L84 560 Q86 620 80 676 Q30 690 -22 680 Z"/>
      <rect x="322" y="632" width="112" height="90" rx="20"/><rect x="1022" y="630" width="76" height="90" rx="30"/>
      <rect x="691" y="626" width="40" height="92" rx="6"/><rect x="740" y="668" width="22" height="52"/>
    </g>
    <g class="cast cast-far" clip-path="url(#keep-off)"><g fill="none" stroke="#3a1c0c" stroke-linecap="round" filter="url(#sh2)">${cactusSVG(true)}</g></g>

    <!--LADDER--><!-- aspen ladder with a Chimayó-style blanket over a rung -->
    <ellipse cx="-16" cy="916" rx="22" ry="5" fill="url(#contact)"/><ellipse cx="78" cy="916" rx="22" ry="5" fill="url(#contact)"/>
    <polygon points="${rail(4, -16, 11, 15)}" fill="url(#aspen)"/><polygon points="${rail(62, 78, 11, 15)}" fill="url(#aspen)"/>
    <ellipse cx="4" cy="222" rx="5.5" ry="2.2" fill="#E9DFC9"/><ellipse cx="62" cy="222" rx="5.5" ry="2.2" fill="#E9DFC9"/>
    ${eyes}${rungs}
    <g filter="url(#weave)">
      <path d="M-20 676 Q30 692 80 680 L82 700 Q30 712 -20 698Z" fill="#4A3426" opacity=".8"/>
      <g clip-path="url(#drape-c)">${blanket}
        <path d="M30 562 l20 22 -20 22 -20 -22Z M30 572 l11 12 -11 12 -11 -12Z" fill="#2F3E5E"/><path d="M30 578 l5.5 6 -5.5 6 -5.5 -6Z" fill="#9C2E24"/>
        <path d="M2 574 l8 10 -8 10 -8 -10Z M58 574 l8 10 -8 10 -8 -10Z" fill="#5A3E2E"/>
        <rect x="-22" y="480" width="110" height="210" fill="url(#fold)"/>
        <rect x="-22" y="486" width="110" height="10" fill="#fff" opacity=".18"/>
      </g>
      <g stroke="#E4D6BC" stroke-width="1.6" opacity=".9">${Array.from({ length: 17 }, (_, i) => `<path d="M${f1(-18 + i * 6)} ${f1(680 + Math.sin(i) * 2 - (i > 8 ? (i - 8) * .5 : 0))} l${f1((r() - .5) * 2)} ${f1(9 + r() * 4)}"/>`).join('')}</g>
    </g><!--/LADDER-->

    <!-- sheepskin thrown over the banco -->
    <ellipse cx="225" cy="800" rx="120" ry="6" fill="url(#contact)"/>
    <clipPath id="pelt-c"><path d="${PELT}"/></clipPath>
    <path d="${PELT}" fill="url(#wool)" filter="url(#fleece)"/>
    <g clip-path="url(#pelt-c)">
      ${locks}
      <path d="M114 724 C170 728 260 727 324 725" stroke="#fff" stroke-width="5" opacity=".3" filter="url(#sh2)"/>
      <rect x="100" y="740" width="240" height="60" fill="#6E5236" opacity=".1"/>
    </g>
    <g filter="url(#tuft)">${wisps}</g>

    <!-- cushions: oatmeal linen, and a striped wool one in front -->
    <ellipse cx="385" cy="724" rx="66" ry="6" fill="url(#contact)"/>
    <g transform="rotate(-5 378 676)">
      <path d="M326 636 q52 8 104 -2 q-6 42 2 84 q-52 -8 -106 2 q8 -42 0 -84Z" fill="#D7C9B0" filter="url(#weave)"/>
      <path d="M326 636 q52 8 104 -2 q-6 42 2 84 q-52 -8 -106 2 q8 -42 0 -84Z" fill="url(#puff)"/>
      <path d="M326 636 q52 8 104 -2 q-6 42 2 84 q-52 -8 -106 2 q8 -42 0 -84Z" fill="none" stroke="#B8A88C" stroke-width="1.2"/>
    </g>
    <g transform="rotate(5 395 694)">
      <clipPath id="pil-c"><path d="M352 664 q44 6 86 -1 q-4 31 2 62 q-44 -6 -88 1 q6 -31 0 -62Z"/></clipPath>
      <g clip-path="url(#pil-c)" filter="url(#weave)">${pStripes}</g>
      <path d="M352 664 q44 6 86 -1 q-4 31 2 62 q-44 -6 -88 1 q6 -31 0 -62Z" fill="url(#puff)"/>
      <g style="fill:var(--clay)"><path d="M352 664 l-6 -5 l3 7Z M438 663 l6 -5 l-3 7Z M352 727 l-6 5 l3 -7Z M440 725 l6 5 l-3 -7Z"/></g>
    </g>

    <!-- a dark, hand-forged iron lantern with Kokopelli cut through its face (lit from inside at
         Cocktail hour), and beeswax pillars on a clay plate -->
    <ellipse cx="736" cy="720" rx="62" ry="6" fill="url(#contact)"/>
    <ellipse cx="760" cy="718" rx="28" ry="4" fill="#9A5E3A"/>
    <rect x="690" y="652" width="42" height="62" rx="1.5" fill="url(#iron)"/>
    <g class="koko-glow"><ellipse cx="711" cy="684" rx="30" ry="34" fill="url(#kokoglow)"/></g>
    <g class="koko" transform="translate(700 662) scale(1.15)" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.3">
      <circle cx="10" cy="6" r="2.6" stroke-width="2"/>
      <path d="M9 3.6 L6.5 -0.8 M11 3.6 L12.6 -0.6 M8.6 9 Q2.4 10.6 5.6 17.4 M9 9 L9.4 18 M11.6 7.6 L19.6 15.4 M9.4 11.4 L14.4 11.8 L16 13 M9.4 18 L5.4 23.6 L7.4 30 L4.8 30.6 M9.6 18 L13.6 22.8 L12.4 30 L15 30.4"/>
    </g>
    <path d="M690 657 h42 M690 709 h42" stroke="#0E0B09" stroke-width="2"/>
    <path d="M692 653 v60 M730 653 v60" stroke="#4A3A2E" stroke-width="1" opacity=".7"/>
    <g fill="#7A4424" opacity=".55"><circle cx="696" cy="700" r="1.6"/><circle cx="726" cy="664" r="1.2"/><circle cx="723" cy="705" r="2"/><circle cx="699" cy="669" r="1"/><path d="M714 711 q4 -2 9 0 v2 h-9Z"/></g>
    <path d="M684 654 L711 624 L738 654Z" fill="url(#iron)"/><path d="M684 654 h54" stroke="#0E0B09" stroke-width="2.4"/>
    <path d="M711 624 L700 642" stroke="#5A4636" stroke-width="1" opacity=".6"/>
    <circle cx="711" cy="618" r="5.5" fill="none" stroke="#2A211B" stroke-width="2.2"/>
    <rect x="687" y="712" width="48" height="6" rx="1.5" fill="url(#iron)"/>
    <rect x="740" y="668" width="22" height="50" fill="url(#wax)"/><ellipse cx="751" cy="668" rx="11" ry="2.4" fill="#D9A24C"/><path d="M751 667 v-6" stroke="#2a1a10" stroke-width="1.2"/>
    <rect x="765" y="690" width="16" height="28" fill="url(#wax)"/><ellipse cx="773" cy="690" rx="8" ry="2" fill="#D9A24C"/><path d="M773 689 v-5" stroke="#2a1a10" stroke-width="1.1"/>
    <g class="pillar-flame"><circle cx="751" cy="648" r="42" fill="url(#candleglow)"/><path d="M751 653 q-5 -7.5 0 -18 q5 10.5 0 18Z" fill="url(#flame)"/></g>
    <g class="pillar-flame" style="animation-delay:-1.3s"><circle cx="773" cy="672" r="34" fill="url(#candleglow)"/><path d="M773 677 q-4.4 -6.6 0 -15.5 q4.4 9 0 15.5Z" fill="url(#flame)"/></g>

    <!-- a columnar cactus potted in a micaceous olla -->
    <g clip-path="url(#keep-off)">${cactusSVG()}</g>
    <path d="M1046 630 q14 6 28 0 l0 6 q-14 5 -28 0Z" fill="#6B4A30"/>
    <ellipse cx="1060" cy="722" rx="46" ry="6" fill="url(#contact)"/>
    <use href="#olla-p" fill="url(#olla)"/>
    <g clip-path="url(#olla-c)">
      <ellipse cx="1082" cy="700" rx="22" ry="14" fill="#140a05" opacity=".35" filter="url(#sh4)"/>
      <ellipse cx="1036" cy="712" rx="16" ry="9" fill="#140a05" opacity=".28" filter="url(#sh4)"/>
      <g fill="#FFE9C0">${mica}</g>
      <ellipse cx="1044" cy="664" rx="10" ry="16" fill="#FFE2C0" opacity=".22" filter="url(#sh2)"/>
    </g>
    <ellipse cx="1060" cy="630" rx="17" ry="3" fill="#2a160c"/>

    </g>`;
  }

  function init() {
    const sc = document.querySelector('.long-room'); if (!sc) return;
    const stage = sc.querySelector('.stage');
    buildCeiling(sc.querySelector('.ceiling'));
    buildFloor(sc.querySelector('.floor'));
    const props = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    props.setAttribute('class', 'room-props'); props.setAttribute('viewBox', `0 0 1440 ${H}`);
    props.setAttribute('width', 1440); props.setAttribute('height', H); props.setAttribute('aria-hidden', 'true');
    // the ladder and its blanket get a layer of their own above the coyote, so he
    // trots behind it; the defs stay with the props
    const html = propsSVG(), m = html.match(/<!--LADDER-->([\s\S]*)<!--\/LADDER-->/);
    props.innerHTML = html.replace(m[0], '');
    const after = sc.querySelector('.banco').nextSibling;
    stage.insertBefore(props, after);
    lightLayers(stage, props.nextSibling);
    const ladder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ladder.setAttribute('class', 'room-ladder'); ladder.setAttribute('viewBox', `0 0 1440 ${H}`);
    ladder.setAttribute('width', 1440); ladder.setAttribute('height', H); ladder.setAttribute('aria-hidden', 'true');
    ladder.innerHTML = `<g transform="translate(0 ${DY})">${m[1]}</g>`;
    stage.appendChild(ladder);
  }

  return { init };
})();
