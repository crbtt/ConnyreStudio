/* Page wiring: Shop the Gallery, take-it-down panel, inquire, sign-up. */

// Set this to a form endpoint (Formspree, Buttondown, etc.) when one exists.
// Until then the sign-up opens a prefilled email so nothing is lost.
const SIGNUP_ENDPOINT = '';

(() => {
  Interior.init();
  Scene.init();
  Creatures.init();
  Viz.init();
  Cat.init();
  Hares.init();

  // Shop the Gallery: three dropdowns. Each holds the works of its series, two rows
  // at a time behind "See more"; an empty series just says "Coming soon".
  const status = w => w.sold ? 'sold' : 'available';
  document.querySelectorAll('.drawer').forEach(d => {
    const body = d.querySelector('.drawer-body'), works = WORKS.filter(w => w.series === d.dataset.series);
    if (!works.length) { body.innerHTML = '<p class="soon">Coming soon</p>'; return; }
    const grid = document.createElement('div');
    grid.className = 'sheets'; grid.id = `${d.id}-sheets`;
    works.forEach(w => {
      const b = document.createElement('button');
      b.className = 'sheet';
      b.dataset.work = w.id;
      b.setAttribute('aria-label', `${w.title}, ${w.year}, ${status(w)}. Open details`);
      b.innerHTML = `<img src="${w.src}" alt="" loading="lazy"><div class="sheet-cap"><span>${w.caption}</span><i>${w.year}</i></div>`
        + (w.sold ? '<span class="tag sold-tag" aria-hidden="true">Sold</span>' : '<span class="tag avail" aria-hidden="true">Available</span>');
      grid.appendChild(b);
    });
    const more = document.createElement('button');
    more.className = 'see-more mono';
    more.setAttribute('aria-controls', grid.id);
    body.append(grid, more);
    let expanded = false;
    function fit() {
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
      if (!d.open || !cols) return; // closed dropdowns have no layout; refit on toggle
      const limit = cols * 2;
      [...grid.children].forEach((c, i) => { c.hidden = !expanded && i >= limit; });
      more.hidden = works.length <= limit;
      more.textContent = expanded ? 'See fewer' : 'See more';
      more.setAttribute('aria-expanded', expanded);
    }
    more.addEventListener('click', () => {
      expanded = !expanded; fit();
      if (!expanded) d.scrollIntoView({ block: 'start' });
    });
    d.addEventListener('toggle', fit);
    new ResizeObserver(fit).observe(grid);
    fit();
  });

  // The skip link, "Work" and "All 30 works" open 30x30 Studies and land on it.
  const studies = document.getElementById('studies');
  function toStudies() {
    studies.open = true;
    studies.scrollIntoView({ block: 'start' });
    studies.querySelector('summary').focus({ preventScroll: true });
  }
  document.addEventListener('click', e => {
    if (e.target.closest('a[href="#shop"]')) { e.preventDefault(); history.replaceState(null, '', '#shop'); toStudies(); }
  });
  if (location.hash === '#shop') requestAnimationFrame(toStudies);

  // take-it-down panel
  const panel = document.getElementById('panel');
  let current = null;
  function open(id) {
    const w = WORK[id]; if (!w) return; current = w;
    document.getElementById('panel-img').src = w.src;
    document.getElementById('panel-img').alt = w.title;
    document.getElementById('panel-cap').textContent = w.caption;
    document.getElementById('panel-year').textContent = w.year;
    document.getElementById('panel-sold-tag').hidden = !w.sold;
    document.getElementById('panel-avail').hidden = w.sold;
    document.getElementById('panel-specs').textContent = [w.medium, w.size && `${w.size}″ × ${w.size}″`, w.year].filter(Boolean).join(' · ');
    document.getElementById('panel-meta').textContent = SERIES[w.series].name;
    document.getElementById('panel-title').textContent = w.title;
    // a sold work can't be bought: no Buy now button, only the Sold tag
    const buy = document.getElementById('panel-buy'); buy.href = BUY(w); buy.hidden = w.sold;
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

  document.getElementById('year').textContent = new Date().getFullYear();


  // Good Company
  const form = document.getElementById('signup'), msg = form.querySelector('.msg'), email = form.querySelector('input');
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-signup]')) return;
    e.preventDefault();
    document.getElementById('good-company').scrollIntoView({ block: 'start' });
    email.focus({ preventScroll: true });
  });
  // the welcome postcard: opens once an email is in
  const welcome = document.getElementById('welcome');
  const welcomeIn = note => { form.reset(); msg.textContent = note; welcome.showModal(); };
  welcome.addEventListener('click', e => { if (e.target === welcome || e.target.closest('[data-close]')) welcome.close(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!email.checkValidity() || !email.value) { msg.textContent = 'That email doesn’t look quite right.'; email.focus(); return; }
    const address = email.value;
    if (!SIGNUP_ENDPOINT) {
      welcomeIn('Your email app should open with a note to Connyre.');
      location.href = `mailto:howdy@connyre.studio?subject=${encodeURIComponent('Good Company')}&body=${encodeURIComponent(`Please add me to Good Company: ${address}`)}`;
      return;
    }
    try {
      const r = await fetch(SIGNUP_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ email: address }) });
      if (!r.ok) throw 0;
      welcomeIn('You’re in. Watch the mailbox.');
    } catch { msg.textContent = 'That didn’t go through. Try again, or write to howdy@connyre.studio.'; }
  });
})();
