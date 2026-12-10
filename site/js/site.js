/* Page wiring: flat file, take-it-down panel, inquire, sound, sign-up. */

// Set this to a form endpoint (Formspree, Buttondown, etc.) when one exists.
// Until then the sign-up opens a prefilled email so nothing is lost.
const SIGNUP_ENDPOINT = '';

(() => {
  Interior.init();
  Scene.init();
  Creatures.init();
  Viz.init();

  // flat file
  const sheets = document.getElementById('sheets');
  WORKS.forEach(w => {
    const b = document.createElement('button');
    b.className = 'sheet';
    b.dataset.work = w.id;
    b.setAttribute('aria-label', `No. ${w.no}, ${w.title}. Open details`);
    b.innerHTML = `<img src="${w.src}" alt="${w.title}" loading="lazy"><div class="sheet-cap"><i>No. ${w.no}</i><span>${w.titled ? w.title : ''}</span><i>Connyre</i></div><span class="chop" aria-hidden="true">C</span>`;
    sheets.appendChild(b);
  });

  // take-it-down panel
  const panel = document.getElementById('panel');
  let current = null;
  function open(id) {
    const w = WORK[id]; if (!w) return; current = w;
    document.getElementById('panel-img').src = w.src;
    document.getElementById('panel-img').alt = w.title;
    document.getElementById('panel-no').textContent = `No. ${w.no}`;
    document.getElementById('panel-plate').textContent = `Plate ${w.n}`;
    document.getElementById('panel-meta').textContent = `No. ${w.no} · Plate ${w.n}`;
    document.getElementById('panel-title').textContent = w.title;
    document.getElementById('panel-inquire').href = INQUIRE(w);
    if (!panel.open) panel.showModal();
    history.replaceState(null, '', `#work/${w.no}`);
  }
  panel.addEventListener('close', () => history.replaceState(null, '', location.pathname));
  panel.querySelector('.panel-close').addEventListener('click', () => panel.close());
  panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
  document.getElementById('panel-viz').addEventListener('click', () => { panel.close(); Viz.open(current.id); });
  document.addEventListener('click', e => {
    const hit = e.target.closest('[data-work]'); if (hit) { e.preventDefault(); open(hit.dataset.work); return; }
    const inq = e.target.closest('[data-inquire]'); if (inq) { inq.href = INQUIRE(WORK[inq.dataset.inquire]); return; }
    const viz = e.target.closest('[data-visualize]'); if (viz) Viz.open(viz.dataset.visualize);
  });
  const m = location.hash.match(/^#work\/(\d+)/);
  if (m) { const w = WORKS.find(x => x.no === m[1].padStart(2, '0')); if (w) open(w.id); }

  // sound
  const snd = document.querySelector('.sound');
  snd.addEventListener('click', () => { const on = Sound.toggle(); snd.setAttribute('aria-pressed', on); snd.textContent = on ? 'Sound on' : 'Sound off'; });

  // Good Company
  const form = document.getElementById('signup'), msg = form.querySelector('.msg'), email = form.querySelector('input');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!email.checkValidity() || !email.value) { msg.textContent = 'That email doesn’t look quite right.'; email.focus(); return; }
    if (!SIGNUP_ENDPOINT) {
      location.href = `mailto:howdy@connyre.studio?subject=${encodeURIComponent('Good Company')}&body=${encodeURIComponent(`Please add me to Good Company: ${email.value}`)}`;
      msg.textContent = 'Your email app should open with a note to Connyre.';
      return;
    }
    try {
      const r = await fetch(SIGNUP_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: email.value }) });
      if (!r.ok) throw 0;
      msg.textContent = 'You’re in. Watch the mailbox.'; form.reset();
    } catch { msg.textContent = 'That didn’t go through. Try again, or write to howdy@connyre.studio.'; }
  });
})();
