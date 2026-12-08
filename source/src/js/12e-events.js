/* ---------- What's next in the sky: upcoming astronomical events for the chosen place ----------
   Every date is calculated on the device by EPH (05b-events-engine.js); nothing is typed in by hand, so the list keeps itself
   up to date and works offline. The place is the one chosen in the Sky calendar (CAL.st.place), shared by every page; this module
   adds "Use my location" to it. Pages: #events (list, month and year), #events/<id> (one event). The Home page shows the next ones. */
const EVENTS = (() => {
  const VERSION = 3;   // bump when the event list's shape or the engine changes, so cached lists are rebuilt
  const ar = () => state.lang === 'ar', tx = (en, a) => (ar() ? a : en);
  const DAY = 864e5, HR = 36e5, NOW = () => Date.now();

  /* ---- the place: the Sky calendar's place, plus the visitor's own position if they allowed it ---- */
  const MYLOC = 'My location';
  try { const m = JSON.parse(localStorage.getItem('osms-myloc') || 'null'); if (m && isFinite(m.lat) && isFinite(m.lon)) addMyLoc(m); } catch (e) {}
  function addMyLoc(m) {
    const p = {r: MYLOC, en: MYLOC, ar: 'موقعي', lat: +(+m.lat).toFixed(3), lon: +(+m.lon).toFixed(3), tz: m.tz, bortle_est: 5, md: 0};
    const i = CALD.places.findIndex(x => x.en === MYLOC); if (i >= 0) CALD.places[i] = p; else CALD.places.unshift(p);
    if (CALD.regionsAr) CALD.regionsAr[MYLOC] = 'موقعي';
    return p;
  }
  const place = () => { const p = placeObj(); return {...p, name: ar() ? p.ar : p.en}; };
  const tzLbl = tz => { const s = tz < 0 ? '−' : '+', a = Math.abs(tz), h = Math.floor(a), m = Math.round((a - h) * 60); return `UTC${s}${h}${m ? ':' + String(m).padStart(2, '0') : ''}`; };
  // dates and times in the place's own time (the site's places carry a fixed UTC offset)
  const loc = (t, o) => fmtD(t + place().tz * HR, ar() ? 'ar' : 'en', o);
  const fDate = t => loc(t, {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'});
  const fDay = t => loc(t, {day: 'numeric', month: 'long'});
  const fTime = t => loc(t, {hour: '2-digit', minute: '2-digit', hour12: false});
  const fDT = t => loc(t, {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false});
  const localMidnight = t => { const tz = place().tz * HR; return Math.floor((t + tz) / DAY) * DAY - tz; };
  const dayKey = t => new Date(t + place().tz * HR).toISOString().slice(0, 10);
  const compass = az => dirOf(az, ar() ? 'ar' : 'en');

  /* ---- names ---- */
  const PLN = {mercury: ['Mercury', 'عطارد'], venus: ['Venus', 'الزهرة'], mars: ['Mars', 'المريخ'], jupiter: ['Jupiter', 'المشتري'], saturn: ['Saturn', 'زحل'], uranus: ['Uranus', 'أورانوس'], neptune: ['Neptune', 'نبتون']};
  const pn = p => tx(...PLN[p]);
  const STN = {Aldebaran: 'الدبران', Regulus: 'قلب الأسد', Spica: 'السماك الأعزل', Antares: 'قلب العقرب', Pleiades: 'الثريا'};
  const bodyName = (b, planet) => planet ? pn(b) : tx(b, STN[b] || b);
  const ECL = {total: ['Total', 'كلّي'], annular: ['Annular', 'حلقي'], hybrid: ['Hybrid', 'هجين'], partial: ['Partial', 'جزئي'], penumbral: ['Penumbral', 'شبه ظلّي']};
  const CAT = {eclipse: {c: '#e3c27c', en: 'Eclipses', ar: 'الكسوف والخسوف'}, shower: {c: '#9dbdf0', en: 'Meteor showers', ar: 'زخات الشهب'}, planet: {c: '#a893e6', en: 'Planets', ar: 'الكواكب'},
    moon: {c: '#c9d2e3', en: 'The Moon', ar: 'القمر'}, transit: {c: '#ee9a5c', en: 'Transits', ar: 'العبور'}};
  const IC = {
    solar: '<circle cx="12" cy="12" r="7"/><circle cx="14" cy="11" r="6" fill="var(--bg)" stroke="none"/><path d="M12 1.5v2M12 20.5v2M1.5 12h2M20.5 12h2"/>',
    lunar: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16a5 8 0 0 0 0-16z" fill="currentColor" opacity=".45"/>',
    shower: '<path d="M4 4l9 9M9 3l7 7M3 10l6 6M14 14l6 6"/><circle cx="20" cy="20" r="1.2" fill="currentColor"/>',
    planet: '<circle cx="12" cy="12" r="5"/><ellipse cx="12" cy="12" rx="10.5" ry="3.6" transform="rotate(-20 12 12)"/>',
    conj: '<circle cx="8.5" cy="12" r="4"/><circle cx="16.5" cy="10" r="2.6"/>', moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    occ: '<circle cx="11" cy="12" r="7"/><circle cx="18.5" cy="9" r="1.6" fill="currentColor"/>', transit: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="13" r="1.4" fill="currentColor"/><path d="M4 15l16-5" stroke-dasharray="2 2"/>',
    comet: '<circle cx="17" cy="7" r="2.4"/><path d="M15.3 8.7L4 20M14.5 6.5L6 12M17.5 9.5L12 18"/>', star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'};
  const svg = (k, s = 24) => `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
  const kindIc = e => ({phase: 'moon', solar: 'solar', lunar: 'lunar', shower: 'shower', opposition: 'planet', elongation: 'planet', conjunction: 'conj', supermoon: 'moon', moon: 'occ', transit: 'transit'}[e.kind]);

  /* ---- building the list (about half a second of sums), cached for the day ---- */
  let EV = null, BUILT = 0;
  // a stable id from the kind, the body and the UTC day, so a saved event keeps its id when the list is rebuilt
  const idOf = e => [e.kind, e.type || e.planet || (e.planets || []).join('') || e.body || e.sh || '', new Date(e.t).toISOString().slice(0, 10).replace(/-/g, '')].join('-').replace(/[^a-zA-Z0-9-]/g, '');
  // each kind of event is worked out on its own, so one failing does not take the others with it
  let FAILS = [];
  function build() {
    const t0 = NOW() - 120 * DAY, t1 = NOW() + 420 * DAY, far = NOW() + 10 * 365.25 * DAY, out = [];
    const add = e => { e.id = idOf(e); if (!out.some(o => o.id === e.id)) out.push(e); };
    const part = (cat, f) => { try { f(); } catch (x) { console.error(x); FAILS.push(cat); } };
    FAILS = [];
    part('eclipse', () => { for (const e of EPH.eclipses(t0, far)) add({...e, cat: 'eclipse', weight: e.type === 'penumbral' ? 2 : 3, far: e.t > t1}); });
    part('shower', () => { for (const s of EPH.showers(t0, t1)) add({kind: 'shower', sh: s.id, t: s.t, moon: s.moon, cat: 'shower', weight: s.zhr >= 50 ? 2 : 1}); });
    part('planet', () => { for (const p of EPH.planetEvents(t0, t1)) if (p.kind !== 'transit') add({...p, cat: 'planet', weight: p.kind === 'opposition' ? (['mars', 'jupiter', 'saturn'].includes(p.planet) ? 2 : 1) : p.kind === 'conjunction' ? (p.sep < 1 && p.mags.every(m => m < 5) ? 2 : 1) : 1}); });
    part('transit', () => { for (const p of EPH.planetEvents(NOW() - 30 * DAY, far)) if (p.kind === 'transit') add({...p, cat: 'transit', weight: 3, far: p.t > t1}); });
    part('moon', () => {
      for (const s of EPH.supermoons(t0, t1)) add({...s, cat: 'moon', weight: 2});
      for (const m of EPH.moonApproaches(t0, t1)) if (m.sep < 1.2 && m.elong > 12) add({...m, kind: 'moon', cat: 'moon', weight: 1});
      for (const p of EPH.phases(t0, t1)) if (p.k === 0 || p.k === 2) add({kind: 'phase', k: p.k, t: p.t, cat: 'moon', weight: 0, calOnly: true});
    });
    EV = out.sort((a, b) => a.t - b.t); BUILT = NOW(); FAILED = !EV.length;
    if (!FAILS.length) try { localStorage.setItem('osms-ev', JSON.stringify({v: VERSION, at: BUILT, list: EV})); } catch (e) {}
  }
  const failNote = () => FAILS.length ? `<p class="ev-empty">${tx('Some events could not be worked out on this device and are missing: ', 'تعذّر حساب بعض الأحداث على هذا الجهاز فهي غير معروضة: ')}${FAILS.map(c => tx(CAT[c].en, CAT[c].ar)).join(tx(', ', '، '))}. ${tx('Reloading the page may help.', 'قد تساعد إعادة تحميل الصفحة.')}</p>` : '';
  const SH = id => EPH.SHOWERS.find(s => s.id === id);
  function list() {
    if (EV) return EV;
    try { const c = JSON.parse(localStorage.getItem('osms-ev') || 'null'); if (c && c.v === VERSION && NOW() - c.at < DAY && Array.isArray(c.list)) { EV = c.list; BUILT = c.at; return EV; } } catch (e) {}
    try { build(); } catch (e) { console.error(e); EV = []; BUILT = 0; FAILED = true; }
    return EV;
  }
  let FAILED = false;
  // the list is built after the page has drawn, so opening the site never waits for it
  let readyP = null;
  const ready = () => readyP || (readyP = new Promise(res => (window.requestIdleCallback || setTimeout)(() => { list(); res(EV); }, {timeout: 1200})));
  const upcoming = () => list().filter(e => !e.calOnly && e.t > NOW() - 6 * HR);
  const byId = id => list().find(e => e.id === id);

  /* ---- what the chosen place sees ---- */
  const LOCAL = new Map();
  function local(e) {
    const P = place(), key = e.id + '|' + P.lat + ',' + P.lon; if (LOCAL.has(key)) return LOCAL.get(key);
    const sunAlt = t => { const s = EPH.sunEq(t); return EPH.altaz(s.ra, s.dec, t, P.lat, P.lon).alt; };
    let r = {s: 'no'};
    try {
      if (e.kind === 'solar') { const l = EPH.solarLocal(e.t, P.lat, P.lon); r = l.vis === 'none' ? {s: 'no', l} : {s: l.vis === 'partial' ? 'part' : 'yes', l, best: l.max}; }
      else if (e.kind === 'lunar') { const l = EPH.lunarLocal(e, P.lat, P.lon); r = {s: l.vis === 'none' ? 'no' : l.vis.endsWith('-part') ? 'part' : 'yes', l, best: e.t}; }
      else if (e.kind === 'shower') {
        const sh = SH(e.sh), l = EPH.showerLocal({...sh, t: e.t}, P.lat, P.lon);
        if (!l.best) r = {s: 'no', l}; else { const mf = l.best.ma > 0 ? 1 - 0.65 * e.moon : 1; r = {s: l.best.ra > 25 ? 'yes' : 'part', l, best: l.best.t, alt: l.best.ra, rate: Math.max(1, Math.round(l.best.rate * mf)), az: EPH.altaz(sh.ra, sh.dec, l.best.t, P.lat, P.lon).az}; }
      } else if (['opposition', 'conjunction', 'elongation'].includes(e.kind)) {
        const body = e.kind === 'conjunction' ? e.planets[0] : e.planet; let best = null;
        for (let t = e.t - 14 * HR; t <= e.t + 14 * HR; t += 15 * 6e4) {
          const sa = sunAlt(t); if (sa > -6) continue;
          const q = EPH.planetEq(body, t), a = EPH.altaz(q.ra, q.dec, t, P.lat, P.lon), score = e.kind === 'opposition' ? a.alt : Math.min(a.alt, 25);
          if (a.alt > 3 && (!best || score > best.score)) best = {t, alt: a.alt, az: a.az, score};
        }
        r = best ? {s: best.alt > 12 ? 'yes' : 'part', best: best.t, alt: best.alt, az: best.az} : {s: 'no'};
      } else if (e.kind === 'supermoon') {
        const c = EPH.crossings(EPH.moonEq, 0.125, localMidnight(e.t) - 6 * HR, P.lat, P.lon).filter(x => x.up);
        r = c.length ? {s: 'yes', best: c[0].t, rise: true} : {s: 'part', best: e.t};
      } else if (e.kind === 'moon') {
        const l = EPH.moonLocal(e, P.lat, P.lon), bright = e.planet && ['venus', 'jupiter'].includes(e.body);
        const seen = l.alt > 3 && (l.sunAlt < -6 || (bright && l.sunAlt < 20 && l.occult));
        r = {s: seen ? 'yes' : 'no', l, best: l.t, occult: l.occult && seen, alt: l.alt, az: l.az};
      } else if (e.kind === 'transit') { const sa = sunAlt(e.t); r = {s: sa > 5 ? 'yes' : sa > -1 ? 'part' : 'no', best: e.t, alt: sa}; }
    } catch (x) { console.error(x); r = {s: 'no', err: true}; }
    LOCAL.set(key, r); return r;
  }

  /* ---- words ---- */
  function title(e) {
    const sh = e.kind === 'shower' && SH(e.sh);
    switch (e.kind) {
      case 'solar': return tx(`${ECL[e.type][0]} solar eclipse`, `كسوف ${ECL[e.type][1]} للشمس`);
      case 'lunar': return tx(`${ECL[e.type][0]} lunar eclipse`, `خسوف ${ECL[e.type][1]} للقمر`);
      case 'shower': return tx(`${sh.en} meteor shower`, `زخة ${sh.ar}`);
      case 'opposition': return tx(`${pn(e.planet)} at opposition`, `${pn(e.planet)} في التقابل`);
      case 'conjunction': return tx(`${pn(e.planets[0])} and ${pn(e.planets[1])} side by side`, `اقتران ${pn(e.planets[0])} و${pn(e.planets[1])}`);
      case 'elongation': return tx(`${pn(e.planet)} at its farthest from the Sun`, `${pn(e.planet)} في أبعد استطالة عن الشمس`);
      case 'supermoon': return tx('Supermoon', 'القمر العملاق');
      case 'moon': return local(e).occult ? tx(`The Moon covers ${bodyName(e.body, e.planet)}`, `القمر يحجب ${bodyName(e.body, e.planet)}`) : tx(`The Moon passes ${bodyName(e.body, e.planet)}`, `القمر قرب ${bodyName(e.body, e.planet)}`);
      case 'transit': return tx(`Transit of ${pn(e.planet)} across the Sun`, `عبور ${pn(e.planet)} أمام الشمس`);
      case 'phase': return e.k ? tx('Full Moon', 'البدر') : tx('New Moon', 'المحاق');
    }
    return '';
  }
  function localLine(e) {
    const r = local(e), at = r.best ? fTime(r.best) : '', N = place().name, sh = e.kind === 'shower' && SH(e.sh);
    if (r.err) return tx('Could not work out the view from here.', 'تعذّر حساب الرؤية من هنا.');
    switch (e.kind) {
      case 'solar': if (r.s === 'no') return tx(`Not visible from ${N}.`, `لا يُرى من ${N}.`);
        { const v = r.l.vis; return tx(`${ECL[v][0]} from ${N}: ${Math.round(r.l.obs * 100)}% of the Sun covered at ${at}.`, `${ECL[v][1]} من ${N}: يُحجب ${Math.round(r.l.obs * 100)}% من قرص الشمس عند ${at}.`); }
      case 'lunar': if (r.s === 'no') return tx(`The Moon is below the horizon in ${N} at the time.`, `القمر تحت الأفق في ${N} في ذلك الوقت.`);
        return r.s === 'part' ? tx('Only part of it, with the Moon low as it rises or sets.', 'يُرى جزء منه فقط والقمر منخفض عند شروقه أو غروبه.') : tx(`Visible from ${N}; greatest at ${at}.`, `يُرى من ${N}، وذروته عند ${at}.`);
      case 'shower': if (r.s === 'no') return tx(`The radiant stays below the horizon in the dark hours at ${N}.`, `يبقى مركز الإشعاع تحت الأفق في ساعات الظلام في ${N}.`);
        return tx(`Best around ${at}; perhaps ${r.rate} meteors an hour from a dark site. Moon ${Math.round(e.moon * 100)}% lit.`, `أفضل وقت نحو ${at}، وربما ${r.rate} شهابًا في الساعة من موقع مظلم. القمر مضاء ${Math.round(e.moon * 100)}%.`);
      case 'opposition': case 'conjunction': case 'elongation': if (r.s === 'no') return tx('Too low, or too close to the Sun, from here.', 'منخفض جدًا أو قريب جدًا من الشمس من هنا.');
        return tx(`Look ${compass(r.az)} at ${at}, ${Math.round(r.alt)}° up.`, `انظر نحو ${compass(r.az)} عند ${at}، على ارتفاع ${Math.round(r.alt)}°.`);
      case 'supermoon': return r.rise ? tx(`Rises at ${at}, ${e.km.toLocaleString('en')} km away.`, `يشرق عند ${at}، على بعد ${e.km.toLocaleString('en')} كم.`) : tx(`${e.km.toLocaleString('en')} km away.`, `على بعد ${e.km.toLocaleString('en')} كم.`);
      case 'moon': if (r.s === 'no') return tx('Not visible from here: daylight, or below the horizon.', 'لا يُرى من هنا: نهار أو تحت الأفق.');
        return r.occult ? tx(`Hidden behind the Moon from ${N} around ${at}.`, `يختفي خلف القمر من ${N} نحو ${at}.`) : tx(`${r.l.sepDeg.toFixed(1)}° apart at ${at}, ${compass(r.az)}.`, `بينهما ${r.l.sepDeg.toFixed(1)}° عند ${at} نحو ${compass(r.az)}.`);
      case 'transit': return r.s === 'no' ? tx('The Sun is down here at the time.', 'الشمس تحت الأفق هنا في ذلك الوقت.') : tx(`The Sun is up at ${at}. Telescope with a certified solar filter only.`, `الشمس فوق الأفق عند ${at}. بمقراب ومرشح شمسي معتمد فقط.`);
      case 'phase': return '';
    }
    return '';
  }
  function globalLine(e) {
    const sh = e.kind === 'shower' && SH(e.sh);
    switch (e.kind) {
      case 'solar': return tx(`Happens somewhere on Earth at ${fTime(e.t)} (${tzLbl(place().tz)}).`, `يحدث في مكان ما على الأرض عند ${fTime(e.t)} (${tzLbl(place().tz)}).`);
      case 'lunar': return tx('Seen from the whole night side of Earth.', 'يُرى من نصف الأرض الذي يكون فيه الليل.');
      case 'shower': return tx(`Peak ${fDT(e.t)}. Up to ${sh.zhr} an hour in ideal skies. Radiant in ${sh.con}.`, `الذروة ${fDT(e.t)}. حتى ${sh.zhr} شهابًا في الساعة في سماء مثالية. الإشعاع من ${sh.conAr}.`);
      case 'opposition': return tx(`Closest and brightest for the year (magnitude ${e.mag}), up all night.`, `أقرب وألمع ما يكون هذا العام (القدر ${e.mag})، ويبقى طوال الليل.`);
      case 'conjunction': return tx(`${e.sep}° apart in the ${e.east ? 'evening' : 'morning'} sky.`, `بينهما ${e.sep}° في سماء ${e.east ? 'المساء' : 'الصباح'}.`);
      case 'elongation': return tx(`${e.deg}° from the Sun in the ${e.east ? 'evening' : 'morning'} sky.`, `على بعد ${e.deg}° من الشمس في سماء ${e.east ? 'المساء' : 'الصباح'}.`);
      case 'supermoon': return tx(`The full Moon is ${e.km.toLocaleString('en')} km away, near its closest.`, `البدر على بعد ${e.km.toLocaleString('en')} كم، قريبًا من أقرب نقطة له.`);
      case 'moon': return tx(`${e.sep}° apart as seen from Earth's centre; closer, or covered, from some places.`, `بينهما ${e.sep}° من مركز الأرض، وأقرب أو محجوب من بعض الأماكن.`);
      case 'transit': return tx('A small black dot crosses the Sun for several hours.', 'نقطة سوداء صغيرة تعبر قرص الشمس لساعات.');
    }
    return '';
  }
  const visTag = e => { const s = local(e).s; return `<span class="ev-vis ${s}">${s === 'yes' ? tx('Visible from here', 'يُرى من هنا') : s === 'part' ? tx('Partly visible', 'يُرى جزئيًا') : tx('Not visible here', 'لا يُرى هنا')}</span>`; };
  function nextMajor() {
    const up = upcoming().filter(e => e.weight >= 2), ln = up.find(e => local(e).s !== 'no'), g = up[0];
    return {local: ln, global: g && g !== ln && (!ln || g.t < ln.t) ? g : null};
  }
  // sample places where an eclipse can be seen, each worked out on its own (not a map)
  function whereSeen(e) {
    if (e.kind !== 'solar' && e.kind !== 'lunar') return [];
    const want = ['Riyadh', 'Cairo', 'Luxor', 'Amman', 'Dubai', 'Casablanca', 'Istanbul', 'London', 'Madrid', 'Seville', 'Paris', 'Moscow', 'Johannesburg', 'Cape Town', 'Nairobi', 'Lagos', 'Delhi', 'Beijing', 'Tokyo', 'Sydney', 'New York', 'Los Angeles', 'Mexico City', 'Lima', 'São Paulo', 'Buenos Aires', 'Jeddah', 'Tunis'];
    const pts = want.map(n => CALD.places.find(p => p.en === n)).filter(Boolean);
    const out = [];
    for (const c of pts) {
      let v;
      if (e.kind === 'solar') { const l = EPH.solarLocal(e.t, c.lat, c.lon); if (l.vis === 'none') continue; v = l.vis; }
      else { const l = EPH.lunarLocal(e, c.lat, c.lon); if (l.vis === 'none') continue; v = l.vis.replace('-part', ''); }
      out.push([ar() ? c.ar : c.en, v]);
    }
    return out;
  }

  /* ---- pictures drawn from the calculation ---- */
  function art(e) {
    const W = 600, H = 400, r = local(e);
    const stars = Array.from({length: 70}, (_, i) => `<circle cx="${((i * 137.5) % W).toFixed(0)}" cy="${((i * 89.3 + (i % 7) * 31) % H).toFixed(0)}" r="${i % 5 ? .7 : 1.4}" fill="#fff" opacity="${(.25 + (i % 4) * .15).toFixed(2)}"/>`).join('');
    let g = '';
    if (e.kind === 'solar') {
      const l = r.l && r.l.vis !== 'none' ? r.l : null, R = 110, vt = l ? l.vis : e.type, mR = R * (vt === 'annular' ? 0.94 : vt === 'total' ? 1.03 : 1);
      const off = l ? Math.max(0, (1 - l.mag)) * 2 * R : (e.type === 'partial' ? (1 - (e.mag || .5)) * 2 * R : 0);
      g = `<defs><radialGradient id="evsg"><stop offset="60%" stop-color="#ffe6a8"/><stop offset="100%" stop-color="#e3a54a"/></radialGradient><radialGradient id="evco"><stop offset="40%" stop-color="#e3c27c" stop-opacity=".5"/><stop offset="100%" stop-color="#e3c27c" stop-opacity="0"/></radialGradient></defs>
        ${vt === 'total' ? `<circle cx="300" cy="200" r="${R * 1.9}" fill="url(#evco)"/>` : ''}<circle cx="300" cy="200" r="${R}" fill="url(#evsg)"/><circle cx="${(300 + off * .8).toFixed(1)}" cy="${(200 - off * .6).toFixed(1)}" r="${mR.toFixed(1)}" fill="#060a14"/>`;
    } else if (e.kind === 'lunar') {
      const d = (1 - Math.max(-.6, Math.min(1.4, e.umag))) * 60;
      g = `<circle cx="300" cy="200" r="150" fill="#1a1020" opacity=".55"/><circle cx="300" cy="200" r="88" fill="#3a0f12" opacity=".8"/><circle cx="${300 + d}" cy="${200 - d * .5}" r="54" fill="${e.type === 'total' ? '#b5523b' : e.type === 'partial' ? '#c9b49a' : '#ddd6cc'}"/>`;
    } else if (e.kind === 'shower') {
      g = Array.from({length: 16}, (_, i) => { const a = (i * 23 + 10) * Math.PI / 180, r1 = 30 + (i % 4) * 22, r2 = r1 + 60 + (i % 3) * 40; return `<line x1="${(300 + Math.cos(a) * r1).toFixed(0)}" y1="${(130 + Math.sin(a) * r1).toFixed(0)}" x2="${(300 + Math.cos(a) * r2).toFixed(0)}" y2="${(130 + Math.sin(a) * r2).toFixed(0)}" stroke="#cfe0ff" stroke-width="${i % 3 ? 1.2 : 2}" stroke-linecap="round" opacity="${.35 + (i % 4) * .15}"/>`; }).join('') + '<circle cx="300" cy="130" r="4" fill="#9dbdf0"/>';
    } else if (e.kind === 'conjunction') {
      const s = Math.min(160, 30 + e.sep * 70);
      g = `<circle cx="${300 - s / 2}" cy="210" r="${e.mags[0] < -2 ? 9 : 6}" fill="#fff6dc"/><circle cx="${300 + s / 2}" cy="190" r="${e.mags[1] < -2 ? 9 : 5}" fill="#ffd9b0"/><path d="M0 330 Q300 300 600 330 L600 400 L0 400z" fill="#0a1122"/>`;
    } else if (e.kind === 'opposition' || e.kind === 'elongation') {
      const op = e.kind === 'opposition';
      g = `<circle cx="300" cy="200" r="16" fill="#ffd27a"/><circle cx="300" cy="200" r="70" fill="none" stroke="#3a4766"/><circle cx="300" cy="200" r="${op ? 150 : 45}" fill="none" stroke="#3a4766"/><circle cx="370" cy="200" r="7" fill="#7fa9ec"/><circle cx="${op ? 450 : (300 + 45 * Math.cos(1.1)).toFixed(0)}" cy="${op ? 200 : (200 - 45 * Math.sin(1.1)).toFixed(0)}" r="9" fill="#e8776f"/>`;
    } else if (e.kind === 'supermoon') g = '<circle cx="300" cy="200" r="130" fill="#e9e4da"/><circle cx="262" cy="170" r="22" fill="#cfc8bb"/><circle cx="340" cy="235" r="30" fill="#d4cdc0"/><circle cx="330" cy="150" r="12" fill="#cfc8bb"/>';
    else if (e.kind === 'moon') g = `<circle cx="290" cy="200" r="110" fill="#e9e4da"/><path d="M290 90 a110 110 0 0 1 0 220 a60 110 0 0 0 0-220z" fill="#060a14" opacity=".85"/><circle cx="${r.occult ? 385 : 430}" cy="170" r="6" fill="#fff6dc"/>`;
    else if (e.kind === 'transit') g = '<circle cx="300" cy="200" r="140" fill="#f6c169"/><line x1="170" y1="250" x2="430" y2="150" stroke="#060a14" stroke-dasharray="3 6" opacity=".4"/><circle cx="270" cy="212" r="4" fill="#060a14"/>';
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="${W}" height="${H}" fill="#050812"/>${stars}${g}</svg>`;
  }

  /* ---- pieces ---- */
  function cd(t) { let s = Math.max(0, Math.floor((t - NOW()) / 1000)); const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
    const L = [tx('days', 'يوم'), tx('hours', 'ساعة'), tx('min', 'دقيقة'), tx('sec', 'ثانية')]; return [d, h, m, s].map((v, i) => `<div><b>${String(v).padStart(i ? 2 : 1, '0')}</b><span>${L[i]}</span></div>`).join(''); }
  const cdBox = t => `<div class="ev-cd" data-evcd="${t}" role="timer" aria-label="${tx('Countdown', 'العد التنازلي')}">${cd(t)}</div>`;
  setInterval(() => document.querySelectorAll('[data-evcd]').forEach(el => { el.innerHTML = cd(+el.dataset.evcd); }), 1000);
  const note = () => `<p class="ev-note"><span class="ev-live">${tx('Calculated on this device', 'محسوب على هذا الجهاز')}</span> ${tx(`Worked out ${fDT(BUILT)} (${tzLbl(place().tz)}) for ${esc(place().name)}.`, `حُسب ${fDT(BUILT)} (${tzLbl(place().tz)}) لـ${esc(place().name)}.`)} <button type="button" class="ev-link" data-evplace>${tx('Change place', 'غيّر المكان')}</button></p>`;
  const card = e => `<button type="button" class="ev-card" data-evgo="${e.id}" style="--ec:${CAT[e.cat].c}"><span class="ev-art">${art(e)}</span><span class="ev-cb"><span class="ev-top"><span class="ev-cat">${tx(CAT[e.cat].en, CAT[e.cat].ar)}</span>${visTag(e)}</span>
    <b class="ev-t">${esc(title(e))}</b><span class="ev-when">${fDate(e.t)}</span><span class="ev-desc">${esc(local(e).s === 'no' ? globalLine(e) : localLine(e))}</span>${e.t > NOW() ? cdBox(local(e).best || e.t) : ''}</span></button>`;
  function row(e, past) {
    const d = loc(e.t, {day: 'numeric'}), m = loc(e.t, e.far ? {month: 'short', year: 'numeric'} : {month: 'short'});
    return `<button type="button" class="ev-row${past ? ' past' : ''}" data-evgo="${e.id}" style="--ec:${CAT[e.cat].c}"><span class="ev-date"><b>${d}</b><span>${m}</span></span><span class="ev-ic">${svg(kindIc(e), 26)}</span>
      <span class="ev-rb"><b class="ev-t">${esc(title(e))}</b><span class="ev-desc">${esc(local(e).s === 'no' && !['solar', 'lunar'].includes(e.kind) ? globalLine(e) : localLine(e))}</span></span>${past ? `<span class="ev-vis no">${tx('Past', 'منقضٍ')}</span>` : visTag(e)}</button>`;
  }

  /* ---- saved events: kept in this browser ---- */
  const SAVED = new Map(); try { (JSON.parse(localStorage.getItem('osms-evsave') || '[]') || []).forEach(s => SAVED.set(s.id, s)); } catch (e) {}
  const saveStore = () => { try { localStorage.setItem('osms-evsave', JSON.stringify([...SAVED.values()])); } catch (e) {} };
  function toggleSave(id) { const e = byId(id); if (SAVED.has(id)) SAVED.delete(id); else if (e) SAVED.set(id, {id, t: e.t, en: (() => { const l = state.lang; state.lang = 'en'; const s = title(e); state.lang = l; return s; })(), ar: (() => { const l = state.lang; state.lang = 'ar'; const s = title(e); state.lang = l; return s; })()}); saveStore(); }

  /* ---- add to calendar: an .ics file, through the share sheet where the phone has one ---- */
  function ics(e) {
    const d = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), t = local(e).best || e.t, P = place();
    const escI = s => String(s).replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sky Guide//Events//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${e.id}@skyguide`, `DTSTAMP:${d(NOW())}`, `DTSTART:${d(t - 30 * 6e4)}`, `DTEND:${d(t + 60 * 6e4)}`,
      `SUMMARY:${escI(title(e))}`, `DESCRIPTION:${escI(localLine(e) + ' ' + globalLine(e))}`, `LOCATION:${escI(P.name)}`, 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', `DESCRIPTION:${escI(title(e))}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const f = new File([body], e.id + '.ics', {type: 'text/calendar'});
    if (navigator.canShare && navigator.share && navigator.canShare({files: [f]})) return navigator.share({files: [f], title: title(e)}).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  /* ---- the place picker ---- */
  function openPlace() {
    const m = document.createElement('div'); m.className = 'ev-modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', tx('Observing place', 'مكان الرصد'));
    if (ar()) { m.dir = 'rtl'; m.lang = 'ar'; }
    const P = place(), items = q => CALD.places.filter(p => !q || p.en.toLowerCase().includes(q.toLowerCase()) || (p.ar || '').includes(q) || (p.r || '').toLowerCase().includes(q.toLowerCase())).slice(0, 60)
      .map(p => `<button type="button" class="ev-city${p.en === P.en ? ' on' : ''}" data-evcity="${esc(p.en)}"><span>${esc(ar() ? p.ar : p.en)}</span><span class="muted">${esc(ar() ? (CALD.regionsAr[p.r] || p.r) : p.r)}</span></button>`).join('') || `<p class="muted">${tx('No place by that name. Try a nearby city.', 'لا مكان بهذا الاسم. جرّب مدينة قريبة.')}</p>`;
    m.innerHTML = `<div class="ev-mp"><div class="ev-mh"><h2>${tx('Where are you observing from?', 'من أين ترصد؟')}</h2><button type="button" class="ev-x" data-evx aria-label="${tx('Close', 'إغلاق')}">×</button></div>
      <p class="muted">${tx('Every time and visibility on the site is worked out for this place. It is the same place as in the Sky calendar and Plan a night.', 'كل الأوقات والرؤية في الموقع محسوبة لهذا المكان، وهو نفسه في تقويم السماء وخطّط لليلتك.')}</p>
      <button type="button" class="ev-geo" data-evgeo>${svg('pin', 18)}${tx('Use my location', 'استخدم موقعي')}</button><p class="ev-geomsg muted" aria-live="polite"></p>
      <label class="ev-sr"><span class="sr-only">${tx('Search a city', 'ابحث عن مدينة')}</span><input type="search" id="ev-cq" placeholder="${tx('Search a city or country', 'ابحث عن مدينة أو بلد')}" autocomplete="off"></label>
      <div class="ev-cities" id="ev-cl">${items('')}</div></div>`;
    document.body.appendChild(m); const back = document.activeElement; m.querySelector('#ev-cq').focus();
    const close = () => { m.remove(); document.removeEventListener('keydown', key); if (back && back.focus) back.focus({preventScroll: true}); };
    const key = ev => { if (ev.key === 'Escape') close(); }; document.addEventListener('keydown', key);
    m.querySelector('#ev-cq').addEventListener('input', ev => { m.querySelector('#ev-cl').innerHTML = items(ev.target.value.trim()); });
    m.addEventListener('click', ev => {
      if (ev.target === m || ev.target.closest('[data-evx]')) return close();
      const c = ev.target.closest('[data-evcity]'); if (c) { setPlace(c.dataset.evcity); close(); return; }
      if (ev.target.closest('[data-evgeo]')) {
        const msg = m.querySelector('.ev-geomsg');
        if (!navigator.geolocation) { msg.textContent = tx('This browser cannot share its location. Pick a city instead.', 'هذا المتصفح لا يشارك الموقع. اختر مدينة.'); return; }
        msg.textContent = tx('Asking for your location…', 'جارٍ طلب موقعك…');
        navigator.geolocation.getCurrentPosition(p => {
          addMyLoc({lat: p.coords.latitude, lon: p.coords.longitude, tz: -new Date().getTimezoneOffset() / 60});
          try { localStorage.setItem('osms-myloc', JSON.stringify({lat: p.coords.latitude, lon: p.coords.longitude, tz: -new Date().getTimezoneOffset() / 60})); } catch (e) {}
          setPlace(MYLOC); close();
        }, err => { msg.textContent = err && err.code === 1 ? tx('Location was not allowed. You can pick a city instead, or allow location in your browser settings.', 'لم يُسمح بالموقع. اختر مدينة، أو اسمح بالموقع من إعدادات المتصفح.') : tx('Could not find your location just now. Pick a city instead.', 'تعذّر تحديد موقعك الآن. اختر مدينة.'); }, {timeout: 12000, maximumAge: 6e5});
      }
    });
  }
  function setPlace(en) { calInit(); CAL.st.place = en; const P = CALD.places.find(p => p.en === en); if (P && (P.bortle || P.bortle_est)) { CAL.st.bortle = P.bortle || P.bortle_est; CAL.st.sqm = ''; } calSave(); LOCAL.clear(); rerender(); }
  function rerender() { if (typeof WELCOME !== 'undefined' && WELCOME.open()) { const h = document.getElementById('hm-ev'); if (h) h.innerHTML = homeInner(); try { HOMEX.fill(WELCOME.el()); } catch (e) {} } else render(); }

  /* ---- Home: What's next in the sky ---- */
  function homeInner() {
    if (!EV) return `<p class="muted">${tx('Working out the next events…', 'جارٍ حساب الأحداث القادمة…')}</p>`;
    if (FAILED || !EV.length) return `<p class="muted">${tx('The events could not be worked out on this device. Try reloading the page.', 'تعذّر حساب الأحداث على هذا الجهاز. جرّب إعادة تحميل الصفحة.')}</p>`;
    const {local: n, global: g} = nextMajor(), more = upcoming().filter(e => e !== n).slice(0, 3);
    return (n ? `<div class="ev-next"><span class="ev-nart">${art(n)}</span><div class="ev-nb"><span class="ev-cat" style="--ec:${CAT[n.cat].c}">${tx(CAT[n.cat].en, CAT[n.cat].ar)}</span><h3>${esc(title(n))}</h3><span class="muted">${fDate(n.t)}</span>${cdBox(local(n).best || n.t)}${visTag(n)}<p>${esc(localLine(n))}</p>
      ${g ? `<p class="ev-glob">${tx('Sooner, but not visible from ', 'أقرب موعدًا لكنه لا يُرى من ')}${esc(place().name)}: <button type="button" class="ev-link" data-evgo="${g.id}">${esc(title(g))}, ${fDay(g.t)}</button></p>` : ''}
      <div class="ev-acts"><button type="button" class="ev-pri" data-evgo="${n.id}">${tx('Explore the event', 'استكشف الحدث')}</button><button type="button" class="ev-sec" data-evall>${tx('All upcoming events', 'كل الأحداث القادمة')}</button></div></div></div>` : '')
      + `<div class="ev-cards">${more.map(card).join('')}</div>` + note();
  }
  const homeHTML = () => `<section class="hm-ev" aria-labelledby="hm-evh"><div class="hm-evh"><h3 id="hm-evh">${tx("What's next in the sky?", 'ماذا بعد في السماء؟')}</h3></div><div id="hm-ev">${homeInner()}</div></section>`;
  function fillHome() { ready().then(() => { const h = document.getElementById('hm-ev'); if (h) h.innerHTML = homeInner(); }); }

  /* ---- the events page: list, month, year ---- */
  let VIEW = 'list', F = new Set(), ONLYVIS = false, ONLYSAVED = false, CY = 0, CM = 0, SEL = null;
  function pageHTML() {
    const L = list();
    const head = `<div class="card-head ev-head"><div><div class="eyebrow"><span class="dot"></span>${tx('Tonight', 'الليلة')}</div><h2>${tx("What's next in the sky?", 'ماذا بعد في السماء؟')}</h2>
      <p class="gls">${tx('Eclipses, meteor showers, planets and the Moon, worked out for where you are. Every date is calculated, and past events drop off by themselves.', 'الكسوف والخسوف والشهب والكواكب والقمر، محسوبة لمكانك. كل موعد محسوب، والأحداث المنقضية تختفي من تلقاء نفسها.')}</p></div>
      <div class="ev-hplace"><button type="button" class="ev-placebtn" data-evplace>${svg('pin', 18)}${esc(place().name)}</button></div></div>`;
    if (FAILED || !L.length) return head + `<div class="ev-empty">${tx('The events could not be worked out on this device. Try reloading the page.', 'تعذّر حساب الأحداث على هذا الجهاز. جرّب إعادة تحميل الصفحة.')}</div>`;
    const {local: n} = nextMajor();
    let h = head + note() + failNote();
    if (n) h += `<section class="ev-hero"><span class="ev-hart">${art(n)}</span><div class="ev-hb"><span class="ev-cat" style="--ec:${CAT[n.cat].c}">${tx('Next one you can see from ', 'التالي الذي تراه من ')}${esc(place().name)}</span><h3>${esc(title(n))}</h3><span class="muted">${fDate(n.t)}</span>${cdBox(local(n).best || n.t)}<p>${esc(localLine(n))}</p>
      <div class="ev-acts"><button type="button" class="ev-pri" data-evgo="${n.id}">${tx('Explore the event', 'استكشف الحدث')}</button><button type="button" class="ev-sec" data-evics="${n.id}">${tx('Add to calendar', 'أضف إلى التقويم')}</button></div></div></section>`;
    h += `<div class="ev-bar"><div class="ev-views" role="tablist">${[['list', tx('List', 'قائمة')], ['month', tx('Month', 'شهر')], ['year', tx('Year', 'سنة')]].map(([k, t]) => `<button type="button" role="tab" data-evview="${k}" aria-selected="${VIEW === k}">${t}</button>`).join('')}</div>
      <div class="ev-chips"><button type="button" class="ev-chip" data-evvis aria-pressed="${ONLYVIS}">${tx('Visible from here', 'ما يُرى من هنا')}</button><button type="button" class="ev-chip" data-evsaved aria-pressed="${ONLYSAVED}">${svg('star', 16)}${tx('Saved', 'المحفوظة')} ${SAVED.size ? `(${SAVED.size})` : ''}</button>
      ${Object.entries(CAT).map(([k, c]) => `<button type="button" class="ev-chip" data-evf="${k}" aria-pressed="${F.has(k)}"><i style="background:${c.c}"></i>${tx(c.en, c.ar)}</button>`).join('')}</div></div>`;
    const keep = e => (!F.size || F.has(e.cat)) && (!ONLYVIS || local(e).s !== 'no') && (!ONLYSAVED || SAVED.has(e.id));
    if (VIEW === 'list') {
      const up = upcoming().filter(e => !e.far && keep(e)), far = list().filter(e => e.far && keep(e)), past = list().filter(e => !e.calOnly && e.t < NOW() - 6 * HR && keep(e)).reverse().slice(0, 8);
      const mk = t => loc(t, {month: 'long', year: 'numeric'});
      h += `<div class="ev-list">${up.map((e, i) => (i === 0 || mk(e.t) !== mk(up[i - 1].t) ? `<h3 class="ev-mh3">${mk(e.t)}</h3>` : '') + row(e)).join('') || `<div class="ev-empty">${ONLYSAVED ? tx('No saved events yet. Open an event and press Save.', 'لا أحداث محفوظة بعد. افتح حدثًا واضغط «احفظ».') : tx('Nothing matches these filters.', 'لا شيء يطابق هذه الخيارات.')}</div>`}</div>`;
      if (ONLYSAVED) { const gone = [...SAVED.values()].filter(s => !byId(s.id)); if (gone.length) h += `<div class="ev-list">${gone.map(s => `<div class="ev-row past"><span class="ev-date"><b>${loc(s.t, {day: 'numeric'})}</b><span>${loc(s.t, {month: 'short', year: 'numeric'})}</span></span><span class="ev-ic">${svg('star', 22)}</span><span class="ev-rb"><b class="ev-t">${esc(ar() ? s.ar : s.en)}</b><span class="ev-desc">${tx('No longer in the calculated list (more than four months ago).', 'لم يعد في القائمة المحسوبة (أقدم من أربعة أشهر).')}</span></span><button type="button" class="ev-chip" data-evunsave="${s.id}">${tx('Remove', 'إزالة')}</button></div>`).join('')}</div>`; }
      h += `<div class="ev-limit">${svg('comet', 26)}<div><b>${tx('Comets', 'المذنبات')}</b><p>${tx('Not listed. New comets are found all the time and their orbits change, so they need live data from the Minor Planet Center or NASA JPL, which a page like this cannot reach directly. Rather than guess, Sky Guide shows none.', 'غير مدرجة. تُكتشف مذنبات جديدة باستمرار وتتغيّر مداراتها، فتحتاج بيانات حيّة من مركز الكواكب الصغيرة أو مختبر الدفع النفاث، ولا تصل إليها صفحة كهذه مباشرة. وبدل التخمين لا يعرض دليل السماء أيًّا منها.')}</p></div></div>`;
      if (far.length) h += `<h3 class="ev-sech">${tx('Further ahead: eclipses and transits', 'أبعد: الكسوف والخسوف والعبور')}</h3><div class="ev-list">${far.slice(0, 14).map(e => row(e)).join('')}</div>`;
      if (past.length) h += `<h3 class="ev-sech">${tx('Recently', 'مؤخرًا')}</h3><div class="ev-list">${past.map(e => row(e, true)).join('')}</div>`;
    } else h += calHTMLev(keep);
    h += sourcesHTML();
    return h;
  }
  function calHTMLev(keep) {
    if (!CY) { const d = new Date(NOW() + place().tz * HR); CY = d.getUTCFullYear(); CM = d.getUTCMonth(); }
    const evs = list().filter(e => e.calOnly ? (!F.size || F.has('moon')) && !ONLYSAVED : keep(e)), by = {};
    evs.forEach(e => (by[dayKey(e.t)] = by[dayKey(e.t)] || []).push(e));
    const MN = Array.from({length: 12}, (_, i) => fmtD(Date.UTC(2027, i, 15), ar() ? 'ar' : 'en', {month: 'long'})), today = dayKey(NOW());
    const nav = `<div class="ev-calnav"><button type="button" class="ev-x" data-evcal="-1" aria-label="${tx('Previous', 'السابق')}">${ar() ? '›' : '‹'}</button><h3>${VIEW === 'month' ? MN[CM] + ' ' : ''}${CY}</h3><button type="button" class="ev-x" data-evcal="1" aria-label="${tx('Next', 'التالي')}">${ar() ? '‹' : '›'}</button></div>`;
    if (VIEW === 'month') {
      const lead = (new Date(Date.UTC(CY, CM, 1)).getUTCDay() + 6) % 7, days = new Date(Date.UTC(CY, CM + 1, 0)).getUTCDate();
      const dows = Array.from({length: 7}, (_, i) => fmtD(Date.UTC(2027, 1, 1 + i), ar() ? 'ar' : 'en', {weekday: 'short'}));
      let cells = ''; const n = Math.ceil((lead + days) / 7) * 7;
      for (let i = 0; i < n; i++) { const d = new Date(Date.UTC(CY, CM, 1 - lead + i)), k = d.toISOString().slice(0, 10), out = d.getUTCMonth() !== CM;
        cells += `<div class="ev-day${out ? ' out' : ''}${k === today ? ' today' : ''}"><span class="ev-dn">${d.getUTCDate()}</span>${(by[k] || []).map(e => e.calOnly ? `<span class="ev-ph">${e.k ? '○' : '●'} ${esc(title(e))}</span>` : `<button type="button" data-evgo="${e.id}" style="--ec:${CAT[e.cat].c}" class="${e.t < NOW() ? 'past' : ''}" title="${esc(title(e))}">${esc(title(e))}</button>`).join('')}</div>`; }
      const inM = evs.filter(e => !e.calOnly && dayKey(e.t).startsWith(`${CY}-${String(CM + 1).padStart(2, '0')}`));
      return nav + `<div class="ev-month">${dows.map(d => `<div class="ev-dh">${d}</div>`).join('')}${cells}</div><div class="ev-list">${inM.map(e => row(e, e.t < NOW() - 6 * HR)).join('') || `<div class="ev-empty">${tx('No events this month with these filters.', 'لا أحداث هذا الشهر بهذه الخيارات.')}</div>`}</div>`;
    }
    return nav + `<div class="ev-year">${MN.map((mn, mi) => { const lead = (new Date(Date.UTC(CY, mi, 1)).getUTCDay() + 6) % 7, days = new Date(Date.UTC(CY, mi + 1, 0)).getUTCDate();
      let g = ''; for (let i = 0; i < lead; i++) g += '<i></i>';
      for (let d = 1; d <= days; d++) { const k = `${CY}-${String(mi + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, e = (by[k] || []).filter(x => !x.calOnly)[0]; g += e ? `<i class="e" style="--ec:${CAT[e.cat].c}" title="${esc(title(e))}">${d}</i>` : `<i>${d}</i>`; }
      const c = evs.filter(e => !e.calOnly && dayKey(e.t).startsWith(`${CY}-${String(mi + 1).padStart(2, '0')}`)).length;
      return `<button type="button" class="ev-ym" data-evmon="${mi}"><b>${mn} <span class="muted">${c || ''}</span></b><span class="ev-mg">${g}</span></button>`; }).join('')}</div>
      <p class="ev-src">${tx('Beyond about 14 months only eclipses and transits are listed: they are calculated years ahead.', 'بعد نحو 14 شهرًا لا تُدرج إلا حالات الكسوف والخسوف والعبور، فهي محسوبة لسنوات قادمة.')}</p>`;
  }
  const sourcesHTML = () => `<details class="ev-srcs"><summary>${tx('Where these dates come from', 'من أين تأتي هذه المواعيد')}</summary><ul>
    <li>${tx('Sun and Moon: Jean Meeus, Astronomical Algorithms (2nd edition, 1998), chapters 25 and 47.', 'الشمس والقمر: جان ميوس، «الخوارزميات الفلكية» (الطبعة الثانية 1998)، الفصلان 25 و47.')}</li>
    <li>${tx('Planets: NASA JPL, “Approximate Positions of the Planets” (E. M. Standish), valid 1800–2050.', 'الكواكب: مختبر الدفع النفاث التابع لناسا، «المواقع التقريبية للكواكب» (ستانديش)، صالحة 1800–2050.')} <a href="https://ssd.jpl.nasa.gov/planets/approx_pos.html" target="_blank" rel="noopener">ssd.jpl.nasa.gov</a></li>
    <li>${tx('Eclipses: from the shadow geometry of those positions, checked against NASA’s Five Millennium Canon (Espenak and Meeus) for 2026–2035: every eclipse matches in date and type, and greatest eclipse within about two minutes.', 'الكسوف والخسوف: من هندسة الظل لتلك المواقع، ومراجَعة مع «قانون الألفيات الخمس» لناسا (إسبيناك وميوس) للأعوام 2026–2035: كلها تطابق في التاريخ والنوع، والذروة ضمن دقيقتين تقريبًا.')} <a href="https://eclipse.gsfc.nasa.gov/eclipse.html" target="_blank" rel="noopener">eclipse.gsfc.nasa.gov</a></li>
    <li>${tx('Meteor showers: peak solar longitude, ZHR and radiant from the International Meteor Organization’s Working List of Visual Meteor Showers.', 'زخات الشهب: خط طول الشمس عند الذروة ومعدل الساعة ومركز الإشعاع من قائمة المنظمة الدولية للشهب.')} <a href="https://www.imo.net/resources/calendar/" target="_blank" rel="noopener">imo.net</a></li>
    <li>${tx('Accuracy: about a minute for eclipses and a few minutes for the rest. Near the edge of an eclipse path, check NASA or a local observatory. Times use the place’s standard UTC offset, without daylight saving.', 'الدقة: نحو دقيقة للكسوف والخسوف ودقائق قليلة لغيرها. قرب حافة مسار الكسوف راجع ناسا أو مرصدًا محليًا. الأوقات بفرق التوقيت العادي للمكان دون التوقيت الصيفي.')}</li></ul></details>`;

  /* ---- one event: the questions a beginner asks, then the numbers ---- */
  function qa(e, r) {
    const N = place().name, sh = e.kind === 'shower' && SH(e.sh), K = e.kind, pick = o => (o[K] ? o[K]() : '');
    const what = pick({
      solar: () => tx(`The Moon passes in front of the Sun. ${e.type === 'total' ? 'Where its shadow touches the Earth, the Sun is hidden completely for a few minutes and its corona appears.' : e.type === 'annular' || e.type === 'hybrid' ? 'The Moon is a little too far to cover the Sun, so a ring of sunlight is left around it.' : 'Only part of the Sun is covered anywhere on Earth.'}`, `يمرّ القمر أمام الشمس. ${e.type === 'total' ? 'وحيث يلامس ظله الأرض تختفي الشمس تمامًا لدقائق ويظهر إكليلها.' : e.type === 'annular' || e.type === 'hybrid' ? 'القمر أبعد قليلًا من أن يغطي الشمس، فتبقى حلقة من ضوئها حوله.' : 'لا يُحجب إلا جزء من الشمس في أي مكان على الأرض.'}`),
      lunar: () => tx(`The full Moon moves into Earth’s shadow. ${e.type === 'total' ? 'It turns copper red, lit only by sunlight bent through Earth’s atmosphere.' : e.type === 'partial' ? 'Part of it darkens as the dark core of the shadow takes a bite.' : 'It passes only through the faint outer shadow, so it dims slightly.'}`, `يدخل البدر ظل الأرض. ${e.type === 'total' ? 'فيصير نحاسي الحمرة، لا يضيئه إلا ضوء الشمس المنكسر في غلاف الأرض الجوي.' : e.type === 'partial' ? 'فيظلم جزء منه حين يقضمه قلب الظل.' : 'ويمرّ في شبه الظل الخافت فقط، فيخفت قليلًا.'}`),
      shower: () => tx(`Earth passes through dust left by ${sh.parent}. The grains burn up about 100 km overhead as shooting stars that seem to come from ${sh.con}.`, `تعبر الأرض غبارًا خلّفه ${sh.parent}، فتحترق حبيباته على ارتفاع نحو 100 كم شهبًا تبدو آتية من ${sh.conAr}.`),
      opposition: () => tx(`Earth passes between the Sun and ${pn(e.planet)}. The planet is opposite the Sun, at its closest for the year and up all night.`, `تمرّ الأرض بين الشمس و${pn(e.planet)}، فيكون الكوكب مقابل الشمس وأقرب ما يكون هذا العام ويبقى طوال الليل.`),
      conjunction: () => tx(`${pn(e.planets[0])} and ${pn(e.planets[1])} appear ${e.sep}° apart, though they are far apart in space.`, `يبدو ${pn(e.planets[0])} و${pn(e.planets[1])} على بعد ${e.sep}° وإن كانا متباعدين في الفضاء.`),
      elongation: () => tx(`${pn(e.planet)} reaches its greatest angle from the Sun, ${e.deg}°: the best time to see it.`, `يبلغ ${pn(e.planet)} أكبر زاوية له عن الشمس، ${e.deg}°، وهو أفضل وقت لرؤيته.`),
      supermoon: () => tx('A full Moon near the closest point of its orbit, a little bigger and brighter than average.', 'بدر قرب أقرب نقطة في مداره، أكبر وأسطع قليلًا من المعتاد.'),
      moon: () => tx(`The Moon passes very close to ${bodyName(e.body, e.planet)}${r.occult ? ', and from here covers it' : ''}.`, `يمرّ القمر قريبًا جدًا من ${bodyName(e.body, e.planet)}${r.occult ? ' ويحجبه من هنا' : ''}.`),
      transit: () => tx(`${pn(e.planet)} crosses directly between Earth and the Sun.`, `يعبر ${pn(e.planet)} بين الأرض والشمس مباشرة.`)});
    const why = pick({
      solar: () => tx('The Moon’s orbit is tilted 5° to Earth’s. Eclipses happen only when a new Moon falls near one of the two crossing points, about every six months.', 'مدار القمر مائل 5° عن مدار الأرض، فلا يحدث الكسوف إلا حين يقع المحاق قرب إحدى نقطتي التقاطع، كل ستة أشهر تقريبًا.'),
      lunar: () => tx('A full Moon near a crossing point of the two orbits falls into the shadow Earth casts away from the Sun.', 'البدر القريب من نقطة تقاطع المدارين يقع في الظل الذي تلقيه الأرض بعيدًا عن الشمس.'),
      shower: () => tx('The same stream of dust is crossed on about the same date every year, which is why showers return like a calendar.', 'تعبر الأرض تيار الغبار نفسه في التاريخ نفسه تقريبًا كل عام، ولذلك تعود الزخات كالتقويم.'),
      opposition: () => tx('Earth moves faster on its inner orbit and overtakes the outer planet once every synodic period.', 'الأرض أسرع في مدارها الداخلي فتتجاوز الكوكب الخارجي مرة في كل دورة اقترانية.'),
      conjunction: () => tx('The planets move in nearly the same plane, so from Earth they appear to pass one another.', 'تسير الكواكب في مستوى واحد تقريبًا، فتبدو من الأرض كأنها يتجاوز بعضها بعضًا.'),
      elongation: () => tx('The inner planets never stray far from the Sun; at greatest elongation we see their orbit side-on.', 'لا يبتعد الكوكبان الداخليان كثيرًا عن الشمس، وفي أكبر استطالة نرى مدارهما من جانبه.'),
      supermoon: () => tx('The Moon’s orbit is an ellipse: its distance varies between about 356,000 and 407,000 km.', 'مدار القمر إهليلجي، فيتراوح بعده بين 356 ألف و407 آلاف كم تقريبًا.'),
      moon: () => tx('The Moon moves its own width across the sky every hour, so it often passes the planets and bright stars near its path.', 'يقطع القمر عرضه في السماء كل ساعة، فيمرّ كثيرًا بالكواكب والنجوم اللامعة قرب مساره.'),
      transit: () => tx('Only Mercury and Venus are inside our orbit, and their orbits are tilted, so transits are rare.', 'عطارد والزهرة وحدهما داخل مدارنا، ومداراهما مائلان، فالعبور نادر.')});
    const look = pick({
      solar: () => r.s !== 'no' ? tx(`From ${N}, the Moon covers ${Math.round(r.l.obs * 100)}% of the Sun, ${Math.round(r.l.alt)}° up in the ${compass(r.l.az)}.`, `من ${N} يحجب القمر ${Math.round(r.l.obs * 100)}% من الشمس، على ارتفاع ${Math.round(r.l.alt)}° نحو ${compass(r.l.az)}.`) : tx('Inside the path, daylight dims, the air cools and, in totality, the brightest stars and planets appear.', 'داخل المسار يخفت النهار ويبرد الهواء، وفي الكلية تظهر ألمع النجوم والكواكب.'),
      lunar: () => e.type === 'total' ? tx('A dull red or copper Moon. How dark it gets depends on dust and clouds in Earth’s atmosphere.', 'قمر أحمر داكن أو نحاسي، ودرجة ظلمته تعتمد على الغبار والغيوم في غلاف الأرض.') : e.type === 'partial' ? tx('A dark, curved bite on one side of the full Moon.', 'قضمة داكنة مقوّسة في جانب من البدر.') : tx('A faint shading on one side: easy to miss.', 'ظلال خافتة في جانب منه، قد لا تُلاحظ.'),
      shower: () => tx('Streaks of light, most lasting under a second, appearing all over the sky but tracing back to one point.', 'خطوط ضوء يدوم أغلبها أقل من ثانية، تظهر في كل أنحاء السماء وترجع إلى نقطة واحدة.'),
      opposition: () => tx('A steady, bright point that does not twinkle like the stars around it.', 'نقطة ساطعة ثابتة لا تتلألأ كالنجوم حولها.'), conjunction: () => tx('Two bright points close together, a striking pair low in the twilight.', 'نقطتان ساطعتان متقاربتان، زوج لافت منخفض في الشفق.'),
      elongation: () => tx('A bright point low in the twilight.', 'نقطة ساطعة منخفضة في الشفق.'), supermoon: () => tx('About 7% bigger and 15% brighter than an average full Moon: hard to tell by eye, lovely near the horizon.', 'أكبر بنحو 7% وأسطع بنحو 15% من البدر المعتاد، يصعب تمييزه بالعين لكنه جميل قرب الأفق.'),
      moon: () => tx('A bright point next to the Moon; in an occultation it vanishes in an instant at the Moon’s edge.', 'نقطة ساطعة بجوار القمر، وفي الاحتجاب تختفي فجأة عند حافته.'), transit: () => tx('A tiny, round, black dot moving slowly across the Sun.', 'نقطة سوداء صغيرة مستديرة تتحرك ببطء عبر الشمس.')});
    const eq = pick({solar: () => tx('Never look at the Sun without protection. Use certified eclipse glasses (ISO 12312-2) or a telescope with a proper solar filter. Only during totality itself is it safe to look with the naked eye.', 'لا تنظر إلى الشمس دون حماية. استخدم نظارات كسوف معتمدة (ISO 12312-2) أو مقرابًا بمرشح شمسي مناسب. لا يكون النظر بالعين المجردة آمنًا إلا أثناء الكلية نفسها.'),
      lunar: () => tx('None. Safe to watch with the naked eye; binoculars show the colour well.', 'لا شيء. آمن بالعين المجردة، والمنظار يُظهر اللون جيدًا.'), shower: () => tx('None: your eyes, a reclining chair, and 20 minutes to adapt to the dark.', 'لا شيء: عيناك وكرسي مائل وعشرون دقيقة ليتكيّف بصرك مع الظلام.'),
      conjunction: () => e.mags.some(m => m > 5.5) ? tx('Binoculars or a small telescope: one of them is too faint for the eye.', 'منظار أو مقراب صغير: أحدهما أخفت من أن يُرى بالعين.') : tx('None; binoculars fit both in one view.', 'لا شيء، والمنظار يجمعهما في مشهد واحد.'),
      opposition: () => ['uranus', 'neptune'].includes(e.planet) ? tx('Binoculars for Uranus, a telescope for Neptune.', 'منظار لأورانوس ومقراب لنبتون.') : tx('None to see it; a small telescope shows detail.', 'لا شيء لرؤيته، ومقراب صغير يُظهر تفاصيله.'),
      elongation: () => tx('None. Find a low, clear horizon.', 'لا شيء. ابحث عن أفق منخفض صافٍ.'), supermoon: () => tx('None.', 'لا شيء.'), moon: () => tx('Binoculars help, especially for stars beside the bright Moon.', 'المنظار يساعد، خاصة للنجوم قرب القمر الساطع.'),
      transit: () => tx('A telescope with a certified solar filter. Never the naked eye, and never binoculars without a filter.', 'مقراب بمرشح شمسي معتمد. أبدًا بالعين المجردة، ولا بمنظار دون مرشح.')});
    const tips = pick({shower: () => tx(`Get away from city lights, lie back and look about halfway up the sky, not at the radiant. ${e.moon > .5 ? 'The bright Moon will wash out the fainter meteors: keep it behind you.' : 'The Moon is dark enough to help.'}`, `ابتعد عن أضواء المدينة واستلقِ وانظر إلى منتصف السماء لا إلى مركز الإشعاع. ${e.moon > .5 ? 'القمر الساطع سيطمس الشهب الخافتة، فاجعله خلفك.' : 'القمر خافت بما يكفي.'}`),
      solar: () => tx('Plan for clouds: have a second site in mind. A pinhole, or the gaps in a colander, projects crescent images of the Sun safely.', 'تحسّب للغيوم وجهّز موقعًا بديلًا. ثقب صغير أو فتحات مصفاة تُسقط صور هلال الشمس بأمان.')}) || tx('Find a clear view towards the right part of the sky and give your eyes time to adapt.', 'ابحث عن رؤية صافية نحو الجهة المناسبة من السماء وامنح عينيك وقتًا للتكيّف.');
    const sci = pick({solar: () => tx(`Gamma ${e.gamma}: how far the axis of the Moon’s shadow passes from Earth’s centre, in Earth radii.${e.mag ? ` Greatest magnitude ${e.mag}.` : ''}`, `غاما ${e.gamma}: بعد محور ظل القمر عن مركز الأرض بأنصاف أقطارها.${e.mag ? ` أكبر قدر ${e.mag}.` : ''}`),
      lunar: () => tx(`Umbral magnitude ${e.umag}, penumbral magnitude ${e.pmag}: the fraction of the Moon’s diameter inside each shadow.`, `قدر الظل ${e.umag} وقدر شبه الظل ${e.pmag}: نسبة قطر القمر داخل كل ظل.`),
      shower: () => tx(`Peak at solar longitude ${sh.ls}°. Meteors enter the air at ${sh.v} km/s. ZHR ${sh.zhr}: the rate one observer would see with the radiant overhead in a perfectly dark sky; real rates are lower.`, `الذروة عند خط طول شمسي ${sh.ls}°. تدخل الشهب الجو بسرعة ${sh.v} كم/ث. معدل الساعة ${sh.zhr}: ما يراه راصد واحد ومركز الإشعاع فوقه في سماء مظلمة تمامًا، والمعدل الفعلي أقل.`),
      opposition: () => tx(`Magnitude ${e.mag}, ${e.distAU} AU from Earth.`, `القدر ${e.mag}، على بعد ${e.distAU} وحدة فلكية من الأرض.`), conjunction: () => tx(`Magnitudes ${e.mags.join(' and ')}; ${e.elong}° from the Sun.`, `القدران ${e.mags.join(' و')}، وعلى بعد ${e.elong}° من الشمس.`),
      elongation: () => tx(`Magnitude ${e.mag}.`, `القدر ${e.mag}.`), supermoon: () => tx(`Distance at full Moon ${e.km.toLocaleString('en')} km. Sky Guide calls a full Moon “super” when it is closer than 360,000 km; definitions vary.`, `البعد عند البدر ${e.km.toLocaleString('en')} كم. يعدّ دليل السماء البدر «عملاقًا» إذا قلّ بعده عن 360 ألف كم، والتعريفات تختلف.`),
      moon: () => tx(`Separation from Earth’s centre ${e.sep}°; from ${N} ${r.l ? r.l.sepDeg.toFixed(2) : '–'}°, with the Moon’s radius ${r.l ? r.l.r.toFixed(2) : '–'}°.`, `البعد من مركز الأرض ${e.sep}°، ومن ${N} ${r.l ? r.l.sepDeg.toFixed(2) : '–'}°، ونصف قطر القمر ${r.l ? r.l.r.toFixed(2) : '–'}°.`),
      transit: () => tx(`Closest to the Sun’s centre: ${e.sepArcmin}′ of arc.`, `أقرب بعد عن مركز الشمس: ${e.sepArcmin}′ قوسية.`)});
    const src = pick({shower: () => tx('International Meteor Organization, Working List of Visual Meteor Showers; positions calculated on this device.', 'المنظمة الدولية للشهب، قائمة زخات الشهب المرئية؛ والمواقع محسوبة على هذا الجهاز.'), solar: () => tx('Calculated on this device (Meeus). Cross-check with NASA’s Five Millennium Canon of Solar Eclipses.', 'محسوب على هذا الجهاز (ميوس). للمراجعة: قانون الألفيات الخمس للكسوف من ناسا.'), lunar: () => tx('Calculated on this device (Meeus). Cross-check with NASA’s Five Millennium Canon of Lunar Eclipses.', 'محسوب على هذا الجهاز (ميوس). للمراجعة: قانون الألفيات الخمس للخسوف من ناسا.')}) || tx('Calculated on this device from Meeus (Sun and Moon) and NASA JPL (planets).', 'محسوب على هذا الجهاز من ميوس (الشمس والقمر) ومختبر الدفع النفاث (الكواكب).');
    let where = K === 'solar' ? tx('Only inside the Moon’s shadow: see the cities below.', 'داخل ظل القمر فقط، انظر المدن أدناه.') : K === 'lunar' ? tx('From anywhere the Moon is above the horizon at the time.', 'من أي مكان يكون فيه القمر فوق الأفق.') : K === 'shower' ? (sh.dec > 30 ? tx('Best from the northern hemisphere.', 'أفضل من نصف الكرة الشمالي.') : sh.dec < -10 ? tx('Best from the southern hemisphere and the tropics.', 'أفضل من نصف الكرة الجنوبي والمناطق المدارية.') : tx('From both hemispheres.', 'من نصفي الكرة.')) : tx('Worldwide, weather permitting.', 'من كل العالم إن سمح الطقس.');
    where += ' ' + localLine(e);
    const best = r.best && r.s !== 'no' ? tx(`${fDT(r.best)} from ${N}.`, `${fDT(r.best)} من ${N}.`) : tx(`Not observable from ${N}.`, `لا يمكن رصده من ${N}.`);
    const dir = r.s !== 'no' && (r.az !== undefined || (r.l && r.l.az !== undefined)) ? tx(`Towards the ${compass(r.az !== undefined ? r.az : r.l.az)}, about ${Math.round(r.alt !== undefined ? r.alt : r.l.alt)}° above the horizon.`, `نحو ${compass(r.az !== undefined ? r.az : r.l.az)}، على ارتفاع نحو ${Math.round(r.alt !== undefined ? r.alt : r.l.alt)}° فوق الأفق.`) : K === 'lunar' && r.s !== 'no' ? tx('Wherever the Moon is: it is full, so it rises at sunset in the east.', 'حيث يكون القمر: فهو بدر يشرق عند الغروب من الشرق.') : '';
    const P = s => `<p>${s}</p>`;
    return [[tx('What is happening?', 'ماذا يحدث؟'), P(what)], [tx('Why does it happen?', 'لماذا يحدث؟'), P(why)], [tx('Where can it be seen?', 'أين يُرى؟'), P(where)],
      [tx('Best time and direction', 'أفضل وقت واتجاه'), P(best) + (dir ? P(dir) : '') + (K === 'shower' && r.l && r.l.hrs && r.l.hrs.length ? showerChart(r) : '')], [tx('What will it look like?', 'كيف سيبدو؟'), P(look)],
      [tx('Equipment', 'المعدات'), P(eq)], [tx('Observing tips', 'نصائح الرصد'), P(tips)], [tx('The science in numbers', 'العلم بالأرقام'), P(sci)], [tx('Sources', 'المصادر'), P(src)]];
  }
  function showerChart(r) {
    const H = r.l.hrs.filter(h => Math.abs(h.t - r.best) < 9 * HR); if (H.length < 2) return '';
    const t0 = H[0].t, t1 = H[H.length - 1].t, X = t => 10 + (t - t0) / (t1 - t0 || 1) * 280, Y = a => 90 - a;
    return `<svg class="ev-sch" viewBox="0 0 300 112" role="img" aria-label="${tx('Height of the radiant through the night', 'ارتفاع مركز الإشعاع خلال الليل')}"><line x1="10" x2="290" y1="90" y2="90" stroke="#2a3557"/>${H.filter(h => h.ma > 0).map(h => `<rect x="${(X(h.t) - 3).toFixed(1)}" y="95" width="6" height="4" fill="#c9d2e3" opacity=".6"/>`).join('')}
      <polyline points="${H.map(h => X(h.t).toFixed(1) + ',' + Y(h.ra).toFixed(1)).join(' ')}" fill="none" stroke="#9dbdf0" stroke-width="2"/><text x="10" y="110" fill="#a9b3c6" font-size="9">${fTime(t0)}</text><text x="290" y="110" fill="#a9b3c6" font-size="9" text-anchor="end">${fTime(t1)}</text></svg>
      <p class="ev-src">${tx('Blue: how high the radiant stands. Grey marks: the Moon is up.', 'الأزرق: ارتفاع مركز الإشعاع. العلامات الرمادية: القمر فوق الأفق.')}</p>`;
  }
  // eclipse stages, as they will look from the chosen place
  function stagesHTML(e, r) {
    const P = place(), D = Math.PI / 180, asd = (R, d) => Math.asin(R / d) / D;
    if (e.kind === 'solar' && r.l && r.l.start) {
      const L = r.l, T = [[L.start, tx('Begins', 'يبدأ')], [(L.start + L.max) / 2, tx('Halfway in', 'في منتصف الدخول')], [L.max, tx('Greatest', 'الذروة')], [(L.max + L.end) / 2, tx('Halfway out', 'في منتصف الخروج')], [L.end, tx('Ends', 'ينتهي')]];
      const cell = 120, rs0 = 34;
      const g = T.map(([t, lab], i) => {
        const s = EPH.sunEq(t), m = EPH.moonEq(t), mt = EPH.topo(m.ra, m.dec, m.dist, t, P.lat, P.lon);
        const as = EPH.altaz(s.ra, s.dec, t, P.lat, P.lon), am = EPH.altaz(mt.ra, mt.dec, t, P.lat, P.lon);
        const rs = asd(696000, s.dist), rm = asd(1737.4, mt.dist), k = rs0 / rs;
        let dz = am.az - as.az; dz = ((dz + 540) % 360) - 180;
        const cx = cell * i + cell / 2, cy = 52, dx = dz * Math.cos(as.alt * D) * k, dy = -(am.alt - as.alt) * k;
        return `<g><clipPath id="evc${i}"><circle cx="${cx}" cy="${cy}" r="${rs0}"/></clipPath><circle cx="${cx}" cy="${cy}" r="${rs0}" class="es-sun"/>
          <circle cx="${(cx + dx).toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="${(rm * k).toFixed(1)}" class="es-moon" clip-path="url(#evc${i})"/><circle cx="${cx}" cy="${cy}" r="${rs0}" class="es-rim"/>
          <text x="${cx}" y="112" class="es-t" text-anchor="middle">${fTime(t)}</text><text x="${cx}" y="128" class="es-l" text-anchor="middle">${lab}</text>
          <text x="${cx}" y="143" class="es-a" text-anchor="middle">${tx('Sun', 'الشمس')} ${Math.max(0, Math.round(as.alt))}°</text></g>`;
      }).join('');
      return `<div class="ev-stages"><h3>${tx('How it will look from', 'كيف سيبدو من')} ${esc(P.name)}</h3><svg viewBox="0 0 ${cell * 5} 150" direction="ltr" style="direction:ltr" role="img" aria-label="${tx('Stages of the eclipse', 'مراحل الكسوف')}">${g}</svg>
        <p class="ev-src">${tx('The Moon’s place on the Sun at each stage, as you face the Sun from here, with the horizon below. The number under each is the Sun’s height above the horizon. Never look at the Sun without proper eclipse glasses.', 'موضع القمر على قرص الشمس في كل مرحلة كما تراه وأنت تواجه الشمس من هنا والأفق أسفل الصورة. والرقم تحت كل صورة ارتفاع الشمس فوق الأفق. لا تنظر إلى الشمس أبدًا دون نظارات كسوف مناسبة.')}</p></div>`;
    }
    if (e.kind === 'lunar' && e.c) {
      const K = [['P1', tx('Enters penumbra', 'يدخل شبه الظل')], ['U1', tx('Enters umbra', 'يدخل الظل')], ['U2', tx('Totality begins', 'تبدأ الكلية')], ['max', tx('Greatest', 'الذروة')], ['U3', tx('Totality ends', 'تنتهي الكلية')], ['U4', tx('Leaves umbra', 'يخرج من الظل')], ['P4', tx('Leaves penumbra', 'يخرج من شبه الظل')]]
        .map(([k, l]) => [k, l, k === 'max' ? e.t : e.c[k]]).filter(x => x[2]);
      const s = EPH.sunEq(e.t), m0 = EPH.moonEq(e.t), ps = asd(6378.14, s.dist), ss = asd(696000, s.dist), pm = asd(6378.14, m0.dist);
      const umb = 1.02 * (0.99834 * pm - ss + ps), pen = 1.02 * (0.99834 * pm + ss + ps), W = 600, H = 300, k = 118 / pen, C = [W / 2, H / 2];
      const off = t => { const sn = EPH.sunEq(t), m = EPH.moonEq(t), ra = (sn.ra + 180) % 360, dc = -sn.dec; let d = m.ra - ra; d = ((d + 540) % 360) - 180; return [C[0] - d * Math.cos(dc * D) * k, C[1] - (m.dec - dc) * k]; };
      const rm = asd(1737.4, m0.dist) * k, up = x => (r.l && r.l.alt && r.l.alt[x] != null) ? r.l.alt[x] > 0 : true;
      let o = `<circle cx="${C[0]}" cy="${C[1]}" r="${(pen * k).toFixed(1)}" class="es-pen"/><circle cx="${C[0]}" cy="${C[1]}" r="${(umb * k).toFixed(1)}" class="es-umb"/>`;
      const pts = K.map(x => off(x[2]));
      o += `<polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" class="es-path"/>`;
      K.forEach(([k2], i) => { const [x, y] = pts[i]; o += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rm.toFixed(1)}" class="es-lm${k2 === 'max' ? (e.type === 'total' ? ' es-red' : ' es-mx') : ''}${up(k2) ? '' : ' es-dn'}"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" class="es-n" text-anchor="middle">${i + 1}</text>`; });
      const xs = pts.map(p => p[0]).concat([C[0] - pen * k, C[0] + pen * k]), ys = pts.map(p => p[1]).concat([C[1] - pen * k, C[1] + pen * k]), pad = rm + 8;
      const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad].map(v => v.toFixed(0)).join(' ');
      const rows = K.map(([k2, l, t], i) => `<div${up(k2) ? '' : ' class="es-off"'}><span>${i + 1}. ${l}</span><b>${fTime(t)}</b><em>${up(k2) ? tx('Moon up', 'القمر ظاهر') : tx('Moon below the horizon', 'القمر تحت الأفق')}</em></div>`).join('');
      return `<div class="ev-stages"><h3>${tx('How it will unfold from', 'كيف سيجري من')} ${esc(P.name)}</h3><div class="es-lun"><svg viewBox="${vb}" direction="ltr" style="direction:ltr" role="img" aria-label="${tx('The Moon passing through Earth’s shadow', 'مرور القمر في ظل الأرض')}">${o}</svg><div class="es-rows">${rows}</div></div>
        <p class="ev-src">${tx('The Moon’s path through Earth’s shadow, north up. Outer ring: the faint penumbra; inner disc: the dark umbra. Faded stages happen while the Moon is below your horizon.', 'مسار القمر عبر ظل الأرض والشمال في الأعلى. الحلقة الخارجية شبه الظل الباهت، والقرص الداخلي الظل المعتم. المراحل الباهتة تقع والقمر تحت أفقك.')}</p></div>`;
    }
    return '';
  }
  function detailHTML(id) {
    const e = byId(id);
    if (!e) return `<div class="card-head ev-head"><div><div class="eyebrow"><span class="dot"></span>${tx("What's next in the sky", 'ماذا بعد في السماء')}</div><h2>${tx('Event not found', 'لم يُعثر على الحدث')}</h2><p class="gls">${tx('It may be more than four months in the past, or the link is incomplete.', 'ربما مضى عليه أكثر من أربعة أشهر، أو أن الرابط ناقص.')}</p></div></div><button type="button" class="ev-sec" data-evall>${tx('All upcoming events', 'كل الأحداث القادمة')}</button>`;
    const r = local(e), past = e.t < NOW() - 6 * HR, where = whereSeen(e);
    let h = `<button type="button" class="ev-back" data-evall>${ar() ? '→' : '←'} ${tx('All events', 'كل الأحداث')}</button>
      <section class="ev-dhero"><span class="ev-hart">${art(e)}</span><div class="ev-hb"><span class="ev-cat" style="--ec:${CAT[e.cat].c}">${tx(CAT[e.cat].en, CAT[e.cat].ar)}${past ? ' · ' + tx('Past event', 'حدث منقضٍ') : ''}</span>
      <h2>${esc(title(e))}</h2><span class="muted">${fDate(e.t)} · ${tzLbl(place().tz)}</span>${past ? '' : cdBox(r.best || e.t)}${visTag(e)}<p>${esc(localLine(e))}</p><p class="muted">${esc(globalLine(e))}</p>
      <div class="ev-acts"><button type="button" class="ev-sec" data-evics="${e.id}">${svg('cal', 18)}${tx('Add to calendar', 'أضف إلى التقويم')}</button><button type="button" class="ev-sec" data-evsave="${e.id}" aria-pressed="${SAVED.has(e.id)}">${svg('star', 18)}${SAVED.has(e.id) ? tx('Saved', 'محفوظ') : tx('Save', 'احفظ')}</button><button type="button" class="ev-sec" data-evplace>${svg('pin', 18)}${esc(place().name)}</button></div></div></section>`;
    if (r.l && r.l.start) h += `<div class="ev-contacts"><div><span>${tx('Begins', 'يبدأ')}</span><b>${fTime(r.l.start)}</b></div><div><span>${tx('Greatest', 'الذروة')}</span><b>${fTime(r.l.max)}</b></div><div><span>${tx('Ends', 'ينتهي')}</span><b>${fTime(r.l.end)}</b></div><div><span>${tx('Duration', 'المدة')}</span><b>${Math.round((r.l.end - r.l.start) / 6e4)} ${tx('min', 'دقيقة')}</b></div><div><span>${tx('Sun covered', 'المحجوب من الشمس')}</span><b>${Math.round(r.l.obs * 100)}%</b></div><div><span>${tx('Sun height', 'ارتفاع الشمس')}</span><b>${Math.round(r.l.alt)}°</b></div>${r.l.dur ? `<div><span>${r.l.vis === 'total' ? tx('Totality', 'الكلية') : tx('Ring phase', 'الحلقة')}</span><b>${Math.floor(r.l.dur / 60)}${tx('m', 'د')} ${String(r.l.dur % 60).padStart(2, '0')}${tx('s', 'ث')}</b></div>` : ''}</div>`;
    if (e.kind === 'lunar') h += `<div class="ev-contacts">${[['P1', tx('Enters penumbra', 'يدخل شبه الظل')], ['U1', tx('Enters umbra', 'يدخل الظل')], ['U2', tx('Totality begins', 'تبدأ الكلية')], ['max', tx('Greatest', 'الذروة')], ['U3', tx('Totality ends', 'تنتهي الكلية')], ['U4', tx('Leaves umbra', 'يخرج من الظل')], ['P4', tx('Leaves penumbra', 'يخرج من شبه الظل')]].filter(([k]) => k === 'max' || e.c[k]).map(([k, n]) => { const t = k === 'max' ? e.t : e.c[k], a = r.l && r.l.alt ? r.l.alt[k] : null; return `<div><span>${n}</span><b>${fTime(t)}</b><span>${a !== null && a !== undefined ? (a > 0 ? tx(`Moon ${Math.round(a)}° up`, `القمر ${Math.round(a)}°`) : tx('Moon down', 'القمر تحت الأفق')) : ''}</span></div>`; }).join('')}${e.c.U2 ? `<div><span>${tx('Totality lasts', 'مدة الكلية')}</span><b>${Math.round((e.c.U3 - e.c.U2) / 6e4)} ${tx('min', 'دقيقة')}</b></div>` : ''}</div>`;
    try { h += stagesHTML(e, r); } catch (x) { console.error(x); }
    // the weather forecast, when the event is close enough for one
    if (!past && e.t - NOW() < 6 * DAY && typeof WX !== 'undefined') { try { const P = placeObj(), d = new Date(e.t + P.tz * HR); h += `<div class="ev-wx"><h3>${tx('Observing conditions', 'ظروف الرصد')}</h3>${WX.box(P, d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 'mini')}</div>`; } catch (x) {} }
    h += `<div class="ev-qa">${qa(e, r).map(([q, a]) => `<div><h3>${q}</h3>${a}</div>`).join('')}</div>`;
    if (where.length) h += `<div class="ev-where"><h3>${tx('Seen from these cities (each calculated)', 'يُرى من هذه المدن (كل منها محسوبة)')}</h3><div class="ev-chips">${where.map(([n, v]) => `<span class="ev-chip ev-static"><i style="background:${v === 'total' ? '#e3c27c' : v === 'annular' || v === 'hybrid' ? '#ee9a5c' : v === 'partial' ? '#9dbdf0' : '#a9b3c6'}"></i>${esc(n)} · ${tx(...(ECL[v] || [v, v]))}</span>`).join('')}</div><p class="ev-src">${tx('A sample of cities. For the exact path, see NASA’s eclipse maps.', 'عينة من المدن. للمسار الدقيق راجع خرائط ناسا.')} <a href="https://eclipse.gsfc.nasa.gov/eclipse.html" target="_blank" rel="noopener">eclipse.gsfc.nasa.gov</a></p></div>`;
    return h + note();
  }

  /* ---- rendering into the card, and routing ---- */
  function renderPage() {
    const card = document.getElementById('card'); card.style.setProperty('--cc', 'var(--c-cal)');
    card.innerHTML = `<div class="evp${ar() ? ' rtl' : ''}"${ar() ? ' dir="rtl" lang="ar"' : ''}>${list() && SEL ? detailHTML(SEL) : pageHTML()}</div>`;
  }
  let OPENING = false;
  function open(id) { SEL = id || null; if (typeof WELCOME !== 'undefined' && WELCOME.open()) WELCOME.hide(); if (state.cul === 'events') { render(); writeHash(); } else { OPENING = true; try { setCulture('events'); } finally { OPENING = false; } } window.scrollTo({top: 0}); }
  document.addEventListener('click', ev => {
    const t = ev.target; if (!t.closest) return; let b;
    if ((b = t.closest('[data-evgo]'))) { ev.preventDefault(); open(b.dataset.evgo); return; }
    if (t.closest('[data-evall]')) { open(null); return; }
    if (t.closest('[data-evplace]')) { openPlace(); return; }
    if ((b = t.closest('[data-evics]'))) { const e = byId(b.dataset.evics); if (e) ics(e); return; }
    if ((b = t.closest('[data-evsave]'))) { toggleSave(b.dataset.evsave); render(); return; }
    if ((b = t.closest('[data-evunsave]'))) { SAVED.delete(b.dataset.evunsave); saveStore(); render(); return; }
    if ((b = t.closest('[data-evview]'))) { VIEW = b.dataset.evview; render(); return; }
    if ((b = t.closest('[data-evf]'))) { const k = b.dataset.evf; F.has(k) ? F.delete(k) : F.add(k); render(); return; }
    if (t.closest('[data-evvis]')) { ONLYVIS = !ONLYVIS; render(); return; }
    if (t.closest('[data-evsaved]')) { ONLYSAVED = !ONLYSAVED; render(); return; }
    if ((b = t.closest('[data-evmon]'))) { CM = +b.dataset.evmon; VIEW = 'month'; render(); return; }
    if ((b = t.closest('[data-evcal]'))) { const d = +b.dataset.evcal; if (VIEW === 'year') CY += d; else { CM += d; if (CM < 0) { CM = 11; CY--; } if (CM > 11) { CM = 0; CY++; } } render(); return; }
    if (t.closest('#evhd')) { open(null); return; }
  });
  return {fDay, fTime, place, _fails: () => FAILS, render: renderPage, open, ready, homeHTML, fillHome, list, upcoming, local, title, byId, openPlace, get sel() { return SEL; }, set sel(v) { SEL = v; }, get opening() { return OPENING; }, _build: build};
})();
