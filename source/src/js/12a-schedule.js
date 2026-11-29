/* ---------- My night: an observing schedule built by hand from a list, in stops, with downloads and a guide mode ---------- */
// Each list can carry a schedule: l.sched = {title, name, date, start, mins, times, pdfNotes, fileLang, stops: [{ids: [item ids], fold}]}; fold: true = the stop is folded to one line in the schedule.
// times: false = no clock time per stop (every stop's 'where to look' is then for the start time).
// Nothing is placed automatically: the user makes the stops and puts the list's things into them. Each stop gets a time
// (the start time plus so many minutes per stop). Positions come from the sky map's data (J2000), loaded on demand.
const SCHED = (() => {
  let view = 'list', guide = null, busy = false;   // the open tab of My night; guide: {stop}; a file being made
  const pos = new Map(), pending = new Set();                       // item id -> {ra, dec} | {body} | null
  const ar = () => state.lang === 'ar';
  const idOf = it => AG.idOf(it);

  function sch(l) {
    if (!l.sched || !Array.isArray(l.sched.stops)) l.sched = {title: '', name: '', date: '', stops: []};
    for (const k of ['title', 'name', 'date']) if (typeof l.sched[k] !== 'string') l.sched[k] = '';   // older or shared schedules may lack these
    const ids = new Set(l.items.map(idOf));
    l.sched.stops.forEach(st => { st.ids = (st.ids || []).filter(id => ids.has(id)); });
    return l.sched;
  }
  const itemOf = (l, id) => l.items.find(x => idOf(x) === id);
  const titleOf = (l, sc, A) => sc.title || l.name || (A ? 'جولة في سماء الليل' : 'Night sky tour');
  const placed = sc => new Set(sc.stops.flatMap(st => st.ids));
  const full = sc => sc.stops.filter(st => st.ids.length);
  const gStops = (l, sc) => { const st = full(sc); return st.length ? st : l.items.map(it => ({ids: [idOf(it)]})); };

  // ---- the night, the times and the sky ----
  // the schedule's own date, else tonight at the chosen place (before 06:00 still counts as last night)
  function night(sc) {
    const pl = placeObj(); let ymd = sc.date;
    if (!/^\d{4}-\d\d-\d\d$/.test(ymd || '')) ymd = new Date(Date.now() + (pl.tz - 6) * 36e5).toISOString().slice(0, 10);
    const [y, m, d] = ymd.split('-').map(Number);
    return {pl, ymd, y, m, d, t0: Date.UTC(y, m - 1, d) - pl.tz * 36e5};
  }
  const startOf = sc => /^\d\d:\d\d$/.test(sc.start || '') ? sc.start : (CAL.st.tourStart || '20:00');
  const minsOf = sc => [5, 10, 15, 20, 30, 45, 60].includes(+sc.mins) ? +sc.mins : 15;
  // when stop k begins (a start before noon belongs to the night after midnight)
  const timed = sc => sc.times !== false;
  function stopTime(sc, n, k) { if (!timed(sc)) k = 0;
    const [h, m] = startOf(sc).split(':').map(Number); return n.t0 + ((h < 12 ? h + 24 : h) * 60 + m + k * minsOf(sc)) * 6e4; }
  const hm = (t, pl) => new Date(t + pl.tz * 36e5).toISOString().slice(11, 16);
  function radecAt(p, t) {
    if (!p) return null; if (!p.body) return p;
    if (p.body === 'sun') return SKY.sun(t); if (p.body === 'moon') return SKY.moon(t);
    return PLANETS.includes(p.body) ? SKY.planet(p.body, t) : null;
  }
  function altaz(p, t, pl) { const q = radecAt(p, t); return q ? SKY.altaz(q.ra, q.dec, t, pl.lat, pl.lon) : null; }
  // the moment f changes sign between a and b
  function cross(f, a, b) { const up = f(a) > 0; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if ((f(m) > 0) === up) a = m; else b = m; } return (a + b) / 2; }
  // rising and setting on that date: the first rise of the day, and the set that follows it (often after midnight)
  function riseSet(p, n) {
    if (!radecAt(p, n.t0)) return null;
    const f = t => altaz(p, t, n.pl).alt + 0.5667, step = 10 * 6e4, day = 24 * 36e5;
    let prev = f(n.t0), any = prev > 0, all = prev > 0, rise = null, set = null;
    for (let t = n.t0 + step; t <= n.t0 + 2 * day && set === null; t += step) {
      const v = f(t);
      if (t <= n.t0 + day) { if (v > 0) any = true; else all = false; if (prev <= 0 && v > 0 && rise === null) rise = cross(f, t - step, t); }
      if (rise !== null && prev > 0 && v <= 0 && t > rise) set = cross(f, t - step, t);
      prev = v;
    }
    if (all) return {always: true}; if (!any) return {never: true};
    return {rise, set};
  }
  // the night itself: sunset, full dark, the Moon, sunrise (from noon to noon)
  function skyOf(n) {
    const out = {}, step = 5 * 6e4, a = n.t0 + 12 * 36e5, sunA = t => { const s = SKY.sun(t); return SKY.altaz(s.ra, s.dec, t, n.pl.lat, n.pl.lon).alt; };
    const moonA = t => { const m = SKY.moon(t); return SKY.altaz(m.ra, m.dec, t, n.pl.lat, n.pl.lon).alt; };
    const ev = (g, lvl, down, key) => { const f = t => g(t) - lvl; let pv = f(a); for (let t = a + step; t <= a + 24 * 36e5; t += step) { const v = f(t); if (down ? (pv > 0 && v <= 0) : (pv <= 0 && v > 0)) { out[key] = cross(f, t - step, t); return; } pv = v; } };
    ev(sunA, -0.833, true, 'sunset'); ev(sunA, -18, true, 'dark'); ev(sunA, -18, false, 'darkEnd');
    if (out.sunset) { const f = t => sunA(t) + 0.833; let pv = f(out.sunset + step); for (let t = out.sunset + 2 * step; t <= a + 24 * 36e5; t += step) { const v = f(t); if (pv <= 0 && v > 0) { out.sunrise = cross(f, t - step, t); break; } pv = v; } }
    const end = out.sunrise || a + 24 * 36e5, from = out.sunset || a;
    { const f = t => moonA(t) + 0.3; let pv = f(from); out.moonUp = pv > 0; for (let t = from + step; t <= end; t += step) { const v = f(t); if (pv <= 0 && v > 0 && !out.moonrise) out.moonrise = cross(f, t - step, t); if (pv > 0 && v <= 0 && !out.moonset) out.moonset = cross(f, t - step, t); pv = v; } }
    out.illum = Math.round(SKY.moon(from + 2 * 36e5).illum * 100);
    return out;
  }
  function moonTxt(s, n, A) {
    const lit = `${s.illum}%`;
    if (s.moonrise && (!s.moonset || s.moonset < s.moonrise)) return A ? `يشرق ${hm(s.moonrise, n.pl)} · ${lit}` : `rises ${hm(s.moonrise, n.pl)} · ${lit}`;
    if (s.moonset) return A ? `يغرب ${hm(s.moonset, n.pl)} · ${lit}` : `sets ${hm(s.moonset, n.pl)} · ${lit}`;
    if (s.moonUp) return A ? `طوال الليل · ${lit}` : `up all night · ${lit}`;
    return A ? 'لا قمر الليلة' : 'none tonight';
  }
  function fmtRA(ra) { let s = Math.round(ra / 15 * 36000) / 10; const h = Math.floor(s / 3600) % 24; s -= Math.floor(s / 3600) * 3600; const m = Math.floor(s / 60); s = (s - m * 60).toFixed(1); return `${h}h${String(m).padStart(2, '0')}m${s.padStart(4, '0')}s`; }
  function fmtDec(dec) { const sg = dec < 0 ? '-' : '+'; let s = Math.round(Math.abs(dec) * 36000) / 10; const d = Math.floor(s / 3600); s -= d * 3600; const m = Math.floor(s / 60); s = (s - m * 60).toFixed(1); return `${sg}${d}°${String(m).padStart(2, '0')}'${s.padStart(4, '0')}"`; }
  const DIRS = {en: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], ar: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي']};
  const SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const dirOf = (az, lang) => DIRS[lang][Math.round(az / 45) % 8];
  // how to see it: eyes, binoculars or a telescope
  function howOf(it, inf, lang) {
    const L = [['Eye', 'العين'], ['Binoculars', 'منظار ثنائي'], ['Telescope', 'تلسكوب']], i = lang === 'ar' ? 1 : 0;
    let k = 0;
    if (it.t === 'star' && inf.star) k = Math.min(2, SCOPES.indexOf(scopeFor(inf.star.mag)));
    else if (it.t === 'dso' && inf.dso) { const sc = dsoScope(inf.dso); k = sc ? Math.min(2, SCOPES.indexOf(sc)) : 2; }
    else if (it.t === 'planet') k = it.ref === 'uranus' ? 1 : it.ref === 'neptune' ? 2 : 0;
    return L[Math.max(0, k)][i];
  }

  // one object, as text in the page's language; t: the time of its stop
  function row(it, n, lang, t) {
    const inf = AG.info(it, lang) || {title: it.ref || it.key, type: ''}, p = pos.get(idOf(it)), A = lang === 'ar';
    const type = (inf.type || '').split(' · ')[0], cap = type ? type[0].toUpperCase() + type.slice(1) : '';
    const r = {name: inf.title, sub: it.t === 'dso' && inf.sub ? inf.sub : '', type: cap, ra: '—', dec: '—', rise: '—', set: '—', dir: '', alt: null, how: howOf(it, inf, lang), p, note: String(it.note || '').trim()};
    if (A && it.t === 'star' && inf.sub) { r.name = inf.sub; r.sub = inf.title; }
    if (it.t === 'story' && inf.con) r.sub = `${inf.con} · ${inf.culName}`;   // a story: its constellation and culture under its title   // Arabic: the star's Arabic name, with its usual name under it
    if (p === undefined) { r.ra = r.dec = r.rise = r.set = '…'; return r; }
    const q = radecAt(p, t || n.t0 + 20 * 36e5);   // the Sun, Moon and planets: where they are at the stop's time
    if (q) { r.ra = fmtRA(q.ra); r.dec = fmtDec(q.dec); }
    if (p && t) { const aa = altaz(p, t, n.pl); if (aa) { r.alt = Math.round(aa.alt); r.az = aa.az; r.dir = dirOf(aa.az, lang); r.short = SHORT[Math.round(aa.az / 45) % 8]; } }
    const rs = p && riseSet(p, n);
    if (rs && rs.always) r.rise = r.set = A ? 'ظاهر دائمًا' : 'Always visible';
    else if (rs && rs.never) r.rise = r.set = A ? 'لا يشرق' : 'Never rises';
    else if (rs) { r.rise = rs.rise === null ? '—' : hm(rs.rise, n.pl); r.set = rs.set === null ? '—' : hm(rs.set, n.pl); }
    r.always = !!(rs && rs.always); r.never = !!(rs && rs.never);
    return r;
  }
  const iso = s => '\u2066' + s + '\u2069';   // a number kept left to right inside Arabic text
  const whereTxt = (r, A) => r.alt === null ? '' : r.alt > 0 ? (A ? `${r.dir}، على ارتفاع ${iso(r.alt + '°')}` : `${r.dir[0].toUpperCase() + r.dir.slice(1)}, ${r.alt}° up`) : (A ? 'تحت الأفق' : 'Below the horizon');
  // fetch the positions of anything not known yet, then draw again
  function ensure(l) {
    const need = l.items.filter(it => !pos.has(idOf(it)) && !pending.has(idOf(it)));
    if (!need.length) return;
    need.forEach(it => pending.add(idOf(it)));
    Promise.all(need.map(it => PSKY.coords(it).then(p => pos.set(idOf(it), p), () => pos.set(idOf(it), null)))).then(() => {
      need.forEach(it => pending.delete(idOf(it))); if (state.cul === 'guide' && (view === 'sched' || guide)) render();
    });
  }
  const loadAll = l => Promise.all(l.items.map(it => pos.has(idOf(it)) ? null : PSKY.coords(it).then(p => pos.set(idOf(it), p), () => pos.set(idOf(it), null))));
  // everything the downloads need, once
  function model(l, lang) {
    const A = lang === 'ar', sc = sch(l), n = night(sc), stops = full(sc), mins = minsOf(sc);
    return {A, sc, n, mins, timed: timed(sc), at: stopTime(sc, n, 0), sky: skyOf(n), title: titleOf(l, sc, A), notes: sc.pdfNotes !== false,
      stops: stops.map((st, k) => { const t = stopTime(sc, n, k); return {k, t, end: t + mins * 6e4, rows: st.ids.map(id => row(itemOf(l, id), n, lang, t))}; })};
  }
  const dayTxt = (n, A, opt) => fmtD(Date.UTC(n.y, n.m - 1, n.d), A ? 'ar' : 'en', opt || {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});

  // ---- the page ----
  function tabs(l, lang) {
    const A = lang === 'ar', n = sch(l).stops.length;
    return `<div class="agviews" role="tablist" aria-label="${A ? 'طريقة العرض' : 'View'}"><button type="button" role="tab" data-aview="list" aria-selected="${view === 'list'}">${A ? 'القائمة' : 'List'} <span class="n">${l.items.length}</span></button><button type="button" role="tab" data-aview="sched" aria-selected="${view === 'sched'}">${A ? 'الجدول' : 'Schedule'}${n ? ` <span class="n">${n}</span>` : ''}</button></div>`;
  }
  function html(l, lang) {
    const A = lang === 'ar', sc = sch(l), n = night(sc), have = placed(sc), sky = skyOf(n);
    ensure(l);
    if (guide) return guideHTML(l, sc, n, lang);
    const pool = l.items.filter(it => !have.has(idOf(it)));
    const opt = it => { const inf = AG.info(it, lang) || {title: it.ref || it.key, type: ''}; return `<option value="${esc(idOf(it))}">${esc(inf.title)} · ${esc((inf.type || '').split(' · ')[0])}</option>`; };
    const L = (en, a) => A ? a : en;
    let h = `<div class="sch">`;
    h += `<p class="muted sch-intro">${L('Build your schedule yourself: make a stop, then add things from this list to it. One stop can hold a constellation, its star and a nearby object.', 'ابنِ جدولك بنفسك: أنشئ محطة، ثم أضف إليها ما تريد من هذه القائمة. يمكن أن تجمع المحطة الواحدة كوكبة ونجمها وجرمًا قريبًا منها.')}</p>`;
    h += `<div class="sch-head">
      <label>${L('Title', 'العنوان')}<input type="text" data-sf="title" maxlength="60" value="${esc(sc.title)}" placeholder="${esc(titleOf(l, {}, A))}"></label>
      <label>${L('Name', 'الاسم')}<input type="text" data-sf="name" maxlength="60" value="${esc(sc.name)}" placeholder="${L('Your name', 'اسمك')}"></label>
      <label>${L('Date', 'التاريخ')}<input type="date" data-sf="date" value="${esc(n.ymd)}"></label>
      <label>${L('Starts at', 'يبدأ الساعة')}<input type="time" data-sf="start" value="${esc(startOf(sc))}"></label>
      <label class="sch-pn"><input type="checkbox" data-stimes${timed(sc) ? ' checked' : ''}> ${L('Add a time to each stop', 'أضف وقتًا لكل محطة')}</label>
      ${timed(sc) ? '' : '<span hidden>'}<label>${L('Minutes per stop', 'دقائق لكل محطة')}<select data-sf="mins">${[5, 10, 15, 20, 30, 45, 60].map(m => `<option value="${m}"${m === minsOf(sc) ? ' selected' : ''}>${m}</option>`).join('')}</select></label>${timed(sc) ? '' : '</span>'}
      <div class="sch-pl"><span>${L('Place', 'المكان')}</span><b>${esc(A ? n.pl.ar : n.pl.en)}</b><button type="button" class="linkbtn" data-sact="place">${L('Change place', 'غيّر المكان')}</button></div>
    </div>`;
    const f = t => t ? hm(t, n.pl) : '—';
    h += `<p class="sch-sky">${L('Sunset', 'الغروب')} <bdi dir="ltr">${f(sky.sunset)}</bdi> · ${L('Dark from', 'الظلام التام')} <bdi dir="ltr">${f(sky.dark)}</bdi> · ${L('Moon', 'القمر')} ${esc(moonTxt(sky, n, A))} · ${L('Sunrise', 'الشروق')} <bdi dir="ltr">${f(sky.sunrise)}</bdi></p>`;
    if (!sc.stops.length) h += `<div class="agempty"><p><b>${L('No stops yet', 'لا توجد محطات بعد')}</b></p><p>${L('Tap New stop to begin.', 'اضغط «محطة جديدة» لتبدأ.')}</p></div>`;
    if (sc.stops.length > 1) {
      const allFolded = sc.stops.every(st => st.fold);
      h += `<div class="sch-foldall"><button type="button" class="linkbtn" data-sfoldall="${allFolded ? 0 : 1}">${allFolded ? L('Unfold all stops', 'افتح كل المحطات') : L('Fold all stops', 'اطوِ كل المحطات')}</button></div>`;
    }
    let kk = 0;
    sc.stops.forEach((st, k) => {
      const t = st.ids.length ? stopTime(sc, n, kk++) : null;
      // folded: the header and a one-line summary of what is in the stop; the table and the add box are hidden
      const names = st.ids.map(id => { const it = itemOf(l, id), inf = it && AG.info(it, lang); return !inf ? '' : A && it.t === 'star' && inf.sub ? inf.sub : inf.title; }).filter(Boolean);
      const sum = !names.length ? L('Empty', 'فارغة') : `${names.length} · ${names.slice(0, 4).join(A ? '، ' : ', ')}${names.length > 4 ? '…' : ''}`;
      h += `<section class="sch-stop${st.fold ? ' folded' : ''}" aria-label="${L('Stop', 'المحطة')} ${k + 1}"><div class="sch-sh"><h3><button type="button" class="sch-fold" data-sfold="${k}" aria-expanded="${st.fold ? 'false' : 'true'}" aria-controls="sch-body-${k}"><span class="sch-chev" aria-hidden="true"></span>${L('Stop', 'المحطة')} ${k + 1}${t && timed(sc) ? ` <span class="sch-time"><bdi dir="ltr">${hm(t, n.pl)}</bdi></span>` : ''}</button></h3><span class="sch-sctl">`
        + `<button type="button" data-smove="${k}" data-d="-1" aria-label="${L('Move stop up', 'المحطة إلى الأعلى')}"${k === 0 ? ' aria-disabled="true"' : ''}>↑</button>`
        + `<button type="button" data-smove="${k}" data-d="1" aria-label="${L('Move stop down', 'المحطة إلى الأسفل')}"${k === sc.stops.length - 1 ? ' aria-disabled="true"' : ''}>↓</button>`
        + `<button type="button" data-sdel="${k}">${L('Remove stop', 'حذف المحطة')}</button></span></div>`
        + `<p class="sch-sum">${esc(sum)}</p><div class="sch-body" id="sch-body-${k}">`;
      if (st.ids.length) {
        const ws = `${L('Where at', 'أين الساعة')} ${hm(t, n.pl)}`;
        h += `<table class="sch-t"><thead><tr><th>${L('Object', 'الجرم')}</th><th>${L('Type', 'النوع')}</th><th>${ws}</th><th>${L('How', 'كيف تراه')}</th><th>${L('RA', 'المطلع المستقيم')}</th><th>${L('Dec', 'الميل')}</th><th>${L('Rise', 'الشروق')}</th><th>${L('Set', 'الغروب')}</th><th><span class="sr">${L('Order', 'ترتيب')}</span></th></tr></thead><tbody>`;
        st.ids.forEach((id, j) => {
          const it = itemOf(l, id), r = row(it, n, lang, t), w = whereTxt(r, A);
          h += `<tr><td class="sch-n"><b>${esc(r.name)}</b>${r.sub ? ` <span class="sch-cat">${esc(r.sub)}</span>` : ''}</td><td data-l="${L('Type', 'النوع')}">${esc(r.type)}</td><td data-l="${ws}"${r.alt !== null && r.alt <= 0 ? ' class="sch-low"' : ''}>${esc(w || '…')}</td><td data-l="${L('How', 'كيف تراه')}">${esc(r.how)}</td><td data-l="${L('RA', 'المطلع المستقيم')}"><bdi dir="ltr">${r.ra}</bdi></td><td data-l="${L('Dec', 'الميل')}"><bdi dir="ltr">${r.dec}</bdi></td><td data-l="${L('Rise', 'الشروق')}"><bdi dir="ltr">${esc(r.rise)}</bdi></td><td data-l="${L('Set', 'الغروب')}"><bdi dir="ltr">${esc(r.set)}</bdi></td>`
            + `<td class="sch-ctl"><button type="button" data-oup="${k}:${j}" aria-label="${L('Move up', 'إلى الأعلى')}"${j === 0 ? ' aria-disabled="true"' : ''}>↑</button><button type="button" data-odown="${k}:${j}" aria-label="${L('Move down', 'إلى الأسفل')}"${j === st.ids.length - 1 ? ' aria-disabled="true"' : ''}>↓</button>`
            + (sc.stops.length > 1 ? `<select data-oto="${k}:${j}" aria-label="${L('Move to stop', 'انقل إلى محطة')}"><option value="">${L('Move…', 'انقل…')}</option>${sc.stops.map((_, q) => q === k ? '' : `<option value="${q}">${L('Stop', 'المحطة')} ${q + 1}</option>`).join('')}</select>` : '')
            + `<button type="button" data-orm="${k}:${j}" aria-label="${L('Take out of the schedule', 'أخرجه من الجدول')}">✕</button></td></tr>`
            + `<tr class="sch-nr"><td colspan="9"><textarea class="agnote" data-snote="${esc(id)}" rows="1" aria-label="${L('Notes', 'ملاحظات')}: ${esc(r.name)}" placeholder="${L('Your notes…', 'ملاحظاتك…')}">${esc(it.note || '')}</textarea></td></tr>`;
        });
        h += `</tbody></table>`;
      }
      h += pool.length ? `<label class="sch-add"><span class="sr">${L('Add to stop', 'أضف إلى المحطة')} ${k + 1}</span><select data-sadd="${k}"><option value="">+ ${L('Add from the list…', 'أضف من القائمة…')}</option>${pool.map(opt).join('')}</select></label>`
        : (st.ids.length ? '' : `<p class="muted sch-none">${L('Everything in the list is in a stop. Add more with + My night on any page.', 'كل ما في القائمة موضوع في محطات. أضف المزيد بزر «+ ليلتي» في أي صفحة.')}</p>`);
      h += `</div></section>`;
    });
    h += `<div class="agbar"><button type="button" data-sact="new">+ ${L('New stop', 'محطة جديدة')}</button>`;
    if (pool.length && sc.stops.length) h += `<span class="muted" style="font-size:15px">${A ? `ليست في الجدول بعد: ${pool.length}` : `Not in the schedule yet: ${pool.length}`}</span>`;
    h += `</div>`;
    const any = full(sc).length > 0;
    h += `<div class="agbar sch-go"><button type="button" class="pbtn main" data-sact="dl" aria-haspopup="dialog"${full(sc).length ? '' : ' disabled'}>${L('Download', 'تنزيل')}</button><button type="button" class="pbtn" data-sact="guide"${l.items.length ? '' : ' disabled'}>${L('Guide mode', 'وضع المرشد')}</button></div>`;
    h += `<p class="vref" style="white-space:normal">${A ? `الأوقات بتوقيت ${esc(n.pl.ar)}. الإحداثيات لعام 2000 (J2000)؛ ومواضع الشمس والقمر والكواكب في وقت محطتها. «ظاهر دائمًا»: لا يغيب عن هذا المكان.` : `Times are local to ${esc(n.pl.en)}. Coordinates are J2000; for the Sun, Moon and planets, where they are at their stop's time. "Always visible": it never sets from this place.`}</p>`;
    return h + `</div>`;
  }

  // ---- guide mode: one stop at a time ----
  function guideHTML(l, sc, n, lang) {
    const A = lang === 'ar', stops = gStops(l, sc), byStop = full(sc).length > 0, k = Math.min(guide.stop, stops.length - 1), st = stops[k], now = Date.now();
    if (!st) { guide = null; return view === 'sched' ? html(l, lang) : ''; }
    const t = byStop ? stopTime(sc, n, k) : null, tt = t && timed(sc);
    let h = `<div class="sch sch-guide">`;
    h += `<div class="sch-gtop"><span>${byStop ? (A ? `المحطة ${k + 1} من ${stops.length}` : `Stop ${k + 1} of ${stops.length}`) : (A ? `${k + 1} من ${stops.length}` : `${k + 1} of ${stops.length}`)}${tt ? ` · <bdi dir="ltr">${hm(t, n.pl)}</bdi>` : ''} · ${esc(titleOf(l, sc, A))}</span><button type="button" data-sact="gclose">${A ? 'إغلاق' : 'Close'}</button></div>`;
    h += `<div class="sch-prog" aria-hidden="true">${stops.map((_, q) => `<span${q <= k ? ' class="on"' : ''}></span>`).join('')}</div>`;
    st.ids.forEach((id, j) => {
      const it = itemOf(l, id), r = row(it, n, lang, t), inf = AG.info(it, lang) || {color: 'var(--line)'};
      const aa = r.p ? altaz(r.p, now, n.pl) : null;
      const where = !aa ? '' : aa.alt > 0 ? (A ? `الآن: نحو ${dirOf(aa.az, 'ar')}، على ارتفاع ${Math.round(aa.alt)}°` : `Now: ${dirOf(aa.az, 'en')}, ${Math.round(aa.alt)}° up`) : (A ? 'الآن: تحت الأفق' : 'Now: below the horizon');
      const spec = it.t === 'con' || it.t === 'story' ? it.key : it.t === 'star' ? `star:${it.ref}|${it.key}` : it.t === 'dso' ? `dso:${it.ref}|${r.name}` : it.t === 'planet' && PSKY_BODIES.has(it.ref) ? `body:${it.ref}` : it.t === 'pat' ? ((CALP.patterns.find(x => x.id === it.ref) || {}).refCon || '') : '';
      h += `<article class="sch-gi${j === 0 ? ' first' : ''}"><div class="sch-gh"><span class="agdot" style="background:${inf.color}"></span><div><h3>${esc(r.name)}</h3><span class="agtype">${esc(r.type)} · ${esc(r.how)}</span></div></div>`;
      if (where) h += `<p class="sch-where">${where}</p>`;
      if (t && r.alt !== null) h += `<p class="sch-rs">${A ? `الساعة ${hm(t, n.pl)}: ` : `At ${hm(t, n.pl)}: `}${esc(whereTxt(r, A))}</p>`;
      h += `<p class="sch-rs">${A ? 'الشروق' : 'Rise'} <bdi dir="ltr">${esc(r.rise)}</bdi> · ${A ? 'الغروب' : 'Set'} <bdi dir="ltr">${esc(r.set)}</bdi></p>`;
      if (it.note) h += `<p class="sch-note"><span>${A ? 'ملاحظاتك' : 'Your notes'}</span>${esc(it.note)}</p>`;
      h += `<div class="sch-gb">${spec ? `<button type="button" class="pbtn" data-psky="${esc(spec)}">${A ? 'اعرضه في خريطة السماء' : 'Show in sky map'}</button>` : ''}</div>`;
      h += `<details class="sch-more"><summary>${A ? 'المزيد عنه' : 'More about it'}</summary><div class="agdet">${AG.detail(it, lang)}</div></details></article>`;
    });
    h += `<div class="agnav stk"><button type="button" data-sact="gprev"${k === 0 ? ' aria-disabled="true"' : ''}>${byStop ? (A ? '→ المحطة السابقة' : '← Previous stop') : (A ? '→ السابق' : '← Previous')}</button><span class="agpos">${k + 1} / ${stops.length}</span><button type="button" data-sact="gnext"${k === stops.length - 1 ? ' aria-disabled="true"' : ''}>${byStop ? (A ? 'المحطة التالية ←' : 'Next stop →') : (A ? 'التالي ←' : 'Next →')}</button></div>`;
    return h + `</div>`;
  }

  // ---- drawing on a canvas: text that runs right to left on an Arabic page, numbers always left to right ----
  function pen(c, A, PW) {
    const F = {disp: A ? '"Amiri", serif' : '"Marcellus", Georgia, serif', body: A ? '"Amiri", serif' : '"Crimson Pro", Georgia, serif', mono: '"IBM Plex Mono", monospace'};
    const font = (kind, sz, w, it) => { c.font = `${it ? 'italic ' : ''}${w || 400} ${sz}px ${F[kind]}`; };
    // text in a box that starts at x (as on an English page) and is w wide; align: start, end or center
    const put = (s, x, w, y, align) => {
      s = String(s); const rtlText = /[\u0600-\u06FF]/.test(s); c.direction = rtlText ? 'rtl' : 'ltr';
      const L = A ? PW - x - w : x;
      const a = align === 'center' ? 'center' : (align === 'end') !== A ? 'right' : 'left';
      c.textAlign = a; c.fillText(s, a === 'center' ? L + w / 2 : a === 'right' ? L + w : L, y);
    };
    const wrap = (s, w) => { const out = []; let line = ''; String(s).split(/ +/).filter(Boolean).forEach(wd => { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; }); if (line) out.push(line); return out.length ? out : ['']; };
    return {F, font, put, wrap};
  }
  async function fontsReady(A) {
    try { await Promise.all((A ? ['400 12px "Amiri"', '700 12px "Amiri"'] : ['400 12px "Marcellus"', '400 12px "Crimson Pro"', '700 12px "Crimson Pro"', 'italic 400 12px "Crimson Pro"']).concat(['400 12px "IBM Plex Mono"', '500 12px "IBM Plex Mono"']).map(f => document.fonts.load(f))); } catch (e) {}
  }

  // ---- the PDF: the observing schedule on A4 pages, drawn on canvases, then wrapped as a PDF file ----
  // the PDF's pages, drawn for one language
  async function pdfPages(l, lang) {
    const D = model(l, lang), {A, n, sky} = D; await fontsReady(A);
    const PW = 595.28, PH = 841.89, S = 2.5, M = 46, W = PW - 2 * M, pages = [];
    const INK = '#141b2f', SOFT = '#3d4659', MUTE = '#4a5368', RULE = '#c5ccd8', GOLD = '#8f6418';
    const cols = [[0, 170], [170, 98], [268, 92], [360, 66], [426, 58], [484, W - 484]];   // object, where, RA/Dec, rise/set, how, tick
    let c, P, y;
    const T = (en, a) => A ? a : en, f = t => t ? hm(t, n.pl) : '—';
    const heads = [T('OBJECT', 'الجرم'), T('WHERE TO LOOK', 'أين تنظر'), T('RA / DEC', 'الإحداثيات'), T('RISE / SET', 'الشروق / الغروب'), T('HOW', 'كيف تراه'), '✓'];
    const rule = (yy, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(M, yy); c.lineTo(PW - M, yy); c.stroke(); };
    const tableHead = () => { c.fillStyle = MUTE; heads.forEach((t, i) => { P.font(i === 5 || A ? 'body' : 'mono', A ? 9.5 : 7.5, A ? 700 : 500); P.put(t, M + cols[i][0] + 4, cols[i][1] - 8, y + 10, i === 5 ? 'center' : 'start'); }); rule(y + 16, 1.2, INK); y += 22; };
    const newPage = first => {
      const cv = document.createElement('canvas'); cv.width = Math.round(PW * S); cv.height = Math.round(PH * S); c = cv.getContext('2d'); c.scale(S, S);
      c.fillStyle = '#fff'; c.fillRect(0, 0, PW, PH); pages.push(cv); P = pen(c, A, PW); y = M;
      c.fillStyle = INK; P.font('disp', first ? 17 : 13); P.put('Sky Guide', M, W, y + 13, 'start');
      c.fillStyle = MUTE; P.font(A ? 'body' : 'mono', A ? 10 : 7.5, 500); P.put(first ? T('OBSERVING SCHEDULE', 'جدول الرصد') : D.title, M, W, y + 12, 'end');
      rule(y + 20, first ? 1.5 : 0.8, INK); y += 34;
      if (!first) { tableHead(); return; }
      c.fillStyle = INK; P.font('disp', A ? 26 : 30, A ? 700 : 400); P.put(D.title, M, W, y + 26, 'start'); y += 40;
      c.fillStyle = SOFT; P.font('body', 13);
      const end = D.stops.length ? D.stops[D.stops.length - 1].end : null;
      P.put(`${A ? n.pl.ar : n.pl.en} · ${dayTxt(n, A)}${!D.stops.length ? '' : D.timed ? ` · ${f(D.stops[0].t)} – ${f(end)}` : ` · ${T('where to look at', 'أين تنظر الساعة')} ${f(D.at)}`}`, M, W, y + 10, 'start'); y += 18;
      if (D.sc.name) { P.put(`${T('Guide', 'المرشد')}: ${D.sc.name}`, M, W, y + 10, 'start'); y += 18; }
      y += 10;
      // the night at a glance
      const facts = [[T('SUNSET', 'الغروب'), f(sky.sunset)], [T('DARK FROM', 'الظلام التام'), f(sky.dark)], [T('MOON', 'القمر'), moonTxt(sky, n, A)], [T('SUNRISE', 'الشروق'), f(sky.sunrise)]];
      const bw = W / 4; c.strokeStyle = '#9aa3b5'; c.lineWidth = 0.8; c.strokeRect(M, y, W, 42);
      facts.forEach(([k, v], i) => {
        if (i) { c.strokeStyle = '#d4dae5'; c.beginPath(); const xx = A ? PW - M - i * bw : M + i * bw; c.moveTo(xx, y); c.lineTo(xx, y + 42); c.stroke(); }
        c.fillStyle = MUTE; P.font(A ? 'body' : 'mono', A ? 9.5 : 7.5, 500); P.put(k, M + i * bw + 9, bw - 18, y + 14, 'start');
        c.fillStyle = INK; P.font('body', i === 2 ? 11.5 : 14, 600); P.put(v, M + i * bw + 9, bw - 18, y + 32, 'start');
      });
      y += 60; tableHead();
    };
    newPage(true);
    const footNeed = 46;
    D.stops.forEach(st => {
      // the rows of this stop, measured first
      const rows = st.rows.map(r => {
        P.font('body', 11, 700); const nm = P.wrap(r.name, cols[0][1] - 10);
        P.font('body', 9.5); const sub = P.wrap([r.type, r.sub].filter(Boolean).join(' · '), cols[0][1] - 10);
        const wh = r.alt === null ? ['—'] : r.alt > 0 ? (A ? [r.dir, `على ارتفاع ${iso(r.alt + '°')}`] : [r.dir[0].toUpperCase() + r.dir.slice(1), `${r.alt}° up`]) : [T('Below the', 'تحت'), T('horizon', 'الأفق')];
        const rs = r.always ? [T('Always', 'ظاهر'), T('visible', 'دائمًا')] : r.never ? [T('Never', 'لا'), T('rises', 'يشرق')] : [`↑ ${r.rise}`, `↓ ${r.set}`];
        P.font('body', 10, 400, true); const note = D.notes && r.note ? r.note.split(/\n+/).flatMap(par => P.wrap(par, W - cols[5][1] - 20)) : [];
        const h = 10 + Math.max(nm.length * 13 + sub.length * 11.5, 26) + (note.length ? 6 + note.length * 12 : 0);
        return {r, nm, sub, wh, rs, note, h};
      });
      const bandH = 19, need = bandH + rows.reduce((a, x) => a + x.h, 0);
      // keep a stop on one page: if it does not fit in what is left, start it on a new page
      // (a stop longer than a whole page still breaks, and its band is repeated as 'continued')
      const bottom = PH - M - footNeed, fresh = bottom - (M + 56);
      if (y + need > bottom && (need <= fresh || y + bandH + (rows[0] ? rows[0].h : 0) > bottom)) newPage(false);
      const band = more => {
        c.fillStyle = '#f4ecda'; c.fillRect(M, y, W, bandH); c.fillStyle = GOLD; P.font('body', 11, 700);
        P.put(`${T('Stop', 'المحطة')} ${st.k + 1}${more ? T(' (continued)', ' (تابع)') : ''}`, M + 6, 130, y + 13.5, 'start');
        if (D.timed) { P.font('mono', 9.5, 500); c.fillStyle = GOLD; P.put(`${f(st.t)} – ${f(st.end)}`, M + (more ? 140 : 80), 140, y + 13.5, 'start'); }
        y += bandH;
      };
      band(false);
      rows.forEach(x => {
        if (y + x.h > bottom) { newPage(false); band(true); }
        const top = y + 14;
        c.fillStyle = INK; P.font('body', 11, 700); x.nm.forEach((t, q) => P.put(t, M + cols[0][0] + 4, cols[0][1] - 10, top + q * 13, 'start'));
        c.fillStyle = SOFT; P.font('body', 9.5); x.sub.forEach((t, q) => P.put(t, M + cols[0][0] + 4, cols[0][1] - 10, top + x.nm.length * 13 + q * 11.5, 'start'));
        c.fillStyle = x.r.alt !== null && x.r.alt <= 0 ? '#a33a2a' : INK; P.font('body', 10.5, x.r.alt > 0 ? 600 : 400); x.wh.forEach((t, q) => P.put(t, M + cols[1][0] + 4, cols[1][1] - 8, top + q * 12.5, 'start'));
        c.fillStyle = INK; P.font('mono', 8.3, 500); [x.r.ra, x.r.dec].forEach((t, q) => P.put(t, M + cols[2][0] + 4, cols[2][1] - 8, top + q * 12.5, 'start'));
        P.font(x.r.always || x.r.never ? 'body' : 'mono', x.r.always || x.r.never ? 10 : 8.5, 500); x.rs.forEach((t, q) => P.put(t, M + cols[3][0] + 4, cols[3][1] - 8, top + q * 12.5, 'start'));
        P.font('body', 10); P.put(x.r.how, M + cols[4][0] + 4, cols[4][1] - 6, top, 'start');
        c.strokeStyle = INK; c.lineWidth = 0.9; const bx = A ? PW - M - cols[5][0] - cols[5][1] / 2 - 4.5 : M + cols[5][0] + cols[5][1] / 2 - 4.5; c.strokeRect(bx, top - 8, 9, 9);
        if (x.note.length) {   // the note, in italics, under the object
          const ny = top + Math.max(x.nm.length * 13 + x.sub.length * 11.5, 26) - 4; c.fillStyle = SOFT; P.font('body', 10, 400, true);
          const lab = T('Note: ', 'ملاحظة: '), lw = c.measureText(lab).width + 2;
          P.put(lab, M + 4, W - cols[5][1] - 12, ny, 'start');
          x.note.forEach((t, q) => P.put(t, M + 4 + lw, W - cols[5][1] - 12 - lw, ny + q * 12, 'start'));
        }
        y += x.h; rule(y, 0.6, RULE);
      });
    });
    // room for handwritten notes, if the page has it
    if (y + 110 < PH - M - footNeed) {
      y += 26; c.fillStyle = INK; P.font('disp', 15, A ? 700 : 400); P.put(T('Notes', 'ملاحظات'), M, W, y, 'start'); y += 10;
      for (let i = 0; i < 4 && y + 24 < PH - M - footNeed; i++) { y += 22; rule(y, 0.6, RULE); }
    }
    pages.forEach((cv, i) => {
      const g = cv.getContext('2d'), Q = pen(g, A, PW), fy = PH - M + 14;
      g.strokeStyle = RULE; g.lineWidth = 0.6; g.beginPath(); g.moveTo(M, fy - 14); g.lineTo(PW - M, fy - 14); g.stroke();
      g.fillStyle = MUTE; Q.font('body', 8.8);
      Q.put(A ? `الأوقات بتوقيت ${n.pl.ar}. الارتفاع: 0° الأفق و90° فوق الرأس. الإحداثيات J2000.` : `Times for ${n.pl.en} (UTC${n.pl.tz >= 0 ? '+' : ''}${n.pl.tz}). Height: 0° is the horizon, 90° overhead. RA/Dec: J2000.`, M, W - 150, fy, 'start');
      Q.put(`yousef-ay12.github.io/SkyGuide · ${i + 1}/${pages.length}`, M, W, fy, 'end');
    });
    const jpegs = pages.map(p => { const b = atob(p.toDataURL('image/jpeg', 0.9).split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return {bytes: u, w: p.width, h: p.height}; });
    return jpegs;
  }
  // one PDF; with both languages, the English pages then the Arabic ones
  async function pdf(l, langs) {
    const all = [];
    for (const g of langs) all.push(...await pdfPages(l, g));
    return pdfFile(all, 595.28, 841.89);
  }
  // a minimal PDF: one page per image, each image filling its page
  function pdfFile(imgs, PW, PH) {
    const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
    const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
    const obj = (id, f) => { offs[id] = len; add(`${id} 0 obj\n`); f(); add('\nendobj\n'); };
    add('%PDF-1.4\n');
    obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => add(`<< /Type /Pages /Kids [${imgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] /Count ${imgs.length} >>`));
    imgs.forEach((im, i) => {
      const p = 3 + i * 3, cs = `q ${PW} 0 0 ${PH} 0 0 cm /Im${i} Do Q`;
      obj(p, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /XObject << /Im${i} ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`));
      obj(p + 1, () => { add(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`); add(im.bytes); add('\nendstream'); });
      obj(p + 2, () => add(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
    });
    const xref = len, total = 3 + imgs.length * 3;
    add(`xref\n0 ${total}\n0000000000 65535 f \n${offs.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, {type: 'application/pdf'});
  }

  // ---- the picture: a phone-shaped image of the night, to keep or send ----
  async function png(l, lang) {
    const D = model(l, lang), {A, n, sky} = D; await fontsReady(A);
    const WW = 540, HH = 960, S = 2, pad = 40, cv = document.createElement('canvas'); cv.width = WW * S; cv.height = HH * S;
    const c = cv.getContext('2d'); c.scale(S, S); const P = pen(c, A, WW), f = t => t ? hm(t, n.pl) : '—', T = (en, a) => A ? a : en;
    const g = c.createRadialGradient(WW / 2, 0, 20, WW / 2, 0, HH); g.addColorStop(0, '#1b2747'); g.addColorStop(0.55, '#0c1221'); g.addColorStop(1, '#060a14');
    c.fillStyle = g; c.fillRect(0, 0, WW, HH);
    // a few faint stars, always the same
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 90; i++) { c.globalAlpha = 0.15 + rnd() * 0.5; c.fillStyle = '#e5e9f2'; c.beginPath(); c.arc(rnd() * WW, rnd() * HH * 0.9, rnd() * 1.1 + 0.2, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    // the stops, measured to fit: the text shrinks if there are many
    const items = D.stops.map(st => ({t: f(st.t), names: st.rows.map(r => r.name.replace(/ /g, '\u00a0')).join(' · '), where: st.rows[0] ? whereTxt(st.rows[0], A) : ''}));
    const room = HH - 300 - 60;
    let k = 1.7; const height = kk => items.reduce((a, it) => { P.font('body', 23 * kk, 700); return a + (D.timed ? 19 * kk : 4 * kk) + P.wrap(it.names, WW - 2 * pad - 26).length * 27 * kk + (it.where ? 21 * kk : 0) + 14 * kk; }, 0);
    while (k > 0.5 && height(k) > room) k -= 0.05;
    let y = pad;
    c.fillStyle = '#e5e9f2'; P.font('disp', 22); P.put('Sky Guide', pad, WW - 2 * pad, y + 18, 'start');
    c.fillStyle = '#d9ad5c'; P.font(A ? 'body' : 'mono', A ? 15 : 12, 500); P.put(dayTxt(n, A, {day: 'numeric', month: 'short', year: 'numeric'}), pad, WW - 2 * pad, y + 16, 'end');
    y += 62; c.fillStyle = '#e5e9f2'; P.font('disp', A ? 36 : 42, A ? 700 : 400);
    const tl = P.wrap(D.title, WW - 2 * pad).slice(0, 2); tl.forEach((t, q) => P.put(t, pad, WW - 2 * pad, y + q * 46, 'start')); y += (tl.length - 1) * 46 + 32;
    c.fillStyle = '#9aa4ba'; P.font('body', 18); P.put(`${A ? n.pl.ar : n.pl.en}${!D.stops.length ? '' : D.timed ? ` · ${f(D.stops[0].t)} – ${f(D.stops[D.stops.length - 1].end)}` : ` · ${T('positions at', 'المواقع الساعة')} ${f(D.at)}`}`, pad, WW - 2 * pad, y, 'start');
    y += 30; P.font(A ? 'body' : 'mono', A ? 15 : 12, 500);
    P.put(`${T('DARK', 'الظلام')} ${f(sky.dark)}   ${T('MOON', 'القمر')} ${moonTxt(sky, n, A)}   ${T('SUNRISE', 'الشروق')} ${f(sky.sunrise)}`, pad, WW - 2 * pad, y, 'start');
    y += 34;
    const lineX = A ? WW - pad - 6 : pad + 6;
    c.strokeStyle = 'rgba(217,173,92,.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(lineX, y); c.lineTo(lineX, Math.min(HH - 70, y + height(k))); c.stroke();
    items.forEach(it => {
      c.fillStyle = '#d9ad5c'; c.shadowColor = '#d9ad5c'; c.shadowBlur = 8; c.beginPath(); c.arc(lineX, y + 8 * k, 5 * k, 0, 7); c.fill(); c.shadowBlur = 0;
      if (D.timed) { P.font('mono', 14 * k, 500); P.put(it.t, pad + 22, WW - 2 * pad - 22, y + 13 * k, 'start'); y += 19 * k; } else y += 4 * k;
      c.fillStyle = '#e5e9f2'; P.font('body', 23 * k, 700); P.wrap(it.names, WW - 2 * pad - 26).forEach(t => { y += 25 * k; P.put(t, pad + 22, WW - 2 * pad - 22, y, 'start'); }); y += 2 * k;
      if (it.where) { c.fillStyle = '#9aa4ba'; P.font('body', 17 * k); y += 21 * k; P.put(it.where, pad + 22, WW - 2 * pad - 22, y, 'start'); }
      y += 14 * k;
    });
    c.fillStyle = '#9aa4ba'; P.font('body', 14); P.put(T(`Times for ${n.pl.en}`, `الأوقات بتوقيت ${n.pl.ar}`), pad, WW - 2 * pad, HH - 34, 'start');
    c.fillStyle = '#e5e9f2'; P.put('yousef-ay12.github.io/SkyGuide', pad, WW - 2 * pad, HH - 34, 'end');
    return await new Promise(res => cv.toBlob(res, 'image/png'));
  }

  // ---- the spreadsheet: one row per object ----
  function csv(l, lang) {
    const D = model(l, lang), {A, n} = D, f = t => t ? hm(t, n.pl) : '';
    const head = A ? ['المحطة', 'الوقت', 'الجرم', 'اسم آخر أو رقم الفهرس', 'النوع', 'الاتجاه', 'الارتفاع (°)', 'كيف تراه', 'المطلع المستقيم (J2000)', 'الميل (J2000)', 'الشروق', 'الغروب', 'ملاحظات']
      : ['Stop', 'Time', 'Object', 'Catalogue / other name', 'Type', 'Direction', 'Height (°)', 'How to see', 'RA (J2000)', 'Dec (J2000)', 'Rise', 'Set', 'Notes'];
    // a value that starts like a formula (+45°…) gets a leading space, so spreadsheets keep it as text
    const q = v => { let s = String(v == null ? '' : v); if (/^[=+\-@]/.test(s)) s = ' ' + s; return /[",\n\r]/.test(s) || s[0] === ' ' ? `"${s.replace(/"/g, '""')}"` : s; };
    const rows = [head];
    D.stops.forEach(st => st.rows.forEach(r => rows.push([st.k + 1, f(st.t), r.name, r.sub, r.type, r.alt === null ? '' : r.alt > 0 ? (A ? r.dir : r.short) : (A ? 'تحت الأفق' : 'below horizon'), r.alt === null ? '' : r.alt, r.how, r.ra, r.dec, r.rise, r.set, D.notes ? r.note : ''])));
    if (!D.timed) rows.forEach(x => x.splice(1, 1));
    return new Blob(['\ufeff' + rows.map(x => x.map(q).join(',')).join('\r\n') + '\r\n'], {type: 'text/csv'});
  }

  // hand the files over: the share sheet where the phone has one, else downloads
  function deliver(files) {
    if (navigator.canShare && navigator.share && navigator.canShare({files})) return navigator.share({files, title: files[0].name}).catch(() => {});
    files.forEach((f, i) => setTimeout(() => {
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }, i * 600));
  }
  // kind: pdf | png | csv; fl: the file language, en | ar | both
  async function download(l, kind, fl) {
    await loadAll(l);
    const sc = sch(l), langs = fl === 'both' ? ['en', 'ar'] : [fl === 'ar' ? 'ar' : 'en'];
    const nm = (titleOf(l, sc, langs[0] === 'ar').replace(/[^\w\u0600-\u06FF-]+/g, '-').replace(/^-+|-+$/g, '') || 'sky-guide') + '-' + night(sc).ymd;
    const file = (blob, g) => new File([blob], `${nm}${g ? '-' + g : ''}.${kind}`, {type: blob.type});
    const files = kind === 'pdf' ? [file(await pdf(l, langs))]
      : await Promise.all(langs.map(async g => file(kind === 'png' ? await png(l, g) : csv(l, g), langs.length > 1 ? g : '')));
    await deliver(files);
  }


  const toGuide = () => { const g = document.querySelector('.sch-guide') || document.getElementById('card'); window.scrollTo({top: Math.max(0, g.getBoundingClientRect().top + scrollY - 70)}); };
  // open guide mode, at the stop that holds a given thing (or the first)
  function start(l, id) {
    const stops = gStops(l, sch(l)), k = id ? Math.max(0, stops.findIndex(st => st.ids.includes(id))) : 0;
    ensure(l); guide = {stop: k}; render(); toGuide();
  }
  // ---- the download sheet: slides up from the bottom; the file language can differ from the page's ----
  function sheet(l, opener) {
    const A = ar(), L = (en, a) => A ? a : en, sc = sch(l), n = night(sc), D = model(l, state.lang);
    const fl = () => ['en', 'ar', 'both'].includes(sc.fileLang) ? sc.fileLang : state.lang;
    const sights = D.stops.reduce((a, st) => a + st.rows.length, 0), last = D.stops[D.stops.length - 1];
    const sum = [esc(D.title), A ? (sights === 1 ? 'جرم واحد' : sights === 2 ? 'جرمان' : sights <= 10 ? `${sights} أجرام` : `${sights} جرمًا`) : `${sights} ${sights === 1 ? 'sight' : 'sights'}`]
      .concat(D.timed && last ? [`<bdi dir="ltr">${hm(D.stops[0].t, n.pl)} – ${hm(last.end, n.pl)}</bdi>`] : []);
    const icon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
    const o = (k, tag, name, what) => `<button type="button" class="sch-dlo" data-sdl="${k}"><span class="sch-tag">${tag}</span><span><b>${name}</b><span>${what}</span></span>${icon}</button>`;
    const chip = (v, t) => `<label class="sch-chip"><input type="radio" name="sch-fl" value="${v}"${fl() === v ? ' checked' : ''}><span${v === 'ar' ? ' lang="ar"' : ''}>${t}</span></label>`;
    const wrap = document.createElement('div');
    wrap.className = 'sch-sheetbg'; wrap.setAttribute('dir', A ? 'rtl' : 'ltr'); wrap.setAttribute('lang', A ? 'ar' : 'en');
    wrap.innerHTML = `<section class="sch-sheet" role="dialog" aria-modal="true" aria-labelledby="sch-sh-h">
      <span class="sch-grip" aria-hidden="true"></span>
      <div class="sch-sheet-top"><div><h2 id="sch-sh-h">${L('Download the schedule', 'نزّل الجدول')}</h2><p>${sum.join(' · ')}</p></div>
        <button type="button" class="sch-x" aria-label="${L('Close', 'إغلاق')}">✕</button></div>
      ${o('pdf', 'PDF', 'PDF', L('A clean page to print or send', 'صفحة مرتبة للطباعة أو الإرسال'))}
      ${o('png', 'PNG', L('Picture', 'صورة'), L('One image for your phone or WhatsApp', 'صورة واحدة لهاتفك أو واتساب'))}
      ${o('csv', 'CSV', L('Spreadsheet', 'جدول بيانات'), L('Opens in Excel or Google Sheets', 'يُفتح في Excel أو Google Sheets'))}
      <fieldset class="sch-fl"><legend>${L('File language', 'لغة الملف')}</legend>${chip('en', 'English')}${chip('ar', 'عربي')}${chip('both', L('Both', 'كلاهما'))}</fieldset>
      <label class="sch-pn"><input type="checkbox" data-spn${sc.pdfNotes !== false ? ' checked' : ''}> ${L('Include my notes', 'أضف ملاحظاتي')}</label>
      <p class="sch-sheet-note">${L('On iPhone the share menu opens, so you can save it to Files, AirDrop it or send it on WhatsApp.', 'على الآيفون تُفتح قائمة المشاركة: احفظه في «الملفات» أو أرسله عبر AirDrop أو واتساب.')}</p>
    </section>`;
    document.body.appendChild(wrap);
    const box = wrap.querySelector('.sch-sheet');
    const close = () => { document.removeEventListener('keydown', key); wrap.classList.remove('open'); setTimeout(() => wrap.remove(), 220); if (opener && opener.isConnected) opener.focus(); };
    const key = e => {
      if (e.key === 'Escape') close();
      else if (e.key === 'Tab') {   // keep the focus inside the sheet
        const f = [...box.querySelectorAll('button, input')].filter(x => !x.disabled), first = f[0], end = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); } else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    box.querySelector('.sch-x').addEventListener('click', close);
    box.querySelectorAll('[name=sch-fl]').forEach(r => r.addEventListener('change', () => { sc.fileLang = r.value; AG.save(); }));
    box.querySelector('[data-spn]').addEventListener('change', e => { sc.pdfNotes = e.target.checked; AG.save(); });
    box.querySelectorAll('[data-sdl]').forEach(b => b.addEventListener('click', async () => {
      if (busy) return; busy = true; const t = b.querySelector('b'), was = t.textContent; t.textContent = L('Preparing…', 'جارٍ التحضير…'); b.setAttribute('aria-busy', 'true');
      try { await download(l, b.dataset.sdl, fl()); } catch (e) { console.error(e); alert(L('Could not make the file.', 'تعذّر إنشاء الملف.')); }
      busy = false; t.textContent = was; b.removeAttribute('aria-busy');
    }));
    requestAnimationFrame(() => { wrap.classList.add('open'); box.querySelector('.sch-x').focus(); });
  }
  // ---- what the buttons do ----
  function bind(card, l) {
    card.querySelectorAll('[data-aview]').forEach(b => b.addEventListener('click', () => { view = b.dataset.aview; guide = null; render(); }));
    if (view !== 'sched' && !guide) return;
    const sc = sch(l), re = () => { AG.save(); render(); }, at = s => s.split(':').map(Number), redraw = el => () => { if (document.body.contains(el)) render(); };
    card.querySelectorAll('[data-sf]').forEach(inp => {
      const k = inp.dataset.sf;
      if (inp.type === 'date' || inp.type === 'time') onPicked(inp, v => { if (v) { sc[k] = v; AG.save(); } }, redraw(inp));
      else if (inp.tagName === 'SELECT') inp.addEventListener('change', () => { sc[k] = +inp.value; re(); });
      else inp.addEventListener('input', () => { sc[k] = inp.value.slice(0, 60); clearTimeout(inp._h); inp._h = setTimeout(() => AG.save(), 300); });
    });
    card.querySelectorAll('[data-snote]').forEach(t => {
      const it = l.items.find(x => idOf(x) === t.dataset.snote), fit = () => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }; fit();
      t.addEventListener('input', () => { if (!it) return; it.note = t.value.slice(0, 2000); fit(); clearTimeout(t._h); t._h = setTimeout(() => AG.save(), 300); });
    });
    const tm = card.querySelector('[data-stimes]'); if (tm) tm.addEventListener('change', () => { sc.times = tm.checked; re(); });
    card.querySelectorAll('[data-sadd]').forEach(s => s.addEventListener('change', () => { if (s.value) { sc.stops[+s.dataset.sadd].ids.push(s.value); re(); } }));
    card.querySelectorAll('[data-smove]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.smove, j = k + +b.dataset.d; if (j < 0 || j >= sc.stops.length) return; [sc.stops[k], sc.stops[j]] = [sc.stops[j], sc.stops[k]]; re(); }));
    const fold = (k, on) => {
      sc.stops[k].fold = on;
      const sec = card.querySelector(`[data-sfold="${k}"]`); if (!sec) return;
      sec.setAttribute('aria-expanded', on ? 'false' : 'true'); sec.closest('.sch-stop').classList.toggle('folded', on);
    };
    const foldAllBtn = () => { const b = card.querySelector('[data-sfoldall]'); if (!b) return; const all = sc.stops.every(st => st.fold), A = ar(); b.dataset.sfoldall = all ? 0 : 1; b.textContent = all ? (A ? 'افتح كل المحطات' : 'Unfold all stops') : (A ? 'اطوِ كل المحطات' : 'Fold all stops'); };
    card.querySelectorAll('[data-sfold]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.sfold; fold(k, !sc.stops[k].fold); foldAllBtn(); AG.save(); }));
    const fa = card.querySelector('[data-sfoldall]'); if (fa) fa.addEventListener('click', () => { const on = fa.dataset.sfoldall === '1'; sc.stops.forEach((_, k) => fold(k, on)); foldAllBtn(); AG.save(); });
    card.querySelectorAll('[data-sdel]').forEach(b => b.addEventListener('click', () => { sc.stops.splice(+b.dataset.sdel, 1); re(); }));
    const mv = (s, d) => { const [k, j] = at(s), ids = sc.stops[k].ids, q = j + d; if (q < 0 || q >= ids.length) return; [ids[j], ids[q]] = [ids[q], ids[j]]; re(); };
    card.querySelectorAll('[data-oup]').forEach(b => b.addEventListener('click', () => mv(b.dataset.oup, -1)));
    card.querySelectorAll('[data-odown]').forEach(b => b.addEventListener('click', () => mv(b.dataset.odown, 1)));
    card.querySelectorAll('[data-orm]').forEach(b => b.addEventListener('click', () => { const [k, j] = at(b.dataset.orm); sc.stops[k].ids.splice(j, 1); re(); }));
    card.querySelectorAll('[data-oto]').forEach(s => s.addEventListener('change', () => { if (s.value === '') return; const [k, j] = at(s.dataset.oto), id = sc.stops[k].ids.splice(j, 1)[0]; sc.stops[+s.value].ids.push(id); re(); }));
    card.querySelectorAll('[data-sact]').forEach(b => b.addEventListener('click', () => {
      const a = b.dataset.sact;
      if (a === 'new') { sc.stops.push({ids: []}); re(); const s = document.querySelectorAll('[data-sadd]'); if (s.length) s[s.length - 1].focus(); }
      else if (a === 'dl') sheet(l, b);
      else if (a === 'place') { setCulture('calendar'); window.scrollTo({top: 0}); }
      else if (a === 'guide') start(l);
      else if (a === 'gclose') { guide = null; render(); }
      else if (a === 'gprev' || a === 'gnext') { guide.stop = Math.max(0, guide.stop + (a === 'gnext' ? 1 : -1)); render(); toGuide(); }
    }));
  }
  return {tabs, html, bind, on: () => view === 'sched', guiding: () => !!guide, guide: start, openSchedule: () => { view = 'sched'; guide = null; },
    _make: (l, kind, langs = [state.lang]) => loadAll(l).then(() => kind === 'pdf' ? pdf(l, langs) : kind === 'png' ? png(l, langs[0]) : csv(l, langs[0]))};   // _make: for the tests
})();
