/* ---------- going back after a link took you to another page ----------
   A tap on a link inside a page (not the section tabs, the row of pages, the constellation list, the settings or the
   cards of the three overview pages)
   that ends on a different page adds a step to the browser's history, so the phone's swipe-back and the browser's
   Back button come back. The step remembers where you were: the page, the Cosmology part, which folds were open,
   the thing you tapped, any pictures you had opened and how far down you were. While you are on the new page a
   pill at the bottom says "← Back to …". Tapping a tab or the list moves on without a step, as before. */
const BACK = (() => {
  const PLAIN = '#top, #subnav, #index, #setpanel, .retpill, .con-tabs';
  let pending = null, popping = 0, pill = null;
  try { history.scrollRestoration = 'manual'; } catch (e) {}
  const card = () => document.getElementById('card');

  // the nearest thing on the page that can be found again after the page is drawn anew
  function anchorOf(el) {
    const c = card(), a = el && el.closest('[data-dso], [data-star]');
    if (!a || !c || !c.contains(a)) return '';
    return a.dataset.dso ? `[data-dso="${CSS.escape(a.dataset.dso)}"]` : `[data-star="${CSS.escape(a.dataset.star)}"]`;
  }
  function snap(el) {
    const c = card(), ds = c ? [...c.querySelectorAll('details')] : [];
    return {hash: location.hash, y: Math.round(scrollY), cos: state.con === 'COS' ? COS_PART : '',
      open: ds.reduce((a, d, i) => (d.open && a.push(i), a), []), at: anchorOf(el),
      pics: c ? [...c.querySelectorAll('[data-dsoimg][aria-expanded="true"]')].map(b => b.dataset.dsoimg) : []};
  }
  // the overview pages of the three sections are a menu, like the tabs: their cards add no step
  const overview = () => state.con === 'CUL' || state.con === 'SCI' || state.cul === 'astro';
  // a link written as #page that this site can open
  const isPage = href => { const h = decodeURIComponent(href.slice(1)); const m = h.match(/^([A-Za-z]+)-([a-z]+)$/);
    return /^(calendar|astro|guide|plan|quiz|guides(-\w+)?|COS-science\/[a-z]+\/\d+)$/.test(h) || !!(m && byKey[m[1]]); };

  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('a[href], button, [role=button], [data-con]');
    if (!t || t.closest(PLAIN) || overview()) { pending = null; return; }
    pending = {s: snap(t), t: Date.now()};
    const href = t.matches('a[href^="#"]') ? t.getAttribute('href') : '';
    if (href.length > 1 && href !== location.hash && isPage(href) && !e.defaultPrevented) { e.preventDefault(); go(href); }
  }, true);

  function open() {   // draw the page the address now names
    if (!readHash()) return false;
    if (!hasLore(state.con, state.cul)) state.con = firstFor(state.cul);
    state.focus = null; buildList(document.getElementById('q').value); render(); return true;
  }
  function step(h) {   // leave a step behind that knows where we were, then move to h
    const s = pending ? pending.s : snap(null); pending = null;
    history.replaceState(Object.assign({}, history.state, {snap: s}), '', location.href);
    history.pushState({from: s}, '', h);
  }
  function go(href) {
    if (conOf(href) && conOf(href) === conOf(location.hash)) { pending = null; history.replaceState(null, '', href); open(); return; }
    step(href);
    if (open()) { const c = card(); if (c && c.getBoundingClientRect().top < 0) window.scrollTo({top: Math.max(0, c.getBoundingClientRect().top + scrollY - 10), behavior: 'instant'}); }
  }
  // writeHash calls this when the page changed: a step after a link inside the page, otherwise the address is only updated
  // the same constellation in another culture (or Science) is the same screen: switching tabs leaves no step
  const conOf = x => { const m = decodeURIComponent(String(x || '').replace(/^#/, '')).match(/^([A-Za-z]+)-[a-z]+$/); return m ? m[1] : null; };
  function write(h) {
    const same = conOf(h) && conOf(h) === conOf(location.hash);
    if (!same && pending && Date.now() - pending.t < 2500 && !popped()) step(h);
    else { pending = null; history.replaceState(null, '', h); }
  }

  const popped = () => Date.now() - popping < 500;   // the hashchange that follows a step back is already handled
  addEventListener('popstate', e => {
    popping = Date.now(); pending = null;
    const s = e.state && e.state.snap;
    if (s && s.cos) { COS_PART = s.cos; try { localStorage.setItem('osms-cos', s.cos); } catch (err) {} }
    if (open() && s) restore(s);
    sync();
  });
  function restore(s) {
    const c = card(); if (!c) return;
    const ds = [...c.querySelectorAll('details')];
    s.open.forEach(i => { if (ds[i]) ds[i].open = true; });
    (s.pics || []).forEach(id => { const b = c.querySelector(`[data-dsoimg="${CSS.escape(id)}"]`); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); });
    const m = /data-dso="([^"]+)"/.exec(s.at || ''); if (m && state.con === 'DSO' && typeof DSO_LAZY !== 'undefined') DSO_LAZY.fillFor(m[1].replace(/\\/g, ''));
    const place = n => {
      const a = s.at && c.querySelector(s.at);
      if (a) { let d = a.closest('details'); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); } a.scrollIntoView({block: 'center', behavior: 'instant'}); }
      else window.scrollTo({top: s.y, behavior: 'instant'});
      if (n < 2) setTimeout(() => place(n + 1), n ? 450 : 120);   // pictures and long lists may still be growing
    };
    requestAnimationFrame(() => place(0));
  }

  // what to call the page you came from, in the language the page is in now
  function label(f, ar) {
    const h = decodeURIComponent((f.hash || '').slice(1));
    if (h === 'astro') return ar ? 'الليلة' : 'Tonight';
    const tool = ASTRO_PAGES.find(p => p[0] === h); if (tool) return tool[ar ? 2 : 1];
    if (/^guides/.test(h)) return ar ? 'للمرشدين' : 'For guides';
    if (/^events\//.test(h)) { const e = EVENTS.byId(h.slice(7)); return e ? EVENTS.title(e) : (ar ? 'ماذا بعد' : "What's next"); }
    const m = h.match(/^([A-Za-z]+)-([a-z]+)/), c = m && byKey[m[1]];
    if (!c) return ar ? 'الصفحة السابقة' : 'the last page';
    const con = m[1], cul = m[2], cn = id => ar ? CUL_NAME_AR[id] : cname(id), nm = ar ? c.ar : c.latin;
    if (con === 'COS') { const p = COS_PARTS.find(x => x.id === f.cos); return nm + (p ? ' · ' + (ar ? p.ar : p.en) : f.cos === 'glo' ? (ar ? ' · المسرد' : ' · Glossary') : ''); }
    if (con === 'CUL') return cn(cul);
    if (cul === 'science') { if (con === 'SCI') return ar ? 'العلوم' : 'Science'; const sp = SCI_PAGES.find(x => x[0] === con); return sp ? sp[ar ? 2 : 1] : nm; }
    return `${nm} · ${cn(cul)}`;
  }
  function sync() {
    const f = history.state && history.state.from;
    if (!f) { if (pill) { pill.remove(); pill = null; } return; }
    const ar = state.lang === 'ar';
    if (!pill) {
      pill = document.createElement('button'); pill.type = 'button'; pill.className = 'retpill';
      pill.innerHTML = '<b aria-hidden="true"></b><span></span>';
      pill.addEventListener('click', () => history.back());
      document.body.appendChild(pill);
    }
    pill.dir = ar ? 'rtl' : 'ltr'; pill.lang = ar ? 'ar' : 'en';
    pill.querySelector('b').textContent = ar ? '→' : '←';
    pill.querySelector('span').textContent = (ar ? 'العودة إلى ' : 'Back to ') + label(f, ar);
  }
  return {write, sync, popped};
})();
