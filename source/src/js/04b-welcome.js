/* ---------- Home: the first page (first visit, and the Sky Guide name in the top bar) ----------
   The real sky over a full-screen picture, the three sections, and Orion as seven cultures saw it. */
const WELCOME = (() => {
  const T = {
    en: {h: 'One Sky. Many Stories.', p: 'Discover the universe through astronomy, history, and the stories different civilizations saw among the stars.',
      go1: 'Explore the stories', go2: 'Open the sky map', cap: 'Orion and the Orion Nebula, drawn from the real star catalogue',
      doors: [['culture', 'Stories', 'How seven civilizations read the night', 'Figures, star names, myths and poems from seven traditions.'],
              ['science', 'Science', 'Stars, planets and the universe', 'All 88 constellations, the Solar System, deep sky and cosmology.'],
              ['astro', 'Tonight', 'Your sky, planned', 'Plan a night and the Sky calendar. Everything you add with + My night is here.']],
      fe: 'Featured story', ft: 'Seven civilizations. One constellation.', fp: 'The same bright stars rise over Riyadh, Athens, Thebes and Xi’an. Choose a culture to see what its people saw.',
      read: 'Read the full story of Orion', fact: 'The light from Rigel left it around 860 years ago.', factP: 'Every story sits next to the science: distances, sizes, colours and what each star really is.',
      f1: 'light-years to Rigel', f2: 'surface of Betelgeuse, a red supergiant', close: 'Close', enter: 'Enter Sky Guide', enterS: 'Enter'},
    ar: {h: 'سماء واحدة. حكايات كثيرة.', p: 'اكتشف الكون من خلال علم الفلك والتاريخ والحكايات التي رأتها الحضارات المختلفة في النجوم.',
      go1: 'استكشف الحكايات', go2: 'افتح خريطة السماء', cap: 'الجبار وسديم الجبار، مرسومان من فهرس النجوم الحقيقي',
      doors: [['culture', 'القصص', 'كيف قرأت سبع حضارات الليل', 'صور ونجوم وأساطير وأشعار من سبعة تقاليد.'],
              ['science', 'العلوم', 'النجوم والكواكب والكون', 'الكوكبات الثماني والثمانون، والمجموعة الشمسية، والأجرام العميقة، وعلم الكون.'],
              ['astro', 'الليلة', 'سماؤك، مخطّط لها', '«خطّط لليلتك» و«تقويم السماء». وكل ما تضيفه بزر «+ ليلتي» تجده هنا.']],
      fe: 'حكاية مختارة', ft: 'سبع حضارات. كوكبة واحدة.', fp: 'النجوم اللامعة نفسها تطلع فوق الرياض وأثينا وطيبة وشيان. اختر حضارة لترى ما رآه أهلها.',
      read: 'اقرأ حكاية الجبار كاملة', fact: 'الضوء الذي تراه من رجل الجبار خرج منه قبل نحو 860 سنة.', factP: 'كل حكاية بجانبها العلم: المسافات والأحجام والألوان وحقيقة كل نجم.',
      f1: 'سنة ضوئية إلى رجل الجبار', f2: 'حرارة سطح منكب الجوزاء، عملاق أحمر', close: 'إغلاق', enter: 'ادخل دليل السماء', enterS: 'ادخل'}};
  let el = null, back = null, cul = 'arab';
  const seen = () => { try { return localStorage.getItem('osms-welcome') === '1'; } catch (e) { return true; } };
  const mark = () => { try { localStorage.setItem('osms-welcome', '1'); } catch (e) {} };
  const red = () => document.documentElement.getAttribute('data-skin') === 'red';
  // one culture's figure on the photographed Orion
  function overlay(k) {
    const O = HOME_ORI, st = O.stars;
    const lines = (src, only) => Object.entries(src).filter(([c]) => !only || only.includes(c)).map(([, v]) => v.segs.map(p => `<polyline points="${p}"/>`).join('')).join('');
    const imgs = src => red() ? '' : Object.entries(src).filter(([, v]) => v.art).map(([c, v]) => `<image href="art/${v.art[0]}" width="${v.art[1]}" height="${v.art[2]}" transform="matrix(${v.art[3].join(' ')})" opacity="${c === 'Ori' ? .75 : .35}"/>`).join('');
    const ring = (n, r, c) => `<circle cx="${st[n][0]}" cy="${st[n][1]}" r="${r}"${c ? ` stroke="${c}"` : ''}/>`;
    const belt = () => ['Alnilam', 'Alnitak', 'Mintaka'].map(n => ring(n, 22)).join('');
    const g = (col, inner, w = 2.4) => `<g fill="none" stroke="${red() ? 'var(--accent)' : col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
    switch (k) {
      case 'arab': return `<g>${imgs(O.s)}</g>` + g('#d8b46a', lines(O.s));
      case 'greek': return `<g>${imgs(O.w)}</g>` + g('#7fa9ec', lines(O.w));
      case 'egypt': return g('#4dbfb0', lines(O.w, ['Ori']));
      case 'china': return g('#e8776f', belt());
      case 'japan': return g('#a893e6', lines(O.w, ['Ori']), 2) + g('#e8776f', ring('Betelgeuse', 26), 2.8) + g('#dde6f7', ring('Rigel', 26), 2.8);
      case 'india': return g('#ee9a5c', ring('Meissa', 30) + belt());
      case 'safrica': return g('#9cc46b', belt() + ring('Betelgeuse', 26));
    }
    return '';
  }
  function feature() {
    const ar = state.lang === 'ar', c = HOME_ORI.cul.find(x => x.k === cul), t = T[ar ? 'ar' : 'en'];
    el.querySelectorAll('[data-hc]').forEach(b => b.setAttribute('aria-selected', b.dataset.hc === cul));
    el.querySelector('.hm-art').innerHTML = overlay(cul);
    el.querySelector('.hm-story').innerHTML = `<span class="hm-k" style="color:${c.col}">${ar ? c.nar : c.n}</span><h3>${ar ? c.seenar : c.seen}</h3>
      <p class="hm-line">${ar ? c.linear : c.line}</p><p class="hm-p">${ar ? c.storyar : c.story}</p><a class="hm-read" href="#Ori-${cul}" data-hgo>${t.read}</a>`;
    el.querySelector('[data-hgo]').addEventListener('click', hide);
  }
  function html() {
    const ar = state.lang === 'ar', t = T[ar ? 'ar' : 'en'];
    const ic = {culture: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5v14c-2.5-1.5-5.5-1.5-8 0zM20 5.5C17.5 4 14.5 4 12 5.5v14c2.5-1.5 5.5-1.5 8 0z"/>',
      science: '<circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/>', astro: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'};
    const pic = {culture: '<img class="hm-dimg" src="art/s/Ori.webp" alt="" loading="lazy">', science: '<img class="hm-dimg hm-dph" src="art/home/orion.webp" alt="" loading="lazy">', astro: '<span class="hm-dome" aria-hidden="true"></span>'};
    return `<div class="hm"${ar ? ' dir="rtl" lang="ar"' : ''}>
      <div class="hm-bar"><span class="hm-brand"><svg class="b-logo" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10.5" stroke="#9DBDF0" stroke-width="1.2"/><path d="M12 5.5l1.3 4.2 4.2 1.3-4.2 1.3-1.3 4.2-1.3-4.2-4.2-1.3 4.2-1.3z" fill="#E3C27C"/></svg> ${ar ? 'دليل السماء' : 'Sky Guide'}</span>
        <span class="hm-tools"><span class="hlang" role="group" aria-label="Language"><button type="button" data-wlang="en" aria-pressed="${!ar}">EN</button><button type="button" data-wlang="ar" lang="ar" aria-pressed="${ar}">عربي</button></span>
        <button type="button" class="hm-x" data-wx><span class="hm-lg">${t.enter}</span><span class="hm-sm" aria-hidden="true">${t.enterS}</span></button></span></div>
      <section class="hm-hero"><img class="hm-sky" src="art/home/hero.webp" alt="">
        <div class="hm-in"><h2 id="wel-h">${t.h}</h2><p>${t.p}</p>
          <div class="hm-cta"><button type="button" class="hm-pri" data-wsec="culture">${t.go1}</button><button type="button" class="hm-sec" data-wpsky>${t.go2}</button></div></div>
        <p class="hm-cap">${t.cap}</p></section>
      <div class="hm-wrap">
        <div class="hm-doors">${t.doors.map(([id, k, h, d]) => `<button type="button" class="hm-door" data-wsec="${id}" style="--sc:var(--s-${id})">${pic[id]}<span class="hm-shade" aria-hidden="true"></span>
          <span class="hm-dk"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">${ic[id]}</svg>${k}</span><b>${h}</b><small>${d}</small></button>`).join('')}</div>
        <div id="hx-tonight"></div>
        ${EVENTS.homeHTML()}<div id="hx-tl"></div>
        <section class="hm-feat"><p class="hm-eb">${t.fe}</p><h3 class="hm-ft">${t.ft}</h3><p class="hm-fp">${t.fp}</p>
          <div class="hm-chips" role="tablist">${HOME_ORI.cul.map(c => `<button type="button" role="tab" data-hc="${c.k}" aria-selected="${c.k === cul}"><span style="background:${c.col}"></span>${ar ? c.nar : c.n}</button>`).join('')}</div>
          <div class="hm-fg"><div class="hm-plate"><img src="art/home/orion.webp" alt=""><svg class="hm-art" viewBox="0 0 1600 1200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Orion"></svg></div><article class="hm-story" aria-live="polite"></article></div></section>
        ${HOMEX.stripHTML()}
        <section class="hm-facts"><div class="hm-fact"><h3>${t.fact}</h3><p>${t.factP}</p></div>
          <div class="hm-stat"><b>863</b><span>${t.f1}</span></div><div class="hm-stat"><b>3,800 K</b><span>${t.f2}</span></div></section>
      </div></div>`;
  }
  function draw() {
    el.innerHTML = html(); el.scrollTop = 0;
    el.querySelectorAll('[data-wsec]').forEach(b => b.addEventListener('click', () => { const sec = b.dataset.wsec; hide(); goSection(sec); window.scrollTo({top: 0}); }));
    el.querySelector('[data-wpsky]').addEventListener('click', () => { hide(); DOME.open(); });
    el.querySelectorAll('[data-hc]').forEach(b => b.addEventListener('click', () => { cul = b.dataset.hc; feature(); }));
    el.querySelectorAll('[data-wlang]').forEach(b => b.addEventListener('click', () => { state.lang = b.dataset.wlang; try { localStorage.setItem('osms-lang', state.lang); } catch (e) {} draw(); try { buildList(document.getElementById('q').value); render(); } catch (e) {} }));
    el.querySelector('[data-wx]').addEventListener('click', hide);
    feature(); EVENTS.fillHome(); HOMEX.fill(el);
    if (!el._hx) el._hx = 1, el.addEventListener('click', e => {
      if (e.target.closest('[data-hxsky]')) { hide(); DOME.open(); }
      else if (e.target.closest('[data-hxplace]')) EVENTS.openPlace();
      else if (e.target.closest('[data-hxgo]')) hide();
    });
  }
  function key(ev) { if (ev.key === 'Escape') hide(); }
  function show() {
    if (el) return;
    back = document.activeElement;
    el = document.createElement('div'); el.id = 'welcome'; el.className = 'welcome'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'wel-h');
    document.body.appendChild(el); document.documentElement.classList.add('wel-open');
    draw(); document.addEventListener('keydown', key);
    const f = el.querySelector('.hm-pri'); if (f) f.focus({preventScroll: true});
  }
  function hide() {
    if (!el) return; mark();
    el.remove(); el = null; document.documentElement.classList.remove('wel-open'); document.removeEventListener('keydown', key);
    if (back && back.focus && back !== document.body) back.focus({preventScroll: true});
    setTimeout(() => { try { TOUR.note(); } catch (e) {} }, 600);
  }
  // the site opens on the home page, unless a link named a particular page
  function first(hadHash) { if (!hadHash) show(); }
  return {show, hide, first, open: () => !!el, overlay, el: () => el};
})();
