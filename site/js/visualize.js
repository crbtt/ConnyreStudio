/* Try it in your casita.
   Hang pieces at their true size on one of four generated rooms (sun-baked
   adobe, a classic smooth wall with oak floor and white moulding, a brick loft,
   a knotty-pine cabin) or on a photo of your own wall (read locally with
   FileReader; never uploaded). Each piece's size comes from data.js and can't
   be changed here. Drag to move, arrow keys to nudge, Delete to take down.
   “Save picture” renders a PNG. */

const Viz = (() => {
  const stage = document.getElementById('viz-stage'), canvas = document.getElementById('viz-wall'), photo = document.getElementById('viz-photo');
  const layer = document.getElementById('viz-pieces'), eye = document.getElementById('viz-eye'), ruler = document.getElementById('viz-ruler');
  const empty = document.getElementById('viz-empty'), selBox = document.getElementById('viz-sel'), selName = document.getElementById('viz-sel-name');
  const frameSel = document.getElementById('viz-frame');
  const lightLayer = document.createElement('div'); lightLayer.className = 'viz-light'; stage.insertBefore(lightLayer, layer);

  const LIGHTS = {
    noon:  { az: 290, el: 50, overlay: 'linear-gradient(100deg, rgba(255,250,235,0), rgba(255,250,235,0))', sh: ['6px', '16px', '18px'] },
    dusk:  { az: 345, el: 22, overlay: 'linear-gradient(100deg, rgba(255,150,90,.0) 10%, rgba(255,140,80,.28))', sh: ['-18px', '10px', '16px'] },
  };
  const S = { room: 'adobe', light: 'noon', photo: null, wallFt: 10, pieces: [], sel: null, wallImg: null, img: {} };
  const WALL_FT = 13; // width of the generated wall

  const ppi = () => stage.clientWidth / ((S.photo ? S.wallFt : WALL_FT) * 12);
  const floorPx = () => S.photo ? stage.clientHeight : stage.clientHeight * .86;

  /* ---------- the rooms ---------- */
  const loadImg = (key, src) => S.img[key] || (S.img[key] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; }));
  const rnd = Plaster.rng(77);
  // tile canvases, 120px to the foot like Plaster.saltillo, laid in perspective by floorPattern()
  function slateTiles() {
    const c = document.createElement('canvas'); c.width = 960; c.height = 480; const g = c.getContext('2d'), r = Plaster.rng(12);
    g.fillStyle = '#8D8A84'; g.fillRect(0, 0, 960, 480);
    const tones = ['#5D6367', '#6A6E6F', '#535A5F', '#72706A', '#616A6A', '#585D5C'];
    for (let y = 0; y < 480; y += 120) for (let x = 0; x < 960; x += 120) {
      g.fillStyle = tones[Math.floor(r() * tones.length)]; g.fillRect(x + 3, y + 3, 114, 114);
      for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${(.05 + r() * .08).toFixed(2)})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const yy = y + 8 + r() * 104; g.moveTo(x + 4, yy); g.bezierCurveTo(x + 40, yy + (r() - .5) * 20, x + 80, yy + (r() - .5) * 20, x + 116, yy + (r() - .5) * 14); g.stroke(); }
    }
    return c.toDataURL();
  }
  async function oakPlanks() {
    // 5 in boards running across the room, butt joints staggered, 120px to the foot
    const grains = await Promise.all([3, 8, 15].map((sd, i) => loadImg('oak' + i, Plaster.woodGrain(600, 50, sd, [178, 128, 82]))));
    const c = document.createElement('canvas'); c.width = 960; c.height = 480; const g = c.getContext('2d'), r = Plaster.rng(5), bh = 50;
    for (let y = 0, row = 0; y < 480; y += bh, row++) {
      let x = -r() * 300;
      while (x < 960) { const L = 260 + r() * 340; g.drawImage(grains[(((row + Math.floor(x)) % 3) + 3) % 3], r() * 200, 0, 400, 50, x, y, L, bh); g.fillStyle = `rgba(${r() < .5 ? '255,236,210' : '60,30,10'},${(r() * .1).toFixed(2)})`; g.fillRect(x, y, L, bh); g.fillStyle = 'rgba(40,20,8,.55)'; g.fillRect(x + L - 1, y, 1.5, bh); x += L; }
      g.fillStyle = 'rgba(40,20,8,.45)'; g.fillRect(0, y, 960, 1.5);
    }
    return c.toDataURL();
  }
  function concrete(g, W, H, fy) {
    const fg = g.createLinearGradient(0, fy, 0, H); fg.addColorStop(0, '#8F8C86'); fg.addColorStop(1, '#ABA79F'); g.fillStyle = fg; g.fillRect(0, fy, W, H - fy);
    const r = Plaster.rng(9);
    for (let i = 0; i < 46; i++) { const x = r() * W, y = fy + r() * (H - fy), rr = 20 + r() * 90, rg = g.createRadialGradient(x, y, 0, x, y, rr); rg.addColorStop(0, `rgba(${r() < .5 ? '70,66,60' : '200,196,188'},${(.05 + r() * .08).toFixed(2)})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - rr, y - rr * .4, rr * 2, rr * .8); }
    const sh = g.createLinearGradient(0, fy, 0, H); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(.45, 'rgba(255,255,255,.12)'); sh.addColorStop(.7, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, fy, W, H - fy);
    // saw-cut control joints, converging toward the wall
    g.strokeStyle = 'rgba(50,46,42,.35)'; g.lineWidth = 1;
    for (const u of [.18, .5, .82]) { g.beginPath(); g.moveTo(W * (.5 + (u - .5) * .55), fy); g.lineTo(W * (.5 + (u - .5) * 1.6), H); g.stroke(); }
  }
  function bricks(g, W, fy, p) {
    // running bond: 7 5/8 x 2 1/4 in bricks, 3/8 in mortar
    g.fillStyle = '#C4B5A0'; g.fillRect(0, 0, W, fy);
    const bw = 7.625 * p, bh = 2.25 * p, m = .375 * p, tones = [[158, 75, 53], [168, 85, 60], [142, 67, 48], [176, 96, 63], [148, 80, 58], [127, 59, 43], [160, 92, 70]];
    for (let y = fy - bh - m, row = 0; y > -bh; y -= bh + m, row++) {
      for (let x = row % 2 ? -bw / 2 : 0; x < W; x += bw + m) {
        const t = tones[Math.floor(rnd() * tones.length)], k = .9 + rnd() * .2;
        g.fillStyle = `rgb(${t.map(v => Math.min(255, v * k) | 0)})`; g.fillRect(x, y, bw, bh);
        g.fillStyle = 'rgba(255,230,200,.1)'; g.fillRect(x, y, bw, bh * .28);
        g.fillStyle = 'rgba(30,10,4,.14)'; g.fillRect(x, y + bh * .72, bw, bh * .28);
        if (rnd() < .08) { g.fillStyle = 'rgba(30,20,16,.22)'; g.fillRect(x, y, bw, bh); }
      }
    }
  }
  async function pine(g, W, fy, p) {
    // knotty pine boards, 5 1/2 in, laid horizontally
    const grains = await Promise.all([4, 9, 21].map((sd, i) => loadImg('pine' + i, Plaster.woodGrain(600, 60, sd, [206, 160, 104]))));
    const bh = 5.5 * p, r = Plaster.rng(3);
    for (let y = fy - bh, row = 0; y > -bh; y -= bh, row++) {
      let x = -r() * W * .5;
      while (x < W) { const L = (60 + r() * 50) * p; g.drawImage(grains[(row + (x > 0 ? 1 : 0)) % 3], 0, 0, 600, 60, x, y, L, bh); g.fillStyle = 'rgba(70,36,14,.5)'; g.fillRect(x + L - 1, y, 1.5, bh); x += L; }
      g.fillStyle = 'rgba(60,30,10,.55)'; g.fillRect(0, y, W, 1.5); g.fillStyle = 'rgba(255,235,200,.18)'; g.fillRect(0, y + 1.5, W, 1);
    }
  }
  function moulding(g, W, fy, p) {
    // a 7 in baseboard with a bead along its top, and a chair rail at 34 in
    const bb = 7 * p, cr = fy - 34 * p;
    g.fillStyle = '#F7F4EE'; g.fillRect(0, fy - bb, W, bb);
    const bg = g.createLinearGradient(0, fy - bb, 0, fy); bg.addColorStop(0, 'rgba(0,0,0,.08)'); bg.addColorStop(.12, 'rgba(255,255,255,.6)'); bg.addColorStop(.2, 'rgba(0,0,0,.1)'); bg.addColorStop(.28, 'rgba(255,255,255,0)'); bg.addColorStop(1, 'rgba(0,0,0,.06)');
    g.fillStyle = bg; g.fillRect(0, fy - bb, W, bb);
    g.fillStyle = 'rgba(60,40,20,.22)'; g.fillRect(0, fy - bb - 1.5, W, 1.5);
    g.fillStyle = '#F8F5EF'; g.fillRect(0, cr - 1.6 * p, W, 3.2 * p);
    const cg = g.createLinearGradient(0, cr - 1.6 * p, 0, cr + 1.6 * p); cg.addColorStop(0, 'rgba(255,255,255,.7)'); cg.addColorStop(.5, 'rgba(0,0,0,.06)'); cg.addColorStop(.62, 'rgba(255,255,255,.5)'); cg.addColorStop(1, 'rgba(0,0,0,.14)');
    g.fillStyle = cg; g.fillRect(0, cr - 1.6 * p, W, 3.2 * p);
    g.fillStyle = 'rgba(60,40,20,.18)'; g.fillRect(0, cr + 1.6 * p, W, 2);
  }
  async function floorPattern(g, W, H, fy, src) {
    const img = await loadImg(src.slice(0, 40) + src.length, src);
    g.save(); g.beginPath(); g.rect(0, fy, W, H - fy); g.clip();
    // tiles are 12 in (120px); foreshortened because we are looking across the floor
    const pat = g.createPattern(img, 'repeat'), ts = ppi() * 12 / 120;
    g.translate(0, fy); g.scale(ts, ts * .32); g.fillStyle = pat; g.fillRect(0, 0, W / ts, (H - fy) / (ts * .32));
    g.restore();
  }

  async function drawWall() {
    const L = LIGHTS[S.light], dpr = Math.min(2, devicePixelRatio || 1), room = S.room;
    const W = stage.clientWidth, H = stage.clientHeight, p = ppi(), fy = H * .86;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // the wall
    if (room === 'adobe' || room === 'classic') {
      const opts = room === 'adobe'
        ? { base: '#E4C7A3', light: L, seed: 21, relief: 2, coarse: .01, straw: 420, pebbles: 120, size: 900 }
        : { base: '#ECE7DE', light: L, seed: 5, relief: .35, coarse: .004, fine: .05, mottle: .04, straw: 0, pebbles: 0, size: 900 };
      const img = await loadImg(`${room}-${S.light}`, await Plaster.tile(`viz-${room}-${S.light}`, opts));
      const tw = 900 * (p / 6); // plaster grain scaled to the wall
      for (let y = 0; y < H; y += tw) for (let x = 0; x < W; x += tw) g.drawImage(img, x, y, tw, tw);
    } else if (room === 'loft') bricks(g, W, fy, p);
    else await pine(g, W, fy, p);
    // soft light falloff across the wall
    const lg = g.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, S.light === 'dusk' ? 'rgba(60,30,20,.12)' : 'rgba(255,245,225,.12)'); lg.addColorStop(1, S.light === 'dusk' ? 'rgba(255,170,110,.12)' : 'rgba(60,30,15,.08)');
    g.fillStyle = lg; g.fillRect(0, 0, W, fy);
    const vg = g.createLinearGradient(0, 0, 0, fy); vg.addColorStop(0, 'rgba(60,30,15,.12)'); vg.addColorStop(.3, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,30,15,.14)');
    g.fillStyle = vg; g.fillRect(0, 0, W, fy);
    if (room === 'classic') moulding(g, W, fy, p);
    // the floor
    if (room === 'adobe') await floorPattern(g, W, H, fy, Plaster.saltillo(960, 480, 12));
    else if (room === 'classic') await floorPattern(g, W, H, fy, S.oak || (S.oak = await oakPlanks()));
    else if (room === 'loft') concrete(g, W, H, fy);
    else await floorPattern(g, W, H, fy, S.slate || (S.slate = slateTiles()));
    const fg = g.createLinearGradient(0, fy, 0, H); fg.addColorStop(0, 'rgba(30,12,4,.5)'); fg.addColorStop(.25, 'rgba(30,12,4,.1)'); fg.addColorStop(1, 'rgba(255,220,180,.08)');
    g.fillStyle = fg; g.fillRect(0, fy, W, H - fy);
    // where the wall meets the floor
    g.fillStyle = 'rgba(40,18,6,.35)'; g.fillRect(0, fy - 2, W, 3);
    S.wallImg = canvas;
  }

  function layout() {
    const p = ppi(), fl = floorPx();
    eye.style.top = (fl - 57 * p) + 'px';
    ruler.style.width = (12 * p) + 'px';
    const L = LIGHTS[S.light];
    stage.style.setProperty('--vsx', L.sh[0]); stage.style.setProperty('--vsy', L.sh[1]); stage.style.setProperty('--vsb', L.sh[2]);
    lightLayer.style.background = L.overlay;
    S.pieces.forEach(pc => {
      // float frame adds 1.25 in a side; a mat adds 4 in a side
      const pad = pc.frame === 'float' ? 1.25 * p : pc.frame === 'mat' ? 4 * p : 0, s = pc.size * p + pad * 2;
      Object.assign(pc.el.style, { width: s + 'px', height: s + 'px', padding: pad + 'px', left: (pc.x * p - s / 2) + 'px', top: (fl - pc.y * p - s / 2) + 'px' });
      pc.el.className = 'viz-piece ' + pc.frame + (pc === S.sel ? ' sel' : '');
    });
    empty.hidden = S.pieces.length > 0;
  }

  function select(pc) {
    S.sel = pc; selBox.disabled = !pc;
    selName.textContent = pc ? `${pc.w.title} · ${pc.size}″ × ${pc.size}″` : 'None yet';
    if (pc) frameSel.value = pc.frame;
    layout();
  }

  function add(id) {
    const w = WORK[id]; if (!w) return;
    const n = S.pieces.length, wallIn = (S.photo ? S.wallFt : WALL_FT) * 12;
    const el = document.createElement('div');
    el.innerHTML = `<img src="${w.src}" alt="${w.title}">`;
    el.tabIndex = 0;
    // hang it beside whatever is already up, 8 in apart, at eye level
    const right = S.pieces.reduce((m, q) => Math.max(m, q.x + q.size / 2 + (q.frame === 'mat' ? 4 : q.frame === 'float' ? 1.25 : 0)), -Infinity);
    let x = n ? right + 14 : wallIn / 2, y = 57;
    if (x > wallIn - 8) { x = wallIn / 2 + (n % 3 - 1) * 16; y = 57 - 20; }
    const pc = { w, el, size: w.size || 12, frame: 'bare', x, y };   // its true size, from data.js
    layer.appendChild(el);
    S.pieces.push(pc);
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); select(pc); el.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, ox = pc.x, oy = pc.y, p = ppi();
      const move = ev => { pc.x = ox + (ev.clientX - sx) / p; pc.y = oy - (ev.clientY - sy) / p; layout(); };
      const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
    });
    el.addEventListener('focus', () => select(pc));
    select(pc);
  }

  function remove(pc) { if (!pc) return; pc.el.remove(); S.pieces = S.pieces.filter(q => q !== pc); select(S.pieces[S.pieces.length - 1] || null); }

  async function save() {
    const W = 1800, H = Math.round(W * stage.clientHeight / stage.clientWidth), k = W / stage.clientWidth;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    if (S.photo) { const i = photo, r = Math.max(W / i.naturalWidth, H / i.naturalHeight); g.drawImage(i, (W - i.naturalWidth * r) / 2, (H - i.naturalHeight * r) / 2, i.naturalWidth * r, i.naturalHeight * r); }
    else g.drawImage(canvas, 0, 0, W, H);
    const L = LIGHTS[S.light];
    for (const pc of S.pieces) {
      const r = pc.el.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const x = (r.left - sr.left) * k, y = (r.top - sr.top) * k, s = r.width * k;
      const img = pc.el.querySelector('img');
      g.save(); g.shadowColor = 'rgba(30,14,6,.45)'; g.shadowOffsetX = parseFloat(L.sh[0]) * k; g.shadowOffsetY = parseFloat(L.sh[1]) * k; g.shadowBlur = parseFloat(L.sh[2]) * k;
      const pad = parseFloat(pc.el.style.padding) * k;
      if (pc.frame === 'float') { g.fillStyle = '#4A2F1E'; g.fillRect(x, y, s, s); g.restore(); g.drawImage(img, x + pad, y + pad, s - pad * 2, s - pad * 2); }
      else if (pc.frame === 'mat') { g.fillStyle = '#2B211B'; g.fillRect(x - 4 * k, y - 4 * k, s + 8 * k, s + 8 * k); g.restore(); g.fillStyle = '#F8F4EC'; g.fillRect(x, y, s, s); g.drawImage(img, x + pad, y + pad, s - pad * 2, s - pad * 2); }
      else { g.drawImage(img, x, y, s, s); g.restore(); }
    }
    if (S.light === 'dusk') { g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(255,170,120,.22)'; g.fillRect(0, 0, W, H); }
    c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'connyre-on-my-wall.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
  }

  function pressed(group, btn) { group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn)); }

  function init() {
    const tray = document.getElementById('viz-tray');
    WORKS.forEach(w => {
      const b = document.createElement('button');
      b.innerHTML = `<img src="${w.src}" alt="" loading="lazy"><span>${w.title}</span>`;
      b.setAttribute('aria-label', `Hang ${w.title}`);
      b.addEventListener('click', () => add(w.id));
      tray.appendChild(b);
    });
    const wp = document.getElementById('viz-wall-pick');
    wp.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pressed(wp, b); S.room = b.dataset.room; clearPhoto(); drawWall(); });
    const lp = document.getElementById('viz-light');
    lp.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pressed(lp, b); S.light = b.dataset.light; drawWall(); layout(); });
    const file = document.getElementById('viz-file'), widthRow = document.getElementById('viz-width-row'), widthIn = document.getElementById('viz-width');
    file.addEventListener('change', () => {
      const f = file.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { photo.src = rd.result; photo.hidden = false; canvas.hidden = true; S.photo = true; widthRow.hidden = false; stage.classList.add('photo'); wp.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', false)); layout(); };
      rd.readAsDataURL(f);
    });
    widthIn.addEventListener('input', () => { S.wallFt = clampNum(+widthIn.value, 2, 40) || 10; layout(); });
    function clearPhoto() { S.photo = null; photo.hidden = true; canvas.hidden = false; widthRow.hidden = true; stage.classList.remove('photo'); file.value = ''; layout(); }
    frameSel.addEventListener('change', () => { if (S.sel) { S.sel.frame = frameSel.value; layout(); } });
    document.getElementById('viz-remove').addEventListener('click', () => remove(S.sel));
    document.getElementById('viz-guides').addEventListener('change', e => stage.classList.toggle('no-guides', !e.target.checked));
    document.getElementById('viz-save').addEventListener('click', save);
    stage.addEventListener('pointerdown', e => { if (e.target === stage || e.target === canvas || e.target === photo || e.target === layer) select(null); });
    stage.addEventListener('keydown', e => {
      if (!S.sel) return; const st = e.shiftKey ? 6 : 1;
      const m = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, st], ArrowDown: [0, -st] }[e.key];
      if (m) { e.preventDefault(); S.sel.x += m[0]; S.sel.y += m[1]; layout(); }
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(S.sel); }
    });
    new ResizeObserver(() => { drawWall(); layout(); }).observe(stage);
  }
  const clampNum = (v, a, b) => Math.max(a, Math.min(b, v));

  return { init, add, open(id) { document.getElementById('casita').scrollIntoView({ behavior: 'smooth' }); add(id); } };
})();
