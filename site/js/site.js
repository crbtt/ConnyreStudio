/* Page wiring: Shop the Gallery, take-it-down panel, inquire, sound, sign-up. */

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
  // Each dropdown's sync() draws it from WORKS and, after the live Shopify catalogue
  // arrives, patches the cards in place (titles, Sold/Available, new pieces).
  const tagHTML = w => w.sold ? '<span class="tag sold-tag" aria-hidden="true">Sold</span>' : '<span class="tag avail" aria-hidden="true">Available</span>';
  function card(w) {
    const b = document.createElement('button');
    b.className = 'sheet';
    b.dataset.work = w.id;
    // (the spaces between elements don't render, but let the card's text read "Title 2026 Sold")
    b.innerHTML = `<img src="${esc(Art.url(w.src))}" alt="" loading="lazy" decoding="async"> <div class="sheet-cap"><span></span> <i></i></div> ` + tagHTML(w);
    Art.fallback(b.querySelector('img'), w.src);
    return patch(b, w);
  }
  function patch(b, w) {
    // The name starts with the card's visible text (WCAG 2.5.3), then says which plate
    // an untitled work is: "2026 Available. Plate 7. Open details".
    b.setAttribute('aria-label', `${w.caption ? `${w.caption} ` : ''}${w.year} ${w.sold ? 'Sold' : 'Available'}. ${w.titled ? '' : `${w.title}. `}Open details`);
    b.querySelector('.sheet-cap span').textContent = w.caption;
    b.querySelector('.sheet-cap i').textContent = w.year;
    const tag = b.querySelector('.tag');
    if (tag.classList.contains('sold-tag') !== !!w.sold) tag.outerHTML = tagHTML(w);
    return b;
  }
  const drawers = [...document.querySelectorAll('.drawer')].map(d => {
    const body = d.querySelector('.drawer-body');
    const grid = document.createElement('div');
    grid.className = 'sheets'; grid.id = `${d.id}-sheets`;
    const more = document.createElement('button');
    more.className = 'see-more mono';
    more.setAttribute('aria-controls', grid.id);
    let expanded = false, count = 0;
    function fit() {
      const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length;
      if (!d.open || !cols) return; // closed dropdowns have no layout; refit on toggle
      const limit = cols * 2;
      [...grid.children].forEach((c, i) => { c.hidden = !expanded && i >= limit; });
      more.hidden = count <= limit;
      more.textContent = expanded ? 'See fewer' : 'See more';
      more.setAttribute('aria-expanded', expanded);
    }
    function sync() {
      const works = WORKS.filter(w => w.series === d.dataset.series);
      count = works.length;
      if (!works.length) { body.innerHTML = '<p class="soon">Coming soon</p>'; return; }
      if (grid.parentNode !== body) { body.textContent = ''; body.append(grid, more); }
      const have = new Map([...grid.children].map(c => [c.dataset.work, c]));
      works.forEach((w, i) => {
        const b = have.has(w.id) ? patch(have.get(w.id), w) : card(w);
        have.delete(w.id);
        if (grid.children[i] !== b) grid.insertBefore(b, grid.children[i] || null);
      });
      have.forEach(c => c.remove()); // works that moved to another dropdown
      fit();
    }
    more.addEventListener('click', () => {
      expanded = !expanded; fit();
      if (!expanded) d.scrollIntoView({ block: 'start' });
    });
    d.addEventListener('toggle', fit);
    new ResizeObserver(fit).observe(grid);
    sync();
    return sync;
  });

  // Titles under the nicho paintings and in their labels, when Shopify names a work.
  function syncNichos() {
    document.querySelectorAll('.nicho > .work-hit[data-work]').forEach(hit => {
      const w = WORK[hit.dataset.work], t = hit.parentElement.querySelector('.niche-title'); if (!w) return;
      if (t) { t.className = w.titled ? 'niche-title' : 'niche-title is-plate'; t.textContent = w.titled ? `“${w.title}”` : w.title; }
      const label = w.n ? `${w.title}, Plate ${w.n}` : w.title;
      hit.setAttribute('aria-label', `${label}. Open details`);
      const art = hit.parentElement.querySelector('img.art'); if (art) art.alt = label;
    });
  }
  function syncAll() { drawers.forEach(f => f()); syncNichos(); Viz.sync(); if (panel.open && current) open(current.id); }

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
  const buy = document.getElementById('panel-buy');
  let current = null;
  function open(id) {
    const w = WORK[id]; if (!w) return; current = w;
    Art.set(document.getElementById('panel-img'), w.src);
    document.getElementById('panel-img').alt = w.title;
    document.getElementById('panel-cap').textContent = w.caption;
    document.getElementById('panel-year').textContent = w.year;
    document.getElementById('panel-sold-tag').hidden = !w.sold;
    document.getElementById('panel-avail').hidden = w.sold;
    document.getElementById('panel-specs').textContent = [w.medium, w.size && `${w.size}″ × ${w.size}″`, w.year].filter(Boolean).join(' · ');
    document.getElementById('panel-meta').textContent = SERIES[w.series].name;
    document.getElementById('panel-title').textContent = w.title;
    // A sold work can't be bought: no Buy now button, only the Sold tag. With a Shopify
    // store, Buy now goes to checkout and shows only for works with a live product;
    // without one it opens the prefilled email, as before.
    if (Shop.configured) { buy.href = `#work/${w.no}`; buy.hidden = w.sold || !w.variant; }
    else { buy.href = BUY(w); buy.hidden = w.sold; }
    if (buy.getAttribute('aria-busy') !== 'true') buy.removeAttribute('aria-disabled');
    if (!panel.open) panel.showModal();
    history.replaceState(null, '', `#work/${w.no}`);
  }
  panel.addEventListener('close', () => history.replaceState(null, '', location.pathname));
  panel.querySelector('.panel-close').addEventListener('click', () => panel.close());
  panel.addEventListener('click', e => { if (e.target === panel) panel.close(); });
  document.getElementById('panel-viz').addEventListener('click', () => { panel.close(); Viz.open(current.id); });

  // Buy now with a store: one cart with this one piece, then Shopify's checkout page.
  // The button is busy (and ignores more clicks) while the cart is made. If someone
  // bought the piece first, it turns Sold here.
  const busy = on => { if (on) { buy.setAttribute('aria-busy', 'true'); buy.setAttribute('aria-disabled', 'true'); } else { buy.removeAttribute('aria-busy'); buy.removeAttribute('aria-disabled'); } };
  buy.addEventListener('click', async e => {
    if (!Shop.configured) return; // the prefilled email link
    e.preventDefault();
    const w = current;
    if (!w || !w.variant || w.sold || buy.getAttribute('aria-busy') === 'true') return;
    busy(true);
    const r = await Shop.checkout(w.variant);
    if (r.url) { location.assign(r.url); return; } // stays busy until the page goes
    busy(false);
    if (r.soldOut) { w.sold = true; w.variant = null; syncAll(); }
    else console.warn('Shop: checkout could not start.', r.error);
  });
  addEventListener('pageshow', e => { if (e.persisted) busy(false); }); // back from checkout

  document.addEventListener('click', e => {
    const hit = e.target.closest('[data-work]'); if (hit) { e.preventDefault(); open(hit.dataset.work); return; }
    const inq = e.target.closest('[data-inquire]'); if (inq) { inq.href = INQUIRE(WORK[inq.dataset.inquire]); return; }
    const viz = e.target.closest('[data-visualize]'); if (viz) Viz.open(viz.dataset.visualize);
  });
  // #work/07 opens a painting; #work/<handle> opens a piece that only exists in Shopify.
  const openFromHash = () => {
    const m = location.hash.match(/^#work\/([\w-]+)/); if (!m) return false;
    const key = /^\d+$/.test(m[1]) ? m[1].padStart(2, '0') : m[1];
    const w = WORKS.find(x => x.no === key); if (w) open(w.id);
    return !!w;
  };
  const deepLinked = /^#work\//.test(location.hash) && !openFromHash();

  // The live catalogue: drawn over the built-in list once it arrives. With no store,
  // or if Shopify is slow or down, the page stays as data.js drew it.
  Shop.load().then(products => {
    if (!products) return;
    applyLive(products);
    syncAll();
    if (deepLinked && !panel.open) openFromHash();
  });

  // The browser's toolbar colour follows the sky of the light setting.
  const theme = document.querySelector('meta[name="theme-color"]');
  const skyTone = () => { const c = getComputedStyle(document.documentElement).getPropertyValue('--sky-top').trim(); if (c) theme.content = c; };
  new MutationObserver(skyTone).observe(document.documentElement, { attributes: true, attributeFilter: ['data-hour'] });
  skyTone();

  document.getElementById('year').textContent = new Date().getFullYear();

  // sound
  const snd = document.querySelector('.sound');
  snd.addEventListener('click', () => { const on = Sound.toggle(); snd.setAttribute('aria-pressed', on); snd.textContent = on ? 'Sound on' : 'Sound off'; });

  // Good Company
  const form = document.getElementById('signup'), msg = form.querySelector('.msg'), email = form.querySelector('input');
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-signup]')) return;
    e.preventDefault();
    document.getElementById('good-company').scrollIntoView({ block: 'start' });
    email.focus({ preventScroll: true });
  });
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
