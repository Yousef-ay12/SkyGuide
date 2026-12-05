/* ---------- Poems and the star calendar (Arab sources): Ibn Qutayba's al-Anwa' (the 28 lunar mansions as one folded year, and finding the way by the stars), then Arabic poems about the sky.
   The page opens on a contents page (what is up tonight, then topics as picture tiles); each topic opens on its own with a way back and next/previous. ---------- */
// Ibn Qutayba's dates are for his own time. Precession and the calendar change since then put the same dawn risings about 20 days later today.
const POE_SHIFT = 20;
let POE_TAB = '';   // the section shown ('' = the contents page)
const POE_MON = {January: 0, February: 1, March: 2, April: 3, May: 4, June: 5, July: 6, August: 7, September: 8, October: 9, November: 10, December: 11};
function poeDay(date) { const [d, m] = String(date).split(' '); return Date.UTC(2001, POE_MON[m], +d); }   // a day of a plain year
function poeNow(items) {
  const t = new Date(), now = Date.UTC(2001, t.getMonth(), t.getDate()), Y = 365 * 864e5;
  return items.filter(x => x.date).filter(x => { let dd = Math.abs(poeDay(x.date) + POE_SHIFT * 864e5 - now) % Y; dd = Math.min(dd, Y - dd); return dd <= 7 * 864e5; });
}
function poeBayt(s) {
  const parts = String(s).split(/\s*\.\.\.\s*|\s*\/\s*|\s*·\s*/).filter(Boolean);
  if (parts.length < 2) return `<div class="pv-ar" lang="ar">${esc(s)}</div>`;
  const rows = []; for (let i = 0; i < parts.length; i += 2) rows.push(parts.slice(i, i + 2));
  return rows.map(r => `<div class="bayt pv-ar" lang="ar">${r.map(x => `<span>${esc(x)}</span>`).join('')}</div>`).join('');
}
function poeLink(con, ar) {
  if (!con || !(DATA.lore[con] || {}).arab || !byKey[con]) return '';
  const c = byKey[con];
  return `<button type="button" class="pv-go" data-pcon="${con}">${ar ? 'افتح ' + esc(c.ar) : 'Open ' + esc(c.latin)} ›</button>`;
}
// the meaning piece by piece: each phrase of the verse with what it says
function poeParts(x, ar) {
  if (!x.parts || !x.parts.length) return '';
  return `<details class="pv-parts"><summary>${ar ? 'المعنى جزء جزء' : 'Part by part'}</summary><ul>${x.parts.map(([p, a, e]) =>
    `<li><b lang="ar" dir="rtl">${esc(p)}</b>${ar ? ': ' : ' – '}<span${ar ? '' : ' lang="en" dir="ltr"'}>${esc(ar ? a : e)}</span></li>`).join('')}</ul></details>`;
}
function poePoemItem(x, ar, id) {
  const star = ar ? x.starAr : x.star, note = ar ? x.noteAr : x.note;
  return `<div class="pverse" id="${id}">${star ? `<div class="pv-head"><b>${esc(star)}</b></div>` : ''}${poeBayt(x.ar)}<p class="pv-sum"><span class="pv-lbl">${x.parts ? (ar ? 'المعنى العام' : 'Overall meaning') : (ar ? 'المعنى' : 'What it means')}</span>${esc(ar ? x.enAr : x.en)}</p>${poeParts(x, ar)}${note ? `<p class="pv-note">${esc(note)}</p>` : ''}<div class="pv-foot"><span class="pv-by">${esc(ar ? x.byAr : x.by)}</span></div></div>`;
}
// one row of the calendar, folded: number, name and date; it opens in place
function poeCalRow(x, ar, now, id) {
  const n = x.m ? x.m.join('–') : '', star = ar ? x.starsAr : x.stars;
  const sum = (x.sum ? `<p class="pv-sum"><span class="pv-lbl">${x.parts ? (ar ? 'المعنى العام' : 'Overall meaning') : (ar ? 'المعنى' : 'What it means')}</span>${esc(ar ? x.sumAr : x.sum)}</p>` : '') + poeParts(x, ar);
  const body = ar ? sum + (x.noteAr ? `<p class="pv-note"><span class="pv-lbl">${/ابن قتيبة/.test(x.byAr) ? 'قال ابن قتيبة:' : 'شرحه:'}</span> ${esc(x.noteAr)}</p>` : '')
                  : `<p class="pv-mean">${esc(x.en)}</p>${sum}${x.note ? `<p class="pv-note">${esc(x.note)}</p>` : ''}`;
  return `<details class="pvd${now ? ' is-now' : ''}" id="${id}"${now ? ' open' : ''}><summary><span class="pvd-n"><bdi dir="ltr">${n || '·'}</bdi></span><b>${esc(ar ? x.nameAr : x.name)}</b>${x.date ? `<span class="pvd-date">${esc(ar ? x.dateAr : x.date)}</span>` : ''}${now ? `<span class="pv-now">${ar ? 'الآن' : 'now'}</span>` : ''}</summary>`
    + `<div class="pverse pv-cal">${star ? `<p class="pv-stars">${esc(star)}</p>` : ''}${poeBayt(x.ar)}${body}<div class="pv-foot"><span class="pv-by">${esc(ar ? x.byAr : x.by)}</span>${poeLink(x.con, ar)}</div></div></details>`;
}
function poeAnwaHTML(info, cal, ar, nowSet, aid) {
  let h = `<details class="poe-howd"><summary>${ar ? 'كيف تعمل المنازل والأنواء؟' : 'How do the mansions and the anwa\' work?'}</summary>${(ar ? info.howAr : info.how).map(t => `<p class="poe-how">${esc(t)}</p>`).join('')}<p class="poe-how muted">${ar ? 'التواريخ كما ذكرها ابن قتيبة في زمانه. وبسبب حركة المبادرة وتغيّر التقويم صار طلوع النجوم نفسها يتأخر نحو ثلاثة أسابيع في أيامنا.' : "The dates are Ibn Qutayba's, for his time. Because of precession and the change of calendar, the same stars now rise at dawn about three weeks later."}</p></details>`;
  cal.forEach(g => {
    const ms = g.items.flatMap(x => x.m || []);
    h += `<h4 class="poe-season">${esc(ar ? g.titleAr : g.title)}${ms.length ? `<span>${ar ? 'المنازل' : 'mansions'} <bdi dir="ltr">${ms[0]}–${ms[ms.length - 1]}</bdi></span>` : ''}</h4>`;
    h += `<details class="poe-sint"><summary>${ar ? 'عن هذا الفصل' : 'About this season'}</summary><p>${esc(ar ? g.introAr : g.intro)}</p>${g.mean ? `<p class="pv-sum"><span class="pv-lbl">${ar ? 'ماذا كان يعني' : 'What it meant'}</span>${esc(ar ? g.meanAr : g.mean)}</p>` : ''}</details>`;
    g.items.forEach(x => { h += poeCalRow(x, ar, nowSet.has(x), aid.get(x)); });
  });
  return h;
}
// the contents page: tonight first (the mansion rising at dawn, the stars up this evening), then the sections as cards
const POE_PIC = {manazil: 'suud', hidaya: 'nash', thurayya: 'thurayya', dabaran: 'dabaran', jawza: 'jawza', shira: 'suhail', suhail: 'suhail', nasran: 'nasran', farqadan: 'nash', others: 'simakan'};
const POE_ICON = {
  moon: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="30" fill="#f2e3b6"/><circle cx="64" cy="42" r="28" fill="#141c33"/></svg>',
  planets: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="20" fill="#e8c27a"/><ellipse cx="50" cy="52" rx="40" ry="11" fill="none" stroke="#d9b56a" stroke-width="4"/></svg>',
  meet: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="44" cy="54" r="26" fill="#f2e3b6"/><circle cx="56" cy="46" r="24" fill="#141c33"/><circle cx="74" cy="30" r="5" fill="#fff"/></svg>',
  majarra: '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M-5 80 C30 55 60 50 105 18" stroke="#a9bce8" stroke-opacity=".5" stroke-width="22" fill="none"/><g fill="#fff"><circle cx="20" cy="30" r="1.6"/><circle cx="70" cy="70" r="1.8"/><circle cx="52" cy="44" r="1.4"/><circle cx="84" cy="22" r="1.3"/></g></svg>',
  night: '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="#fff"><circle cx="20" cy="26" r="1.8"/><circle cx="40" cy="60" r="1.4"/><circle cx="66" cy="34" r="2.2"/><circle cx="80" cy="66" r="1.5"/><circle cx="28" cy="78" r="1.2"/></g><path d="M0 92 Q50 80 100 92 V100 H0Z" fill="#0d1a12"/></svg>'};
const POE_GROUPS = [['From Ibn Qutayba\'s al-Anwa\'', 'من كتاب الأنواء لابن قتيبة', ['manazil', 'hidaya'], 1], ['The Moon and the planets', 'القمر والكواكب', ['moon', 'planets', 'meet']],
  ['The stars', 'النجوم', ['thurayya', 'dabaran', 'jawza', 'shira', 'suhail', 'nasran', 'farqadan', 'others']], ['The Milky Way and the night', 'المجرة والليل', ['majarra', 'night']]];
function poePic(id, ar) { return POE_ICON[id] || (POE_PIC[id] && typeof figChart === 'function' ? figChart(POE_PIC[id], ar, true) : ''); }
function poeIndex(gs, ar, nowSet, aid) {
  const now = new Date().getMonth(), G = id => gs.find(g => g.id === id);
  let h = '';
  const rising = [...nowSet].find(x => x.m);
  const up = Object.entries(FIGC._up || {}).filter(([g, a]) => a[now] >= (g === 'suhail' ? 5 : 15)).map(([g]) => G(g)).filter(Boolean);
  if (rising || up.length) {
    h += `<div class="poe-tonight"><span class="fg-badge">${ar ? 'الليلة' : 'Tonight'}</span>`;
    if (rising) h += `<h3>${ar ? `يطلع بالغداة الآن: ${esc(rising.nameAr)} (المنزل ${rising.m.join(' و')})` : `Rising at dawn now: ${esc(rising.name)} (mansion ${rising.m.join(' and ')})`}</h3>`
      + `<p class="poe-say" lang="ar" dir="rtl">«${esc(rising.ar)}»</p><button type="button" class="pbtn" data-poeg="manazil" data-poei="${aid.get(rising)}">${ar ? 'اقرأ معناه ›' : 'What it means ›'}</button>`;
    if (up.length) h += `<p class="poe-up">${ar ? 'نجوم في السماء هذا المساء:' : 'Stars up this evening:'}</p><div class="poe-mini">${up.map(g => `<button type="button" data-ptab="${g.id}"><span class="poe-mpic">${poePic(g.id, ar)}</span>${esc(ar ? g.titleAr : g.title)}</button>`).join('')}</div>`;
    h += `</div>`;
  }
  POE_GROUPS.forEach(([en, a, ids, wide]) => {
    const list = ids.map(G).filter(Boolean); if (!list.length) return;
    h += `<h3 class="fg-sh">${ar ? a : esc(en)}</h3><div class="${wide ? 'poe-wide' : 'poe-grid'}">${list.map(g => {
      const n = g.kind === 'anwa' ? (ar ? '28 منزلًا' : '28 mansions') : (ar ? `${g.items.length} قصائد وأقوال` : `${g.items.length} poems and sayings`);
      const first = g.items[0] && g.items[0].ar ? String(g.items[0].ar).split(/\s*\.\.\.\s*|\s*\/\s*|،/)[0] : '';
      return `<button type="button" class="poe-tile" data-ptab="${g.id}"><span class="poe-pic">${poePic(g.id, ar)}</span><span class="poe-tx"><b>${esc(ar ? g.titleAr : g.title)}</b><span class="poe-n">${n}</span>${first ? `<span class="poe-f" lang="ar" dir="rtl">${esc(first)}</span>` : ''}</span></button>`; }).join('')}</div>`;
  });
  return h;
}
function poeHTML(e, ar) {
  const gs = e.poemGroups, info = gs.find(g => g.kind === 'anwa'), cal = gs.filter(g => g.kind === 'cal');
  const nowSet = new Set(poeNow(cal.flatMap(g => g.items))), aid = new Map();
  gs.forEach(g => g.items.forEach((x, i) => aid.set(x, `poe-${g.id}-${i}`)));
  const pages = POE_GROUPS.flatMap(g => g[2]).map(id => gs.find(g => g.id === id)).filter(Boolean);
  let h = `<div class="poe${ar ? ' rtl' : ''}"${ar ? ' dir="rtl" lang="ar"' : ''}>`;
  const i = pages.findIndex(g => g.id === POE_TAB);
  if (i < 0) {
    POE_TAB = '';
    h += ar ? `<p class="poe-lead">كانت العرب تعرف أوقات السنة بالنجوم: كل ثلاثة عشر يومًا يطلع منزل من منازل القمر الثمانية والعشرين مع الفجر، فيأتي معه حرّ أو برد أو مطر أو جَنى. وقالوا في كل نجم سجعًا يحفظونه. جمعها ابن قتيبة (ت ٢٧٦هـ) في كتاب «الأنواء في مواسم العرب»، ومعها أبيات للشعراء في القمر والكواكب والنجوم.</p>`
            : `<p class="poe-lead">The Arabs told the time of year by the stars. Every thirteen days one of the 28 stations of the Moon rises at dawn, bringing heat, cold, rain or harvest, and for each one there was a short rhymed saying that everyone knew. Ibn Qutayba collected them in the 9th century in <i>al-Anwa' fi Mawasim al-'Arab</i>. Then come poems about the Moon, the planets and the stars.</p>`;
    h += poeIndex(gs, ar, nowSet, aid);
  } else {
    const g = pages[i], isA = g === info, p = pages[i - 1], n = pages[i + 1];
    h += `<button type="button" class="fg-all" data-ptab="">${ar ? '› كل المواضيع' : '‹ All topics'}</button>`;
    h += `<section class="qgroup poe-tab" id="poe-g-${g.id}"><h3>${esc(ar ? g.titleAr : g.title)}</h3><p>${esc(ar ? g.introAr : g.intro)}${!isA && g.con ? ' ' + poeLink(g.con, ar) : ''}</p>${!isA && g.mean ? `<p class="pv-sum poe-smean"><span class="pv-lbl">${ar ? 'ماذا كان يعني' : 'What it meant'}</span>${esc(ar ? g.meanAr : g.mean)}</p>` : ''}`;
    if (isA) h += poeAnwaHTML(g, cal, ar, nowSet, aid);
    else g.items.forEach(x => { h += poePoemItem(x, ar, aid.get(x)); });
    const b = (q, k) => q ? `<button type="button" class="pbtn poe-pg" data-ptab="${q.id}">${k ? '' : (ar ? '› ' : '‹ ')}${esc(ar ? q.titleAr : q.title)}${k ? (ar ? ' ‹' : ' ›') : ''}</button>` : '<span></span>';
    h += `<div class="poe-pager">${b(p, 0)}${b(n, 1)}</div></section>`;
  }
  h += `<div class="src poe-src" dir="ltr" lang="en">${srcLinks("Ibn Qutayba, al-Anwa' fi Mawasim al-'Arab (the calendar, finding the way by the stars, and many verses); Ibn Manzur, Nithar al-Azhar fi al-Layl wa al-Nahar (most of the poems); Ibn Zafir, Ghara'ib al-Tanbihat (the Moon and planets meeting); al-Tadhkira al-Fakhriyya (the crescent and Venus); Oman Daily star series (al-'Ayyuq, al-Simak, Qalb al-'Aqrab); al-Abi, Nathr al-Durr, and Ibn Hamdun, al-Tadhkira al-Hamduniyya (al-Dabaran and al-Thurayya, Jadhima's companions); al-Maydani, Majma' al-Amthal, and Abu Hilal al-'Askari, Jamharat al-Amthal (proverbs); al-Nuwayri, Nihayat al-Arab (al-Zubra); sayings still repeated today (Suhail); a Jordanian Bedouin saying passed down by word of mouth (Suhail)")}</div>`;
  return h + `</div>`;
}
// on a constellation's Arab-sky page: buttons to the groups of sayings and poems about its stars (the calendar counts as one)
function poeConLinks(key, ar) {
  const P = (DATA.lore.POE || {}).arab; if (!P) return '';
  const gs = P.poemGroups, info = gs.find(g => g.kind === 'anwa'), out = [];
  let calId = null;
  gs.forEach(g => { if (g.kind === 'cal' && !calId) { const i = g.items.findIndex(x => x.con === key); if (i >= 0) calId = `poe-${g.id}-${i}`; } });
  if (calId) out.push([info, calId]);
  gs.forEach(g => { if (g.kind !== 'poem') return; const i = g.con === key ? -1 : g.items.findIndex(x => x.con === key); if (g.con === key || i >= 0) out.push([g, i >= 0 ? `poe-${g.id}-${i}` : '']); });
  if (!out.length) return '';
  return `<div class="none-box poe-cl"><span class="sect-lbl">${ar ? 'أقوال العرب وأشعارهم في هذه النجوم' : 'Arab sayings and poems about these stars'}</span><div class="links">${out.map(([g, id]) =>
    `<button type="button" data-poeg="${g.id}"${id ? ` data-poei="${id}"` : ''} style="--cc:var(--c-arab)"><span class="dot"></span>${esc(ar ? g.titleAr : g.title)}</button>`).join('')}</div></div>`;
}
// the links inside the page: open a constellation in the Arab sky, and jump within the page without changing the address
document.addEventListener('click', ev => {
  const pg = ev.target.closest('[data-poeg]');
  if (pg) { POE_TAB = pg.dataset.poeg; state.con = 'POE'; state.cul = 'arab'; try { buildList(document.getElementById('q').value); } catch (e) {} render();
    const t = pg.dataset.poei && document.getElementById(pg.dataset.poei); if (t) { if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView({block: 'start'}); } else window.scrollTo({top: 0}); return; }
  const b = ev.target.closest('[data-pcon]');
  if (b) { state.con = b.dataset.pcon; try { buildList(document.getElementById('q').value); } catch (e) {} render(); window.scrollTo({top: 0}); return; }
  const tb = ev.target.closest('.poe [data-ptab]');
  if (tb) { POE_TAB = tb.dataset.ptab; render(); window.scrollTo({top: 0}); }
});
