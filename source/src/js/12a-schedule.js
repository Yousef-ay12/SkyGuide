/* ---------- My night: an observing schedule built by hand from a list, in stops, with a PDF and a guide mode ---------- */
// Each list can carry a schedule: l.sched = {title, name, date, stops: [{ids: [item ids]}]}. Nothing is placed automatically:
// the user makes the stops and puts the list's things into them. Positions come from the sky map's data (J2000), loaded on demand.
const SCHED = (() => {
  let view = 'list', guide = null, busy = false;   // the open tab of My night; guide: {stop} while guide mode is on
  const pos = new Map(), pending = new Set();       // item id -> {ra, dec} | {body} | null
  const ar = () => state.lang === 'ar', T = (en, a) => ar() ? a : en;
  const idOf = it => AG.idOf(it);

  function sch(l) {
    if (!l.sched || !Array.isArray(l.sched.stops)) l.sched = {title: '', name: '', date: '', stops: []};
    const ids = new Set(l.items.map(idOf));
    l.sched.stops.forEach(st => { st.ids = (st.ids || []).filter(id => ids.has(id)); });
    return l.sched;
  }
  const itemOf = (l, id) => l.items.find(x => idOf(x) === id);
  const titleOf = (l, sc, A) => sc.title || l.name || (A ? 'جولة في سماء الليل' : 'Night sky tour');
  const placed = sc => new Set(sc.stops.flatMap(st => st.ids));
  const gStops = (l, sc) => { const st = sc.stops.filter(x => x.ids.length); return st.length ? st : l.items.map(it => ({ids: [idOf(it)]})); };

  // ---- the night and the sky ----
  // the schedule's own date, else tonight at the chosen place (before 06:00 still counts as last night)
  function night(sc) {
    const pl = placeObj(); let ymd = sc.date;
    if (!/^\d{4}-\d\d-\d\d$/.test(ymd || '')) ymd = new Date(Date.now() + (pl.tz - 6) * 36e5).toISOString().slice(0, 10);
    const [y, m, d] = ymd.split('-').map(Number);
    return {pl, ymd, y, m, d, t0: Date.UTC(y, m - 1, d) - pl.tz * 36e5};
  }
  function radecAt(p, t) {
    if (!p) return null; if (!p.body) return p;
    if (p.body === 'sun') return SKY.sun(t); if (p.body === 'moon') return SKY.moon(t);
    return PLANETS.includes(p.body) ? SKY.planet(p.body, t) : null;
  }
  function altaz(p, t, pl) { const q = radecAt(p, t); return q ? SKY.altaz(q.ra, q.dec, t, pl.lat, pl.lon) : null; }
  // rising and setting on that date: the first rise of the day, and the set that follows it (often after midnight)
  function riseSet(p, n) {
    if (!radecAt(p, n.t0)) return null;
    const H0 = -0.5667, f = t => altaz(p, t, n.pl).alt - H0, step = 10 * 6e4, day = 24 * 36e5;
    const cross = (a, b) => { const up = f(a) > 0; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if ((f(m) > 0) === up) a = m; else b = m; } return (a + b) / 2; };
    let prev = f(n.t0), any = prev > 0, all = prev > 0, rise = null, set = null;
    for (let t = n.t0 + step; t <= n.t0 + 2 * day && set === null; t += step) {
      const v = f(t);
      if (t <= n.t0 + day) { if (v > 0) any = true; else all = false; if (prev <= 0 && v > 0 && rise === null) rise = cross(t - step, t); }
      if (rise !== null && prev > 0 && v <= 0 && t > rise) set = cross(t - step, t);
      prev = v;
    }
    if (all) return {always: true}; if (!any) return {never: true};
    return {rise, set};
  }
  const hm = (t, pl) => new Date(t + pl.tz * 36e5).toISOString().slice(11, 16);
  function fmtRA(ra) { let s = Math.round(ra / 15 * 36000) / 10; const h = Math.floor(s / 3600) % 24; s -= Math.floor(s / 3600) * 3600; const m = Math.floor(s / 60); s = (s - m * 60).toFixed(1); return `${h}h${String(m).padStart(2, '0')}m${s.padStart(4, '0')}s`; }
  function fmtDec(dec) { const sg = dec < 0 ? '-' : '+'; let s = Math.round(Math.abs(dec) * 36000) / 10; const d = Math.floor(s / 3600); s -= d * 3600; const m = Math.floor(s / 60); s = (s - m * 60).toFixed(1); return `${sg}${d}°${String(m).padStart(2, '0')}'${s.padStart(4, '0')}"`; }
  const DIRS = {en: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], ar: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي']};
  const dirOf = (az, lang) => DIRS[lang][Math.round(az / 45) % 8];

  // one row of the table, as text in the page's language
  function row(it, n, lang) {
    const inf = AG.info(it, lang) || {title: it.ref || it.key, type: ''}, p = pos.get(idOf(it)), A = lang === 'ar';
    const type = (inf.type || '').split(' · ')[0], cap = type ? type[0].toUpperCase() + type.slice(1) : '';
    const r = {name: inf.title, sub: it.t === 'dso' && inf.sub ? inf.sub : '', type: cap, ra: '—', dec: '—', rise: '—', set: '—', p};   // deep sky: its catalogue number too
    if (A && it.t === 'star' && inf.sub) { r.name = inf.sub; r.sub = inf.title; }   // Arabic: the star's Arabic name, with its usual name under it
    if (p === undefined) { r.ra = r.dec = r.rise = r.set = '…'; return r; }
    const q = radecAt(p, n.t0 + 20 * 36e5);   // the Sun, Moon and planets: where they are at 20:00 that evening
    if (q) { r.ra = fmtRA(q.ra); r.dec = fmtDec(q.dec); }
    const rs = p && riseSet(p, n);
    if (rs && rs.always) r.rise = r.set = A ? 'ظاهر دائمًا' : 'Always visible';
    else if (rs && rs.never) r.rise = r.set = A ? 'لا يشرق' : 'Never rises';
    else if (rs) { r.rise = rs.rise === null ? '—' : hm(rs.rise, n.pl); r.set = rs.set === null ? '—' : hm(rs.set, n.pl); }
    return r;
  }
  // fetch the positions of anything not known yet, then draw again
  function ensure(l) {
    const need = l.items.filter(it => !pos.has(idOf(it)) && !pending.has(idOf(it)));
    if (!need.length) return;
    need.forEach(it => pending.add(idOf(it)));
    Promise.all(need.map(it => PSKY.coords(it).then(p => pos.set(idOf(it), p), () => pos.set(idOf(it), null)))).then(() => {
      need.forEach(it => pending.delete(idOf(it))); if (state.cul === 'guide' && view === 'sched') render();
    });
  }

  // ---- the page ----
  function tabs(l, lang) {
    const A = lang === 'ar', n = sch(l).stops.length;
    return `<div class="agviews" role="tablist" aria-label="${A ? 'طريقة العرض' : 'View'}"><button type="button" role="tab" data-aview="list" aria-selected="${view === 'list'}">${A ? 'القائمة' : 'List'} <span class="n">${l.items.length}</span></button><button type="button" role="tab" data-aview="sched" aria-selected="${view === 'sched'}">${A ? 'الجدول' : 'Schedule'}${n ? ` <span class="n">${n}</span>` : ''}</button></div>`;
  }
  function html(l, lang) {
    const A = lang === 'ar', sc = sch(l), n = night(sc), have = placed(sc);
    ensure(l);
    if (guide) return guideHTML(l, sc, n, lang);
    const pool = l.items.filter(it => !have.has(idOf(it)));
    const opt = it => { const inf = AG.info(it, lang) || {title: it.ref || it.key, type: ''}; return `<option value="${esc(idOf(it))}">${esc(inf.title)} · ${esc((inf.type || '').split(' · ')[0])}</option>`; };
    let h = `<div class="sch">`;
    h += `<p class="muted sch-intro">${A ? 'ابنِ جدولك بنفسك: أنشئ محطة، ثم أضف إليها ما تريد من هذه القائمة. يمكن أن تجمع المحطة الواحدة كوكبة ونجمها وجرمًا قريبًا منها.' : 'Build your schedule yourself: make a stop, then add things from this list to it. One stop can hold a constellation, its star and a nearby object.'}</p>`;
    h += `<div class="sch-head">
      <label>${A ? 'العنوان' : 'Title'}<input type="text" data-sf="title" maxlength="60" value="${esc(sc.title)}" placeholder="${esc(titleOf(l, {}, A))}"></label>
      <label>${A ? 'الاسم' : 'Name'}<input type="text" data-sf="name" maxlength="60" value="${esc(sc.name)}" placeholder="${A ? 'اسمك' : 'Your name'}"></label>
      <label>${A ? 'التاريخ' : 'Date'}<input type="date" data-sf="date" value="${esc(n.ymd)}"></label>
      <div class="sch-pl"><span>${A ? 'المكان' : 'Place'}</span><b>${esc(A ? n.pl.ar : n.pl.en)}</b><button type="button" class="linkbtn" data-sact="place">${A ? 'غيّر المكان' : 'Change place'}</button></div>
    </div>`;
    if (!sc.stops.length) h += `<div class="agempty"><p><b>${A ? 'لا توجد محطات بعد' : 'No stops yet'}</b></p><p>${A ? 'اضغط «محطة جديدة» لتبدأ.' : 'Tap New stop to begin.'}</p></div>`;
    sc.stops.forEach((st, k) => {
      h += `<section class="sch-stop" aria-label="${A ? 'المحطة' : 'Stop'} ${k + 1}"><div class="sch-sh"><h3>${A ? 'المحطة' : 'Stop'} ${k + 1}</h3><span class="sch-sctl">`
        + `<button type="button" data-smove="${k}" data-d="-1" aria-label="${A ? 'المحطة إلى الأعلى' : 'Move stop up'}"${k === 0 ? ' aria-disabled="true"' : ''}>↑</button>`
        + `<button type="button" data-smove="${k}" data-d="1" aria-label="${A ? 'المحطة إلى الأسفل' : 'Move stop down'}"${k === sc.stops.length - 1 ? ' aria-disabled="true"' : ''}>↓</button>`
        + `<button type="button" data-sdel="${k}">${A ? 'حذف المحطة' : 'Remove stop'}</button></span></div>`;
      if (st.ids.length) {
        h += `<table class="sch-t"><thead><tr><th>${A ? 'الجرم' : 'Object'}</th><th>${A ? 'النوع' : 'Type'}</th><th>${A ? 'المطلع المستقيم' : 'RA'}</th><th>${A ? 'الميل' : 'Dec'}</th><th>${A ? 'الشروق' : 'Rise'}</th><th>${A ? 'الغروب' : 'Set'}</th><th><span class="sr">${A ? 'ترتيب' : 'Order'}</span></th></tr></thead><tbody>`;
        st.ids.forEach((id, j) => {
          const it = itemOf(l, id), r = row(it, n, lang);
          h += `<tr><td class="sch-n"><b>${esc(r.name)}</b>${r.sub ? ` <span class="sch-cat">${esc(r.sub)}</span>` : ''}</td><td data-l="${A ? 'النوع' : 'Type'}">${esc(r.type)}</td><td data-l="${A ? 'المطلع المستقيم' : 'RA'}"><bdi dir="ltr">${r.ra}</bdi></td><td data-l="${A ? 'الميل' : 'Dec'}"><bdi dir="ltr">${r.dec}</bdi></td><td data-l="${A ? 'الشروق' : 'Rise'}"><bdi dir="ltr">${esc(r.rise)}</bdi></td><td data-l="${A ? 'الغروب' : 'Set'}"><bdi dir="ltr">${esc(r.set)}</bdi></td>`
            + `<td class="sch-ctl"><button type="button" data-oup="${k}:${j}" aria-label="${A ? 'إلى الأعلى' : 'Move up'}"${j === 0 ? ' aria-disabled="true"' : ''}>↑</button><button type="button" data-odown="${k}:${j}" aria-label="${A ? 'إلى الأسفل' : 'Move down'}"${j === st.ids.length - 1 ? ' aria-disabled="true"' : ''}>↓</button>`
            + (sc.stops.length > 1 ? `<select data-oto="${k}:${j}" aria-label="${A ? 'انقل إلى محطة' : 'Move to stop'}"><option value="">${A ? 'انقل…' : 'Move…'}</option>${sc.stops.map((_, q) => q === k ? '' : `<option value="${q}">${A ? 'المحطة' : 'Stop'} ${q + 1}</option>`).join('')}</select>` : '')
            + `<button type="button" data-orm="${k}:${j}" aria-label="${A ? 'أخرجه من الجدول' : 'Take out of the schedule'}">✕</button></td></tr>`
            + `<tr class="sch-nr"><td colspan="7"><textarea class="agnote" data-snote="${esc(id)}" rows="1" aria-label="${A ? 'ملاحظات' : 'Notes'}: ${esc(r.name)}" placeholder="${A ? 'ملاحظاتك…' : 'Your notes…'}">${esc(it.note || '')}</textarea></td></tr>`;
        });
        h += `</tbody></table>`;
      }
      h += pool.length ? `<label class="sch-add"><span class="sr">${A ? 'أضف إلى المحطة' : 'Add to stop'} ${k + 1}</span><select data-sadd="${k}"><option value="">+ ${A ? 'أضف من القائمة…' : 'Add from the list…'}</option>${pool.map(opt).join('')}</select></label>`
        : (st.ids.length ? '' : `<p class="muted sch-none">${A ? 'كل ما في القائمة موضوع في محطات. أضف المزيد بزر «+ ليلتي» في أي صفحة.' : 'Everything in the list is in a stop. Add more with + My night on any page.'}</p>`);
      h += `</section>`;
    });
    h += `<div class="agbar"><button type="button" data-sact="new">+ ${A ? 'محطة جديدة' : 'New stop'}</button>`;
    if (pool.length && sc.stops.length) h += `<span class="muted" style="font-size:15px">${A ? `ليست في الجدول بعد: ${pool.length}` : `Not in the schedule yet: ${pool.length}`}</span>`;
    h += `</div>`;
    const any = sc.stops.some(st => st.ids.length);
    h += `<div class="agbar sch-go"><button type="button" class="pbtn main" data-sact="pdf"${any ? '' : ' disabled'}>${busy ? (A ? 'جارٍ التحضير…' : 'Preparing…') : (A ? 'نزّل PDF' : 'Download PDF')}</button><button type="button" class="pbtn" data-sact="guide"${l.items.length ? '' : ' disabled'}>${A ? 'وضع المرشد' : 'Guide mode'}</button><label class="sch-pn"><input type="checkbox" data-spn${sc.pdfNotes !== false ? ' checked' : ''}> ${A ? 'أضف الملاحظات إلى PDF' : 'Include notes in the PDF'}</label></div>`;
    h += `<p class="vref" style="white-space:normal">${A ? `الأوقات بتوقيت ${esc(n.pl.ar)}. الإحداثيات لعام 2000 (J2000)؛ ومواضع الشمس والقمر والكواكب لمساء ذلك اليوم. «ظاهر دائمًا»: لا يغيب عن هذا المكان.` : `Times are local to ${esc(n.pl.en)}. Coordinates are J2000; for the Sun, Moon and planets, where they are that evening. "Always visible": it never sets from this place.`}</p>`;
    return h + `</div>`;
  }

  // ---- guide mode: one stop at a time ----
  function guideHTML(l, sc, n, lang) {
    const A = lang === 'ar', stops = gStops(l, sc), byStop = sc.stops.some(x => x.ids.length), k = Math.min(guide.stop, stops.length - 1), st = stops[k], now = Date.now();
    if (!st) { guide = null; return view === 'sched' ? html(l, lang) : ''; }
    let h = `<div class="sch sch-guide">`;
    h += `<div class="sch-gtop"><span>${byStop ? (A ? `المحطة ${k + 1} من ${stops.length}` : `Stop ${k + 1} of ${stops.length}`) : (A ? `${k + 1} من ${stops.length}` : `${k + 1} of ${stops.length}`)} · ${esc(titleOf(l, sc, A))}</span><button type="button" data-sact="gclose">${A ? 'إغلاق' : 'Close'}</button></div>`;
    h += `<div class="sch-prog" aria-hidden="true">${stops.map((_, q) => `<span${q <= k ? ' class="on"' : ''}></span>`).join('')}</div>`;
    st.ids.forEach((id, j) => {
      const it = itemOf(l, id), r = row(it, n, lang), inf = AG.info(it, lang) || {color: 'var(--line)'};
      const aa = r.p ? altaz(r.p, now, n.pl) : null;
      const where = !aa ? '' : aa.alt > 0 ? (A ? `الآن: نحو ${dirOf(aa.az, 'ar')}، على ارتفاع ${Math.round(aa.alt)}°` : `Now: ${dirOf(aa.az, 'en')}, ${Math.round(aa.alt)}° up`) : (A ? 'الآن: تحت الأفق' : 'Now: below the horizon');
      const spec = it.t === 'con' ? it.key : it.t === 'star' ? `star:${it.ref}|${it.key}` : it.t === 'dso' ? `dso:${it.ref}|${r.name}` : it.t === 'planet' && PSKY_BODIES.has(it.ref) ? `body:${it.ref}` : it.t === 'pat' ? ((CALP.patterns.find(x => x.id === it.ref) || {}).refCon || '') : '';
      h += `<article class="sch-gi${j === 0 ? ' first' : ''}"><div class="sch-gh"><span class="agdot" style="background:${inf.color}"></span><div><h3>${esc(r.name)}</h3><span class="agtype">${esc(r.type)}</span></div></div>`;
      if (where) h += `<p class="sch-where">${where}</p>`;
      h += `<p class="sch-rs">${A ? 'الشروق' : 'Rise'} <bdi dir="ltr">${esc(r.rise)}</bdi> · ${A ? 'الغروب' : 'Set'} <bdi dir="ltr">${esc(r.set)}</bdi></p>`;
      if (it.note) h += `<p class="sch-note"><span>${A ? 'ملاحظاتك' : 'Your notes'}</span>${esc(it.note)}</p>`;
      h += `<div class="sch-gb">${spec ? `<button type="button" class="pbtn" data-psky="${esc(spec)}">${A ? 'اعرضه في خريطة السماء' : 'Show in sky map'}</button>` : ''}</div>`;
      h += `<details class="sch-more"><summary>${A ? 'المزيد عنه' : 'More about it'}</summary><div class="agdet">${AG.detail(it, lang)}</div></details></article>`;
    });
    h += `<div class="agnav stk"><button type="button" data-sact="gprev"${k === 0 ? ' aria-disabled="true"' : ''}>${byStop ? (A ? '→ المحطة السابقة' : '← Previous stop') : (A ? '→ السابق' : '← Previous')}</button><span class="agpos">${k + 1} / ${stops.length}</span><button type="button" data-sact="gnext"${k === stops.length - 1 ? ' aria-disabled="true"' : ''}>${byStop ? (A ? 'المحطة التالية ←' : 'Next stop →') : (A ? 'التالي ←' : 'Next →')}</button></div>`;
    return h + `</div>`;
  }

  // ---- the PDF: drawn on canvases (so Arabic is shaped by the browser), then wrapped as a PDF file ----
  async function pdf(l, lang) {
    const A = lang === 'ar', sc = sch(l), n = night(sc), stops = sc.stops.filter(st => st.ids.length);
    const body = A ? '"Amiri", serif' : '"Crimson Pro", Georgia, serif';
    try { await Promise.all([`400 12px ${body}`, `700 12px ${body}`].map(f => document.fonts.load(f))); } catch (e) {}
    const PW = 595.28, PH = 841.89, S = 2.5, M = 50, pages = [];
    let cv, c, y;
    const cols = [26, 92, 98, 82, 82, 57, 58], heads = A ? ['#', 'الجرم', 'النوع', 'المطلع المستقيم', 'الميل', 'الشروق', 'الغروب'] : ['#', 'Object', 'Type', 'RA', 'Dec', 'Rise Time', 'Set Time'];
    const xs = []; { let x = M; cols.forEach(w => { xs.push(x); x += w; }); }
    const colX = i => A ? PW - xs[i] - cols[i] : xs[i];   // Arabic: the columns run right to left
    const font = (sz, bold) => { c.font = `${bold ? 700 : 400} ${sz}px ${body}`; };
    const wrap = (txt, w) => { const out = []; let line = ''; String(txt).split(/\s+/).forEach(wd => { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { out.push(line); line = wd; } else line = t; }); if (line) out.push(line); return out.length ? out : ['']; };
    const cell = (i, lines, top, h, align, bold) => {
      font(10.5, bold); c.fillStyle = '#111';
      const x = colX(i), w = cols[i], lh = 13, y0 = top + (h - lines.length * lh) / 2 + 10;
      lines.forEach((t, q) => { c.direction = A && /[\u0600-\u06FF]/.test(t) ? 'rtl' : 'ltr';   /* numbers and Latin names run left to right, even in Arabic */ c.textAlign = align === 'c' ? 'center' : (A ? 'right' : 'left'); c.fillText(t, align === 'c' ? x + w / 2 : A ? x + w - 6 : x + 6, y0 + q * lh); });
    };
    const box = (x, yy, w, h) => { c.strokeStyle = '#444'; c.lineWidth = 0.75; c.strokeRect(x, yy, w, h); };
    const head = () => {
      const hh = 20; c.fillStyle = '#fff'; c.fillRect(M, y, PW - 2 * M, hh);
      heads.forEach((t, i) => { box(colX(i), y, cols[i], hh); cell(i, [t], y - 1, hh, 'c', true); }); y += hh;
    };
    const page = first => {
      cv = document.createElement('canvas'); cv.width = Math.round(PW * S); cv.height = Math.round(PH * S); c = cv.getContext('2d');
      c.scale(S, S); c.fillStyle = '#fff'; c.fillRect(0, 0, PW, PH); pages.push(cv); y = M;
      if (first) {
        const ttl = titleOf(l, sc, A), shown = A ? ttl : ttl.toUpperCase();
        font(15, false); c.direction = A ? 'rtl' : 'ltr'; c.textAlign = 'center'; const tw = c.measureText(shown).width;
        c.fillStyle = '#ffff00'; c.fillRect(PW / 2 - tw / 2 - 2, y + 26, tw + 4, 19); c.fillStyle = '#111'; c.fillText(shown, PW / 2, y + 40);
        y += 90; font(12, false); c.textAlign = A ? 'right' : 'left';
        const lx = A ? PW - M - 12 : M + 12, dt = `${String(n.d).padStart(2, '0')}/${String(n.m).padStart(2, '0')}/${n.y}`;
        const meta = [];
        if (sc.name) meta.push((A ? 'الاسم: ' : 'Name: ') + sc.name);
        meta.push((A ? 'التاريخ: ' : 'Date: ') + dt, (A ? 'المكان: ' : 'Place: ') + (A ? n.pl.ar : n.pl.en));
        meta.forEach(t => { c.fillText(t, lx, y); y += 17; });
        y += 40;
      }
      head();
    };
    page(true);
    stops.forEach((st, k) => {
      const rows = st.ids.map(id => row(itemOf(l, id), n, lang));
      font(10.5, false);
      const nm = r => wrap(r.name, cols[1] - 12).concat(r.sub ? [r.sub] : []);
      const withNotes = sc.pdfNotes !== false, notes = st.ids.map(id => withNotes ? String((itemOf(l, id) || {}).note || '').trim() : '');
      const noteW = PW - 2 * M - cols[0] - 12, noteL = q => { if (!notes[q]) return []; font(10, false); return notes[q].split(/\n+/).flatMap(par => wrap(par, noteW)); };
      const nh = rows.map((_, q) => { const n = noteL(q).length; return n ? 8 + 12.5 * n : 0; });
      const hs = rows.map(r => 16 + 13 * Math.max(nm(r).length, wrap(r.type, cols[2] - 12).length, wrap(r.rise, cols[5] - 8).length, wrap(r.set, cols[6] - 8).length));
      const total = hs.reduce((a, b) => a + b, 0) + nh.reduce((a, b) => a + b, 0);
      if (y + total > PH - M - 20) page(false);
      if (k % 2 === 0) { c.fillStyle = '#d0d0d0'; c.fillRect(M, y, PW - 2 * M, total); }
      box(colX(0), y, cols[0], total); cell(0, [String(k + 1)], y, total, 'c', true);
      let yy = y;
      rows.forEach((r, j) => {
        const h = hs[j];
        [[1, nm(r), 'l', false], [2, wrap(r.type, cols[2] - 12), 'l', false], [3, [r.ra], 'c', true], [4, [r.dec], 'c', true], [5, wrap(r.rise, cols[5] - 8), 'c', true], [6, wrap(r.set, cols[6] - 8), 'c', true]]
          .forEach(([i, lines, al, b]) => cell(i, lines, yy, h, al, b));
        yy += h;
        if (nh[j]) {   // the note: one band across the row's columns, in italics
          const x0 = A ? M : M + cols[0], lines = noteL(j); c.strokeStyle = '#999'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + PW - 2 * M - cols[0], yy); c.stroke();
          c.font = `italic 400 10px ${body}`; c.fillStyle = '#333';
          const lab = A ? 'ملاحظة: ' : 'Note: ', lw = c.measureText(lab).width, xr = PW - M - cols[0] - 6;
          lines.forEach((t, q) => {
            const yl = yy + 13 + q * 12.5, rtl = /[\u0600-\u06FF]/.test(t);
            if (!A) { c.direction = 'ltr'; c.textAlign = 'left'; c.fillText((q === 0 ? lab : '') + t, x0 + 6, yl); return; }
            // Arabic page: the label on the right, the note in its own direction beside it (an English note stays left to right)
            if (q === 0) { c.direction = 'rtl'; c.textAlign = 'right'; c.fillText(lab, xr, yl); }
            c.direction = rtl ? 'rtl' : 'ltr'; c.textAlign = 'right'; c.fillText(t, xr - (q === 0 ? lw : 0), yl);
          });
          yy += nh[j];
        }
      });
      box(M, y, PW - 2 * M, total); { let ry = y; rows.forEach((_, j) => { for (let i = 1; i < 7; i++) box(colX(i), ry, cols[i], hs[j]); ry += hs[j] + nh[j]; }); }
      y += total;
    });
    // a quiet footer on every page
    pages.forEach((p, i) => { const g = p.getContext('2d'); g.font = `400 9px ${body}`; g.fillStyle = '#666'; g.direction = 'ltr'; g.textAlign = 'left'; g.fillText('Sky Guide · yousef-ay12.github.io/SkyGuide', M, PH - 24); g.textAlign = 'right'; g.fillText(`${i + 1} / ${pages.length}`, PW - M, PH - 24); });
    const jpegs = pages.map(p => { const b = atob(p.toDataURL('image/jpeg', 0.9).split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return {bytes: u, w: p.width, h: p.height}; });
    return pdfFile(jpegs, PW, PH);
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
  // hand the file over: the share sheet where the phone has one (iPhone: Save to Files, AirDrop, WhatsApp), else a download
  function deliver(blob, name) {
    const file = new File([blob], name, {type: 'application/pdf'});
    if (navigator.canShare && navigator.share && navigator.canShare({files: [file]})) return navigator.share({files: [file], title: name}).catch(() => {});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  const toGuide = () => { const g = document.querySelector('.sch-guide') || document.getElementById('card'); window.scrollTo({top: Math.max(0, g.getBoundingClientRect().top + scrollY - 70)}); };
  // open guide mode, at the stop that holds a given thing (or the first)
  function start(l, id) {
    const stops = gStops(l, sch(l)), k = id ? Math.max(0, stops.findIndex(st => st.ids.includes(id))) : 0;
    ensure(l); guide = {stop: k}; render(); toGuide();
  }
  // ---- what the buttons do ----
  function bind(card, l) {
    card.querySelectorAll('[data-aview]').forEach(b => b.addEventListener('click', () => { view = b.dataset.aview; guide = null; render(); }));
    if (view !== 'sched' && !guide) return;
    const sc = sch(l), re = () => { AG.save(); render(); }, at = s => s.split(':').map(Number);
    card.querySelectorAll('[data-sf]').forEach(inp => inp.addEventListener(inp.type === 'date' ? 'change' : 'input', () => {
      const f = inp.dataset.sf; sc[f] = inp.value.slice(0, 60);
      if (f === 'date') re(); else { clearTimeout(inp._h); inp._h = setTimeout(() => AG.save(), 300); }
    }));
    card.querySelectorAll('[data-snote]').forEach(t => {
      const it = l.items.find(x => idOf(x) === t.dataset.snote), fit = () => { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }; fit();
      t.addEventListener('input', () => { if (!it) return; it.note = t.value.slice(0, 2000); fit(); clearTimeout(t._h); t._h = setTimeout(() => AG.save(), 300); });
    });
    const pn = card.querySelector('[data-spn]'); if (pn) pn.addEventListener('change', () => { sc.pdfNotes = pn.checked; AG.save(); });
    card.querySelectorAll('[data-sadd]').forEach(s => s.addEventListener('change', () => { if (s.value) { sc.stops[+s.dataset.sadd].ids.push(s.value); re(); } }));
    card.querySelectorAll('[data-smove]').forEach(b => b.addEventListener('click', () => { const k = +b.dataset.smove, j = k + +b.dataset.d; if (j < 0 || j >= sc.stops.length) return; [sc.stops[k], sc.stops[j]] = [sc.stops[j], sc.stops[k]]; re(); }));
    card.querySelectorAll('[data-sdel]').forEach(b => b.addEventListener('click', () => { sc.stops.splice(+b.dataset.sdel, 1); re(); }));
    const mv = (s, d) => { const [k, j] = at(s), ids = sc.stops[k].ids, q = j + d; if (q < 0 || q >= ids.length) return; [ids[j], ids[q]] = [ids[q], ids[j]]; re(); };
    card.querySelectorAll('[data-oup]').forEach(b => b.addEventListener('click', () => mv(b.dataset.oup, -1)));
    card.querySelectorAll('[data-odown]').forEach(b => b.addEventListener('click', () => mv(b.dataset.odown, 1)));
    card.querySelectorAll('[data-orm]').forEach(b => b.addEventListener('click', () => { const [k, j] = at(b.dataset.orm); sc.stops[k].ids.splice(j, 1); re(); }));
    card.querySelectorAll('[data-oto]').forEach(s => s.addEventListener('change', () => { if (s.value === '') return; const [k, j] = at(s.dataset.oto), id = sc.stops[k].ids.splice(j, 1)[0]; sc.stops[+s.value].ids.push(id); re(); }));
    card.querySelectorAll('[data-sact]').forEach(b => b.addEventListener('click', async () => {
      const a = b.dataset.sact;
      if (a === 'new') { sc.stops.push({ids: []}); re(); const s = card.ownerDocument.querySelectorAll('[data-sadd]'); if (s.length) s[s.length - 1].focus(); }
      else if (a === 'place') { setCulture('calendar'); window.scrollTo({top: 0}); }
      else if (a === 'guide') { start(l); return; { const g = document.querySelector('.sch-guide') || document.getElementById('card'); window.scrollTo({top: Math.max(0, g.getBoundingClientRect().top + scrollY - 70)}); } }
      else if (a === 'gclose') { guide = null; render(); }
      else if (a === 'gprev' || a === 'gnext') { guide.stop = Math.max(0, guide.stop + (a === 'gnext' ? 1 : -1)); render(); { const g = document.querySelector('.sch-guide') || document.getElementById('card'); window.scrollTo({top: Math.max(0, g.getBoundingClientRect().top + scrollY - 70)}); } }
      else if (a === 'pdf' && !busy) {
        busy = true; b.textContent = ar() ? 'جارٍ التحضير…' : 'Preparing…';
        try {
          await Promise.all(l.items.map(it => pos.has(idOf(it)) ? null : PSKY.coords(it).then(p => pos.set(idOf(it), p), () => pos.set(idOf(it), null))));
          const blob = await pdf(l, state.lang), nm = titleOf(l, sc, ar()).replace(/[^\w؀-ۿ-]+/g, '-').replace(/^-+|-+$/g, '') || 'sky-guide';
          await deliver(blob, `${nm}-${night(sc).ymd}.pdf`);
        } catch (e) { console.error(e); alert(ar() ? 'تعذّر إنشاء الملف.' : 'Could not make the file.'); }
        busy = false; render();
      }
    }));
  }
  return {tabs, html, bind, on: () => view === 'sched', guiding: () => !!guide, guide: start, openSchedule: () => { view = 'sched'; guide = null; }, _pdf: pdf};   // _pdf: for the tests
})();
