/* Try it in your casita.
   Hang pieces at true scale on a generated adobe wall or on a photo of your
   own wall (read locally with FileReader; never uploaded). Drag to move,
   arrow keys to nudge, Delete to take down. “Save picture” renders a PNG. */

const Viz = (() => {
  const stage = document.getElementById('viz-stage'), canvas = document.getElementById('viz-wall'), photo = document.getElementById('viz-photo');
  const layer = document.getElementById('viz-pieces'), eye = document.getElementById('viz-eye'), ruler = document.getElementById('viz-ruler');
  const empty = document.getElementById('viz-empty'), selBox = document.getElementById('viz-sel'), selName = document.getElementById('viz-sel-name');
  const sizeSel = document.getElementById('viz-size'), frameSel = document.getElementById('viz-frame');
  const lightLayer = document.createElement('div'); lightLayer.className = 'viz-light'; stage.insertBefore(lightLayer, layer);

  const LIGHTS = {
    noon:  { az: 290, el: 50, overlay: 'linear-gradient(100deg, rgba(255,250,235,0), rgba(255,250,235,0))', sh: ['6px', '16px', '18px'] },
    dusk:  { az: 345, el: 22, overlay: 'linear-gradient(100deg, rgba(255,150,90,.0) 10%, rgba(255,140,80,.28))', sh: ['-18px', '10px', '16px'] },
    night: { az: 80, el: 35, overlay: 'radial-gradient(ellipse at 50% 30%, rgba(255,200,140,.05), rgba(30,36,70,.55) 75%)', sh: ['0px', '12px', '22px'] },
  };
  const S = { plaster: '#E4C7A3', light: 'noon', photo: null, wallFt: 10, pieces: [], sel: null, wallImg: null };
  const WALL_FT = 13; // width of the generated wall

  const ppi = () => stage.clientWidth / ((S.photo ? S.wallFt : WALL_FT) * 12);
  const floorPx = () => S.photo ? stage.clientHeight : stage.clientHeight * .86;

  async function drawWall() {
    const L = LIGHTS[S.light], dpr = Math.min(2, devicePixelRatio || 1);
    const W = stage.clientWidth, H = stage.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const tile = await Plaster.tile(`viz-${S.plaster}-${S.light}`, { base: S.plaster, light: L, seed: 21, relief: 2, coarse: .01, straw: 420, pebbles: 120, size: 900 });
    const img = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = tile; });
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const tw = 900 * (ppi() / 6); // plaster grain scaled to the wall
    for (let y = 0; y < H; y += tw) for (let x = 0; x < W; x += tw) g.drawImage(img, x, y, tw, tw);
    const fy = H * .86;
    // soft light falloff across the wall
    const lg = g.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, S.light === 'dusk' ? 'rgba(60,30,20,.12)' : 'rgba(255,245,225,.12)'); lg.addColorStop(1, S.light === 'dusk' ? 'rgba(255,170,110,.12)' : 'rgba(60,30,15,.08)');
    g.fillStyle = lg; g.fillRect(0, 0, W, fy);
    const vg = g.createLinearGradient(0, 0, 0, fy); vg.addColorStop(0, 'rgba(60,30,15,.12)'); vg.addColorStop(.3, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,30,15,.14)');
    g.fillStyle = vg; g.fillRect(0, 0, W, fy);
    // saltillo floor in perspective-ish bands
    if (!S.floorImg) S.floorImg = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = Plaster.saltillo(960, 480, 12); });
    g.save(); g.beginPath(); g.rect(0, fy, W, H - fy); g.clip();
    // tiles are 12 in; foreshortened because we are looking across the floor
    const pat = g.createPattern(S.floorImg, 'repeat'), ts = ppi() * 12 / 120;
    g.translate(0, fy); g.scale(ts, ts * .32); g.fillStyle = pat; g.fillRect(0, 0, W / ts, (H - fy) / (ts * .32)); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fg = g.createLinearGradient(0, fy, 0, H); fg.addColorStop(0, 'rgba(30,12,4,.55)'); fg.addColorStop(.25, 'rgba(30,12,4,.1)'); fg.addColorStop(1, 'rgba(255,220,180,.08)');
    g.fillStyle = fg; g.fillRect(0, fy, W, H - fy); g.restore();
    // where the plaster meets the floor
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
    selName.textContent = pc ? `No. ${pc.w.no} · ${pc.w.title}` : 'None yet';
    if (pc) { sizeSel.value = pc.size; frameSel.value = pc.frame; }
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
    const pc = { w, el, size: 12, frame: 'bare', x, y };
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
    if (S.light !== 'noon') { g.globalCompositeOperation = 'multiply'; g.fillStyle = S.light === 'dusk' ? 'rgba(255,170,120,.22)' : 'rgba(60,66,110,.4)'; g.fillRect(0, 0, W, H); }
    c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'connyre-on-my-wall.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
  }

  function pressed(group, btn) { group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn)); }

  function init() {
    const tray = document.getElementById('viz-tray');
    WORKS.forEach(w => {
      const b = document.createElement('button');
      b.innerHTML = `<img src="${w.src}" alt="" loading="lazy"><span>NO. ${w.no}</span>`;
      b.setAttribute('aria-label', `Hang No. ${w.no}, ${w.title}`);
      b.addEventListener('click', () => add(w.id));
      tray.appendChild(b);
    });
    const wp = document.getElementById('viz-wall-pick');
    wp.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pressed(wp, b); S.plaster = b.dataset.plaster; clearPhoto(); drawWall(); });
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
    sizeSel.addEventListener('change', () => { if (S.sel) { S.sel.size = +sizeSel.value; layout(); } });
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
