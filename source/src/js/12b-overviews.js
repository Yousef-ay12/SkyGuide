/* ---------- Overview pages for Stories and Tonight (Science has its own in 09g-science-overview.js) ---------- */
const plainText = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cutText = (s, n) => s.length > n ? s.slice(0, s.lastIndexOf(' ', n) > n * 0.6 ? s.lastIndexOf(' ', n) : n) + '…' : s;
function culHubHTML(cul, lang) {
  const ar = lang === 'ar', cu = CULTURES.find(c => c.id === cul) || CULTURES[0];
  const sky = ar ? CUL_AR_SKY[cu.id] : cname(cu.id) + ' sky';
  const keys = DATA.constellations.filter(c => !c.hidden && !ARAB_SRC.has(c.key) && (DATA.lore[c.key] || {})[cu.id]).map(c => c.key);
  const ent = k => { const e = DATA.lore[k][cu.id]; return ar && e.ar ? e.ar : e; };
  const story = k => { const e = ent(k); return {title: plainText((e.stories && e.stories[0] || {}).title), seen: plainText(e.seen)}; };
  // the featured story: one of this culture's constellations well placed this month
  let feat = keys[0];
  try { calInit(); const pl = placeObj(), M = new Date(Date.now() + pl.tz * 36e5).getUTCMonth();
    const best = Object.values(CAL.iau).filter(v => v.vis.month === M && keys.includes(v.key)).map(v => ({k: v.key, alt: 90 - Math.abs(pl.lat - v.vis.dec)})).sort((a, b) => b.alt - a.alt);
    if (best.length && best[0].alt > 20) feat = best[0].k; } catch (e) {}
  let h = `<div class="hub${ar ? ' rtl' : ''}"${ar ? ' dir="rtl" lang="ar"' : ''} style="--cc:var(--c-${cu.id})">`;
  h += sevenSkiesHTML(cu.id, ar);
  h += `<div class="hub-top"><div class="eyebrow"><span class="dot"></span>${ar ? 'القصص' : 'Stories'}</div><h2>${esc(sky)}</h2><p class="muted">${ar ? `كيف قرأ الناس حول العالم النجوم نفسها. ${keys.length} كوكبة لها قصص في ${CUL_AR_SKY[cu.id]}.` : `How people across the world read the same stars. ${keys.length} constellations have ${cname(cu.id)} stories.`}</p></div>`;
  if (feat) {
    const c = byKey[feat], s = story(feat);
    h += `<div class="cul-feat"><div class="cf-chart chart">${DATA.charts[feat] || ''}<span class="cf-tag">${ar ? `${esc(CUL_AR_SKY[cu.id])}، في السماء هذا الشهر` : `${esc(cname(cu.id))} sky, up this month`}</span></div>
      <div class="cf-body"><div class="cf-ttl"><b>${esc(ar ? c.ar : c.latin)}</b><span lang="${ar ? 'en' : 'ar'}">${esc(ar ? c.latin : c.ar)}</span></div>${s.title ? `<p class="cf-st">${esc(s.title)}</p>` : ''}<p class="cf-seen">${esc(cutText(s.seen, 190))}</p>
      <div class="cf-acts"><button type="button" class="pbtn main" data-ocon="${feat}">${ar ? 'اقرأ القصة' : 'Read the story'}</button>${AG.btn({t: 'con', key: feat, cul: cu.id}, lang)}</div></div></div>`;
  }
  h += `<h3 class="hub-h">${ar ? `قصص ${esc(CUL_AR_SKY[cu.id])}` : `Stories of the ${esc(cname(cu.id))} sky`}</h3><div class="cul-grid">`;
  if (cu.id === 'arab' && (DATA.lore.QUR || {}).arab) h += `<div class="cul-card cul-qur"><button type="button" class="cul-open" data-ocon="QUR"><b>${ar ? 'القرآن والسماء' : 'The Quran and the sky'}</b><span lang="ar" class="cul-ar">القرآن والسماء</span><span class="cul-st">${ar ? 'آيات عن الفلك، مجموعة بحسب الموضوع' : 'Verses about astronomy, grouped by theme'}</span></button></div>`;
  if (cu.id === 'arab' && (DATA.lore.POE || {}).arab) h += `<div class="cul-card cul-qur"><button type="button" class="cul-open" data-ocon="POE"><b>${ar ? 'الشعر وأنواء العرب' : 'Poems and the star calendar'}</b><span lang="ar" class="cul-ar">الشعر وأنواء العرب</span><span class="cul-st">${ar ? 'أشعار في القمر والكواكب والنجوم، وما قالته العرب عند طلوع كل نجم' : 'Poems about the Moon, planets and stars, and what the Arabs said as each star rose'}</span></button></div>`;
  if (cu.id === 'arab' && (DATA.lore.FIG || {}).arab) h += `<div class="cul-card cul-qur"><button type="button" class="cul-open" data-ocon="FIG"><b>${ar ? 'صور تمتد عبر السماء' : 'Figures across the sky'}</b><span lang="ar" class="cul-ar">صور تمتد عبر السماء</span><span class="cul-st">${ar ? 'صور عربية تمتد عبر عدة كوكبات، برسوم الصوفي وحكاياتها وأقوالها' : "Arab figures that stretch across several constellations, with al-Sufi's art, stories and sayings"}</span></button></div>`;
  h += keys.filter(k => k !== feat).map(k => { const c = byKey[k], s = story(k);
    return `<div class="cul-card"><button type="button" class="cul-open" data-ocon="${k}"><b>${esc(ar ? c.ar : c.latin)}</b><span class="cul-ar" lang="${ar ? 'en' : 'ar'}">${esc(ar ? c.latin : c.ar)}</span><span class="cul-st">${esc(cutText(s.title || s.seen, 70))}</span></button>${AG.btn({t: 'con', key: k, cul: cu.id}, lang, true)}</div>`; }).join('');
  return h + `</div></div>`;
}
// tonight, for the chosen place: when the Moon rises and sets, and the brightest stars and deep-sky objects that stand high during the tour
const COMPASS = {en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], ar: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي']};
let TN_HAS = null;   // which stars and objects have their own card
function tonightMoreHTML(pl, st, Y, M, D, lang) {
  const ar = lang === 'ar', tz = pl.tz, hhmm = t => { const d = new Date(t + tz * 36e5); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const malt = t => { const m = SKY.moon(t); return SKY.altaz(m.ra, m.dec, t, pl.lat, pl.lon).alt - 0.125; };   // 0.125°: the Moon's rim with refraction
  // Moon: rise and set between noon today and noon tomorrow
  const t0 = localUTC(Y, M, D, 12, tz), ev = []; let pa = malt(t0);
  for (let t = t0 + 6e5; t <= t0 + 864e5; t += 6e5) { const a = malt(t); if ((pa < 0) !== (a < 0)) ev.push([a > 0 ? 'rise' : 'set', t - 6e5 * a / (a - pa)]); pa = a; }
  const up0 = malt(t0) > 0;
  let moon = ev.map(([k, t]) => `<span>${k === 'rise' ? (ar ? 'شروق القمر' : 'Moonrise') : (ar ? 'غروب القمر' : 'Moonset')} <b><bdi dir="ltr">${hhmm(t)}</bdi></b>${t >= t0 + 432e5 ? (ar ? ' (صباح الغد)' : ' (tomorrow)') : ''}</span>`).join('');
  if (!ev.length) moon = `<span>${up0 ? (ar ? 'القمر فوق الأفق طوال الليل' : 'The Moon is up all night') : (ar ? 'القمر تحت الأفق طوال الليل' : 'The Moon stays below the horizon all night')}</span>`;
  // the middle of the tour
  const hm = s => { const [h, m] = String(s || '21:00').split(':').map(Number); return (h || 0) + (m || 0) / 60; };
  let a = hm(st.tourStart), b = hm(st.tourEnd); if (b <= a) b += 24; const tm = localUTC(Y, M, D, 0, tz) + ((a + b) / 2) * 36e5;
  if (!TN_HAS) { TN_HAS = {star: new Set(), dso: new Set()}; Object.keys(DATA.sci).forEach(k => (DATA.sci[k].parts || []).forEach(p => { p.stars.forEach(x => TN_HAS.star.add(x.name)); (p.dsos || []).forEach(x => TN_HAS.dso.add(x.id)); })); }
  const where = (ra, dec) => SKY.altaz(ra, dec, tm, pl.lat, pl.lon);
  const dir = az => COMPASS[ar ? 'ar' : 'en'][Math.round(az / 45) % 8];
  const item = (kind, ref, name, alt, az, extra) => { const txt = `<b>${name}</b><span class="tn-w">${ar ? 'نحو ' + dir(az) : dir(az)} · <bdi dir="ltr">${Math.round(alt)}°</bdi>${extra}</span>`;
    return `<li>${TN_HAS[kind].has(ref) ? `<button type="button" class="tn-go" data-tgo="${kind}" data-ref="${esc(ref)}">${txt}</button>` : `<span class="tn-go">${txt}</span>`}</li>`; };
  const stars = Object.values(CALP.stars).filter(s => s.name && s.vmag <= 2.1).map(s => ({s, p: where(s.ra, s.dec)})).filter(x => x.p.alt >= 25).sort((x, y) => x.s.vmag - y.s.vmag).slice(0, 5);
  const dsos = allDsos().map(({d}) => ({d, q: DSO_POS[d.id]})).filter(x => x.q && x.d.mag != null && x.d.mag <= 6.5).map(x => ({d: x.d, p: where(x.q[0], x.q[1])})).filter(x => x.p.alt >= 30).sort((x, y) => x.d.mag - y.d.mag)
    .filter((x, i, a) => { const base = (x.d.name || x.d.cat || '').replace(/\s*\(.*$/, ''); return a.findIndex(y => (y.d.name || y.d.cat || '').replace(/\s*\(.*$/, '') === base) === i; }).slice(0, 5);
  const sl = stars.map(({s, p}) => item('star', s.name, esc(ar ? (DATA.starAr[s.name] || s.name) : s.name), p.alt, p.az, '')).join('');
  const dl = dsos.map(({d, p}) => item('dso', d.id, `<bdi dir="ltr">${esc(d.name || d.cat)}</bdi>`, p.alt, p.az, d.name && d.cat ? ` · <bdi dir="ltr">${esc(d.cat)}</bdi>` : '')).join('');
  return `<div class="ah-more"><div class="tn-moon">${moon}</div>`
    + `<p class="tn-at muted">${ar ? `أعلى ما في السماء نحو الساعة <bdi dir="ltr">${hhmm(tm)}</bdi> (منتصف جولتك). الرقم هو الارتفاع فوق الأفق.` : `High in the sky at about <bdi dir="ltr">${hhmm(tm)}</bdi> (the middle of your tour). The number is the height above the horizon.`}</p>`
    + `<div class="tn-cols">${sl ? `<div><span class="sect-lbl">${ar ? 'ألمع النجوم' : 'Brightest stars'}</span><ul class="tn-list">${sl}</ul></div>` : ''}${dl ? `<div><span class="sect-lbl">${ar ? 'أجرام عميقة' : 'Deep-sky objects'}</span><ul class="tn-list">${dl}</ul></div>` : ''}</div></div>`;
}
function astroHubHTML(lang) {
  const ar = lang === 'ar';
  let h = `<div class="hub ahub tn-page${ar ? ' rtl' : ''}"${ar ? ' dir="rtl" lang="ar"' : ''} style="--cc:var(--c-cal)">`;
  // tonight: the night at the chosen place, how high the best things climb, and My night beside it
  try { h += tonightHTML(lang); } catch (e) {}
  try { h += issBox(lang); } catch (e) {}
  const l = AG.active();
  let mn = `<aside class="tn-tour"><h3>${ar ? 'ليلتي' : 'My night'}</h3><p class="muted">${ar ? (l.items.length ? `${l.items.length} مختارات` : 'لم تضف شيئًا بعد') : (l.items.length ? `${l.items.length} ${l.items.length === 1 ? 'pick' : 'picks'}` : 'Nothing added yet')}</p>`;
  if (!l.items.length) mn += `<p class="muted ah-empty">${ar ? 'اضغط «+» بجانب أي جرم في الرسم، أو «+ ليلتي» على أي كوكبة أو قصة أو كوكب.' : 'Tap + beside anything on the chart, or + My night on any constellation, story or planet.'}</p>`;
  else mn += `<ul class="ah-items">${l.items.slice(0, 8).map(it => { const inf = AG.info(it, lang); if (!inf) return ''; return `<li><span class="dot" style="background:${inf.color}"></span><b>${esc(inf.title)}</b><span class="ah-type">${esc(inf.type)}</span></li>`; }).join('')}</ul>${l.items.length > 8 ? `<p class="muted ah-more">${ar ? `و${l.items.length - 8} أخرى` : `and ${l.items.length - 8} more`}</p>` : ''}`;
  mn += `<div class="tn-acts">${l.items.length ? `<button type="button" class="tn-pri" data-astrosched>${ar ? 'ابنِ الجدول' : 'Build the schedule'}</button>` : ''}<button type="button" class="tn-sec" data-astro="guide">${ar ? 'افتح ليلتي' : 'Open My night'}</button></div></aside>`;
  const card = (id, icon, t, d) => `<button type="button" class="ah-card" data-astro="${id}"><svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icon}</svg><b>${t}</b><span>${d}</span></button>`;
  h = h.replace('<!--tour-->', mn);
  h += `<div class="tn-more">`
    + card('plan', '<path d="M4 18l5-6 4 3 7-9"/><circle cx="20" cy="6" r="1.4"/>', ar ? 'خطّط لليلتك' : 'Plan a night', ar ? 'اختر ما يظهر الليلة خطوة بخطوة، ثم ابنِ جدولك' : 'Pick what is up tonight, step by step, then build your schedule')
    + card('events', '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><circle cx="15.5" cy="15" r="1.3" fill="currentColor"/>', ar ? 'ماذا بعد في السماء؟' : "What's next in the sky?", ar ? 'الكسوف والخسوف والشهب والكواكب، محسوبة لمكانك' : 'Eclipses, meteor showers and planets, worked out for your place')
    + card('calendar', '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', ar ? 'تقويم السماء' : 'Sky calendar', ar ? 'القمر والكواكب والأحداث، شهرًا بشهر' : 'The Moon, planets and events, month by month')
    + card('quiz', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>', ar ? 'اختبر معلوماتك' : 'Quiz', ar ? 'أسئلة عن السماء وقصصها وعلمها' : 'Questions on the sky, its stories and its science')
    + card('learn', '<path d="M3 8l9-4 9 4-9 4z"/><path d="M7 10v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5"/>', ar ? 'للمرشدين' : 'For guides', ar ? 'التواصل والمعدّات والتلسكوبات وتلوث الضوء' : 'Talking to guests, equipment, telescopes and light pollution')
    + `</div>`;
  return h + `</div>`;
}
const PLANET_AR = {mercury: 'عطارد', venus: 'الزهرة', mars: 'المريخ', jupiter: 'المشتري', saturn: 'زحل'};
// the Tonight page header, chart and events, for the place chosen in the Sky calendar
function tonightHTML(lang) {
  const ar = lang === 'ar'; calInit();
  const pl = placeObj(), st = CAL.st, tz = pl.tz, now = new Date(Date.now() + tz * 36e5);
  let Y = now.getUTCFullYear(), M = now.getUTCMonth(), D = now.getUTCDate();
  if (now.getUTCHours() < 6) { const p = new Date(Date.UTC(Y, M, D - 1)); Y = p.getUTCFullYear(); M = p.getUTCMonth(); D = p.getUTCDate(); }   // after midnight it is still last night
  const t0 = localUTC(Y, M, D, 16, tz), N = 57, step = 15 * 6e4, T = i => t0 + i * step;
  const hhmm = t => { const d = new Date(t + tz * 36e5); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const alt = (ra, dec, t) => SKY.altaz(ra, dec, t, pl.lat, pl.lon).alt;
  const sunA = [], moonA = [];
  for (let i = 0; i < N; i++) { const s = SKY.sun(T(i)), m = SKY.moon(T(i)); sunA.push(alt(s.ra, s.dec, T(i))); moonA.push(alt(m.ra, m.dec, T(i)) - 0.125); }
  const cross = (arr, thr, down) => { for (let i = 1; i < N; i++) { const a = arr[i - 1], b = arr[i]; if (down ? (a >= thr && b < thr) : (a < thr && b >= thr)) return T(i - 1) + step * (thr - a) / (b - a); } return null; };
  const sunset = cross(sunA, -0.83, true), dark = cross(sunA, -18, true), darkEnd = cross(sunA, -18, false);
  const mid = SKY.moon(dark || T(20)), illum = Math.round(mid.illum * 100);
  const moonDark = sunA.filter((s, i) => s < -18 && moonA[i] > 5).length * 15;
  const title = (illum < 15 || moonDark < 60) ? (ar ? 'ليلة مظلمة بلا قمر تقريبًا' : 'A dark, almost moonless night') : (illum > 85 && moonDark > 300) ? (ar ? 'ليلة قمرية مضيئة' : 'A bright moonlit night') : (ar ? 'القمر في السماء جزءًا من الليل' : 'The Moon is up for part of the night');
  const darkH = dark && darkEnd ? (darkEnd - dark) / 36e5 : 0, num = x => Number(x).toLocaleString(ar ? 'ar-EG' : 'en-US');
  // what to show: planets above the horizon after dark, the brightest stars, and the brightest deep-sky objects
  const di = sunA.findIndex(s => s < -18), de = N - 1 - [...sunA].reverse().findIndex(s => s < -18);
  const lo = di < 0 ? 8 : di, hi = di < 0 ? N - 9 : de;
  const starKey = {}; Object.keys(DATA.sci).forEach(k => (DATA.sci[k].parts || []).forEach(p => p.stars.forEach(x => { if (!starKey[x.name]) starKey[x.name] = k; })));
  const cands = [];
  ['mercury', 'venus', 'mars', 'jupiter', 'saturn'].forEach(p => { const pos = i => SKY.planet(p, T(i)); cands.push({kind: 'planet', it: {t: 'planet', key: 'SOL', ref: p}, name: ar ? (PLANET_AR[p] || p) : p[0].toUpperCase() + p.slice(1), type: ar ? 'كوكب' : 'Planet', at: i => { const q = pos(i); return alt(q.ra, q.dec, T(i)); }}); });
  Object.values(CALP.stars).filter(s => s.name && s.vmag <= 1.3 && starKey[s.name]).forEach(s => cands.push({kind: 'star', it: {t: 'star', key: starKey[s.name], ref: s.name}, name: ar ? (DATA.starAr[s.name] || s.name) : s.name, type: ar ? 'نجم' : 'Star', at: i => alt(s.ra, s.dec, T(i))}));
  allDsos().map(({d, key}) => ({d, key, q: DSO_POS[d.id]})).filter(x => x.q && x.d.mag != null && x.d.mag <= 4.5).forEach(({d, key, q}) => cands.push({kind: 'dso', it: {t: 'dso', key, ref: d.id}, name: d.name || d.cat, type: ar ? 'جرم عميق' : 'Deep sky', at: i => alt(q[0], q[1], T(i))}));
  cands.forEach(c => { c.alts = []; for (let i = 0; i < N; i++) c.alts.push(c.at(i)); let b = lo; for (let i = lo; i <= hi; i++) if (c.alts[i] > c.alts[b]) b = i; c.bi = b; c.best = c.alts[b]; });
  const pick = cands.filter(c => c.best >= 35).sort((a, b) => (a.kind === 'planet' ? -1 : 0) - (b.kind === 'planet' ? -1 : 0) || b.best - a.best);
  const objs = [...pick.filter(c => c.kind === 'planet').slice(0, 3), ...pick.filter(c => c.kind === 'star').slice(0, 3), ...pick.filter(c => c.kind === 'dso').slice(0, 2)];
  const COL = ['#7fa9ec', '#e3c27c', '#a893e6', '#4dbfb0', '#ee9a5c', '#9cc46b', '#e8776f', '#dde6f7'];
  objs.forEach((o, i) => { o.col = COL[i % COL.length]; });
  // the chart, drawn at a fixed size and scaled
  const W = 1000, Hc = 300, pl0 = 34, X = i => pl0 + (W - pl0 - 6) * i / (N - 1), Yp = a => 6 + (Hc - 32) * (1 - Math.max(a, -4) / 90);
  let g = '';
  for (let i = 0; i < N - 1; i++) { const s = sunA[i]; g += `<rect x="${X(i).toFixed(1)}" y="6" width="${(X(i + 1) - X(i) + .6).toFixed(1)}" height="${Hc - 32}" fill="${s > -6 ? '#26345a' : s > -12 ? '#17213e' : s > -18 ? '#0f1730' : '#080d1c'}"/>`; }
  [0, 30, 60, 90].forEach(a => { g += `<line x1="${pl0}" x2="${W - 6}" y1="${Yp(a)}" y2="${Yp(a)}" stroke="rgba(255,255,255,.07)"/><text x="${pl0 - 6}" y="${Yp(a) + 4}" text-anchor="end">${a}°</text>`; });
  for (let i = 8; i < N; i += 8) g += `<text x="${X(i)}" y="${Hc - 8}" text-anchor="middle">${hhmm(T(i))}</text>`;
  g += `<polyline points="${moonA.map((a, i) => `${X(i).toFixed(1)},${Yp(a).toFixed(1)}`).join(' ')}" fill="none" stroke="#edeff5" stroke-width="1.4" stroke-dasharray="4 5" opacity=".55"/>`;
  objs.forEach(o => { g += `<polyline points="${o.alts.map((a, i) => `${X(i).toFixed(1)},${Yp(a).toFixed(1)}`).join(' ')}" fill="none" stroke="${o.col}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="${X(o.bi)}" cy="${Yp(o.best)}" r="5" fill="${o.col}"/>`; });
  const rows = objs.map(o => `<li><span class="dot" style="background:${o.col}"></span><span class="tn-on"><b>${esc(o.name)}</b><span class="muted">${esc(o.type)} · ${ar ? 'الأفضل' : 'best'} <bdi dir="ltr">${hhmm(T(o.bi))}</bdi> · <bdi dir="ltr">${Math.round(o.best)}°</bdi></span></span>${AG.btn(o.it, lang, true)}</li>`).join('');
  // the Moon's next phases
  const ph = SKY.phases(Date.now(), Date.now() + 40 * 864e5).filter(p => p.k === 0 || p.k === 2).slice(0, 2);
  const ev = ph.map(p => `<div class="tn-ev"><span>${esc(fmtD(p.t, lang, {day: 'numeric', month: 'long'}))}</span><b>${p.k === 0 ? (ar ? 'المحاق' : 'New Moon') : (ar ? 'البدر' : 'Full Moon')}</b><p class="muted">${p.k === 0 ? (ar ? 'أظلم ليالي الشهر، الأفضل للمجرات ودرب التبانة.' : 'The darkest nights of the month, best for galaxies and the Milky Way.') : (ar ? 'القمر في أشد سطوعه، وقت جميل لرصد القمر نفسه.' : 'The Moon at its brightest: a good night to look at the Moon itself.')}</p></div>`).join('');
  return `<div class="tn-head"><div class="tn-ht"><p class="tn-eb">${esc(ar ? (pl.ar || pl.en) : pl.en)} · ${esc(fmtD(Date.UTC(Y, M, D), lang, {weekday: 'long', day: 'numeric', month: 'long'}))}</p><h2>${title}</h2>
      <p class="tn-line">${dark && darkEnd ? (ar ? `مظلمة تمامًا من <bdi dir="ltr">${hhmm(dark)}</bdi> حتى <bdi dir="ltr">${hhmm(darkEnd)}</bdi>. القمر مضاء <bdi dir="ltr">${illum}%</bdi>.` : `Fully dark from ${hhmm(dark)} to ${hhmm(darkEnd)}. The Moon is ${illum}% lit.`) : (ar ? 'لا تحلّ ظلمة كاملة الليلة.' : 'The sky never gets fully dark tonight.')}</p>
      <div class="tn-hb"><button type="button" class="tn-sec" data-astro="calendar">${ar ? 'غيّر المكان' : 'Change place'}</button><button type="button" class="tn-sec" data-psky="">${ar ? 'وجّه هاتفك إلى السماء' : 'Point at the sky'}</button></div></div>
    <div class="tn-kpis"><div><span>${ar ? 'الغروب' : 'Sunset'}</span><b><bdi dir="ltr">${sunset ? hhmm(sunset) : '–'}</bdi></b></div><div><span>${ar ? 'القمر' : 'Moon'}</span><b>${moonIcon(mid.illum, mid.waxing, pl.lat < 0, 26)} <bdi dir="ltr">${illum}%</bdi></b></div><div><span>${ar ? 'الظلام' : 'Dark sky'}</span><b>${ar ? `${num(Math.round(darkH * 10) / 10)} س` : `${darkH.toFixed(1)} h`}</b></div></div></div>
    <div class="tn-grid"><div class="tn-chart"><div class="tn-ch"><h3>${ar ? 'الارتفاع طوال الليل' : 'How high, all night'}</h3><span class="muted">${ar ? 'فوق 30° تسهل الرؤية. التظليل يبيّن الشفق، والخط المتقطع القمر.' : 'Above 30° is easy to see. Shading shows twilight; the dashed line is the Moon.'}</span></div>
      <svg viewBox="0 0 ${W} ${Hc}" role="img" aria-label="${ar ? 'ارتفاع أفضل أجرام الليلة من الغروب إلى الفجر' : 'Height of tonight’s best objects from sunset to dawn'}"><g fill="#8c96aa" font-size="13" font-family="Readex Pro, sans-serif">${g}</g></svg>
      <ul class="tn-objs">${rows}</ul></div><!--tour--></div>
    ${WX.box(pl, Y, M, D, 'mini')}${ev ? `<h3 class="tn-h3">${ar ? 'قادم قريبًا' : 'Coming up'}</h3><div class="tn-evs">${ev}</div>` : ''}
    <details class="tn-det"><summary>${ar ? 'تفاصيل الليلة: القمر وألمع النجوم والأجرام' : 'Tonight in detail: the Moon, brightest stars and objects'}</summary>${tonightMoreHTML(pl, st, Y, M, D, lang)}</details>`;
}
document.addEventListener('click', ev => {
  if (!ev.target.closest) return;
  const o = ev.target.closest('[data-ocon]'); if (o) { state.con = o.dataset.ocon; buildList(document.getElementById('q').value); render(); window.scrollTo({top: 0}); return; }
  const tg = ev.target.closest('[data-tgo]'); if (tg) { SEARCH.goTo(tg.dataset.tgo, tg.dataset.ref); return; }
  const a = ev.target.closest('[data-astro]'); if (a) { setCulture(a.dataset.astro); window.scrollTo({top: 0}); return; }
  if (ev.target.closest('[data-astrosched]')) { SCHED.openSchedule(); setCulture('guide'); window.scrollTo({top: 0}); }
});

// ---- the International Space Station on Tonight: its next visible passes from the chosen place (05c-iss.js) ----
function issPassesHTML(lang, failed) {
  const ar = lang === 'ar', pl = placeObj(), tz = pl.tz, now = Date.now();
  if (!ISS.ready(now)) return `<p class="muted tn-issnote">${navigator.onLine === false || failed ? (failed && navigator.onLine !== false ? (ar ? 'تعذّر تحميل مدار محطة الفضاء الآن. حاول لاحقًا.' : "The Space Station's orbit could not be downloaded right now. Try again later.") : ar ? 'اتصل بالإنترنت مرة واحدة لتحصل على مدار محطة الفضاء، ثم يعمل هذا دون اتصال لأسبوع تقريبًا.' : "Connect to the internet once to get the Space Station's orbit. After that this works offline for about a week.") : (ar ? 'جارٍ تحميل مدار محطة الفضاء…' : "Loading the Space Station's orbit…")}</p>`;
  const ps = ISS.passes(pl, now - 5 * 6e4, 5).filter(x => x.end > now).slice(0, 4);
  const dirs = ar ? ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'] : ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const dir = a => dirs[Math.round(a / 45) % 8], hm = t => { const d = new Date(t + tz * 36e5); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const dayOf = t => Math.floor((t + tz * 36e5) / 864e5), today = dayOf(now);
  const when = t => { const dd = dayOf(t) - today, h = new Date(t + tz * 36e5).getUTCHours();
    const lbl = dd === 0 ? (h < 12 ? (ar ? 'فجر اليوم' : 'This morning') : (ar ? 'الليلة' : 'Tonight')) : dd === 1 && h < 12 ? (ar ? 'فجر الغد' : 'Tomorrow morning') : dd === 1 ? (ar ? 'مساء الغد' : 'Tomorrow evening') : fmtD(t + tz * 36e5, lang, {weekday: 'long', day: 'numeric', month: 'short'});
    return `${lbl} · ${hm(t)}`; };
  const num = x => Number(x).toLocaleString(ar ? 'ar-EG' : 'en-US');
  const bright = m => m < -3 ? (ar ? 'ساطعة جدًا' : 'Very bright') : m < -1.5 ? (ar ? 'ساطعة' : 'Bright') : (ar ? 'خافتة نسبيًا' : 'Fairly faint');
  let h = '';
  if (!ps.length) h = `<p class="muted tn-issnote">${ar ? `لا مرور مرئيًا من ${esc(pl.ar || pl.en)} في الأيام الخمسة القادمة. لا تُرى المحطة إلا بعد الغروب أو قبل الشروق بساعات قليلة، حين تكون في ضوء الشمس والسماء مظلمة.` : `No visible passes from ${esc(pl.en)} in the next 5 days. The station can only be seen in the hours after sunset or before sunrise, when it is in sunlight and your sky is dark.`}</p>`;
  else h = `<div class="tn-evs">${ps.map(x => { const mins = Math.max(1, Math.round((x.end - x.start) / 6e4));
    const txt = ar ? `تظهر من ${dir(x.a0.az)} وتتجه إلى ${dir(x.a1.az)}، لمدة ${num(mins)} ${mins <= 10 && mins > 2 ? 'دقائق' : 'دقيقة'} تقريبًا. ${bright(x.mag)} (القدر \u2066${num(x.mag.toFixed(1))}\u2069).${x.shadow ? ' تختفي في ظل الأرض قبل أن تغيب.' : ''}`
      : `Appears in the ${dir(x.a0.az)} and moves to the ${dir(x.a1.az)}, for about ${mins} minute${mins === 1 ? '' : 's'}. ${bright(x.mag)} (magnitude ${x.mag.toFixed(1)}).${x.shadow ? " It fades into the Earth's shadow before it sets." : ''}`;
    return `<button type="button" class="tn-ev tn-issb" data-isspass="${x.tMax}"><span>${esc(when(x.start))}</span><b>${ar ? `حتى ${num(Math.round(x.max.alt))}° فوق الأفق` : `Up to ${Math.round(x.max.alt)}° high`}</b><p>${esc(txt)}</p><em>${ar ? 'اعرضها على خريطة السماء' : 'Show on the sky map'}</em></button>`; }).join('')}</div>`;
  const got = ISS.got ? fmtD(ISS.got + tz * 36e5, lang, {day: 'numeric', month: 'long'}) : '';
  return h + `<p class="muted tn-isscr">${ar ? `بيانات المدار من <a href="https://celestrak.org" target="_blank" rel="noopener">CelesTrak</a>${got ? `، حُدّثت في ${esc(got)}` : ''}. الأوقات بتوقيت ${esc(pl.ar || pl.en)}.` : `Orbit data from <a href="https://celestrak.org" target="_blank" rel="noopener">CelesTrak</a>${got ? `, updated ${esc(got)}` : ''}. Times for ${esc(pl.en)}.`}</p>`;
}
function issBox(lang) {
  const ar = lang === 'ar';
  setTimeout(() => { ISS.load().then(ok => { const b = document.querySelector('[data-iss]'); if (b) b.innerHTML = issPassesHTML(b.dataset.iss, !ok); }); }, 0);
  return `<section class="tn-iss" aria-labelledby="tn-iss-h"><h3 class="tn-h3" id="tn-iss-h">${ar ? 'محطة الفضاء الدولية' : 'The Space Station'}</h3><p class="muted tn-issin">${ar ? 'متى تراها تعبر سماءك: نقطة ساطعة تتحرك بثبات ولا تومض، وتعبر السماء في بضع دقائق.' : 'When you can see it cross your sky: a bright, steady dot that does not blink, and crosses in a few minutes.'}</p><div data-iss="${lang}">${issPassesHTML(lang)}</div></section>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-isspass]'); if (b) DOME.openAt(+b.dataset.isspass, {type: 'body', k: 'iss'}); });
