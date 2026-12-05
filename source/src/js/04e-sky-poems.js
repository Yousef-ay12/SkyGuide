/* ---------- Poems and the star calendar (Arab sources): Ibn Qutayba's al-Anwa' (the 28 lunar mansions as one folded year, and finding the way by the stars), then Arabic poems about the sky ---------- */
// Ibn Qutayba's dates are for his own time. Precession and the calendar change since then put the same dawn risings about 20 days later today.
const POE_SHIFT = 20;
let POE_TAB = '';   // the group shown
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
function poePoemItem(x, ar, id) {
  const star = ar ? x.starAr : x.star, note = ar ? x.noteAr : x.note;
  return `<div class="pverse" id="${id}">${star ? `<div class="pv-head"><b>${esc(star)}</b></div>` : ''}${poeBayt(x.ar)}<p class="pv-sum"><span class="pv-lbl">${ar ? 'المعنى' : 'What it means'}</span>${esc(ar ? x.enAr : x.en)}</p>${note ? `<p class="pv-note">${esc(note)}</p>` : ''}<div class="pv-foot"><span class="pv-by">${esc(ar ? x.byAr : x.by)}</span></div></div>`;
}
// one row of the calendar, folded: number, name and date; it opens in place
function poeCalRow(x, ar, now, id) {
  const n = x.m ? x.m.join('–') : '', star = ar ? x.starsAr : x.stars;
  const sum = x.sum ? `<p class="pv-sum"><span class="pv-lbl">${ar ? 'المعنى' : 'What it means'}</span>${esc(ar ? x.sumAr : x.sum)}</p>` : '';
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
function poeHTML(e, ar) {
  const gs = e.poemGroups, info = gs.find(g => g.kind === 'anwa'), cal = gs.filter(g => g.kind === 'cal');
  const nowSet = new Set(poeNow(cal.flatMap(g => g.items))), aid = new Map();
  gs.forEach(g => g.items.forEach((x, i) => aid.set(x, `poe-${g.id}-${i}`)));
  const pages = [info, ...gs.filter(g => g.kind === 'poem')], first = pages.filter(g => g === info || g.id === 'hidaya'), rest = pages.filter(g => !first.includes(g));
  let h = `<div class="poe${ar ? ' rtl' : ''}"${ar ? ' dir="rtl" lang="ar"' : ''}>`;
  h += ar ? `<p class="poe-lead">كانت العرب تعرف أوقات السنة بالنجوم: كل ثلاثة عشر يومًا يطلع منزل من منازل القمر الثمانية والعشرين مع الفجر، فيأتي معه حرّ أو برد أو مطر أو جَنى. وقالوا في كل نجم سجعًا يحفظونه. جمعها ابن قتيبة (ت ٢٧٦هـ) في كتاب «الأنواء في مواسم العرب»، ومعها أبيات للشعراء في القمر والكواكب والنجوم.</p>`
          : `<p class="poe-lead">The Arabs told the time of year by the stars. Every thirteen days one of the 28 stations of the Moon rises at dawn, bringing heat, cold, rain or harvest, and for each one there was a short rhymed saying that everyone knew. Ibn Qutayba collected them in the 9th century in <i>al-Anwa' fi Mawasim al-'Arab</i>. After the calendar come poems about the Moon, the planets and the stars.</p>`;
  if (nowSet.size) h += `<p class="poe-nowline">${ar ? 'يطلع بالغداة نحو هذا الوقت من السنة' : 'Rising at dawn about now'}: ${[...nowSet].map(x => `<a href="#${aid.get(x)}">${esc(ar ? x.nameAr : x.name)}</a>`).join(ar ? '، ' : ', ')}</p>`;
  if (!pages.some(g => g.id === POE_TAB)) POE_TAB = info.id;
  const tab = g => `<button type="button" class="poe-chip" role="tab" data-ptab="${g.id}" aria-selected="${g.id === POE_TAB}">${esc(ar ? g.titleAr : g.title)}</button>`;
  h += `<div class="poe-jump" id="poe-tabs" role="tablist" aria-label="${ar ? 'أقسام الصفحة' : 'Sections'}"><span class="pv-lbl">${ar ? 'من كتاب الأنواء لابن قتيبة' : "From Ibn Qutayba's al-Anwa'"}</span><div class="poe-row">${first.map(tab).join('')}</div><span class="pv-lbl">${ar ? 'أشعار السماء' : 'Poems of the sky'}</span><div class="poe-row">${rest.map(tab).join('')}</div></div>`;
  const pager = i => { const p = pages[i - 1], n = pages[i + 1], b = (g, k) => g ? `<button type="button" class="pbtn poe-pg" data-ptab="${g.id}">${k ? '' : (ar ? '› ' : '‹ ')}${esc(ar ? g.titleAr : g.title)}${k ? (ar ? ' ‹' : ' ›') : ''}</button>` : '<span></span>';
    return `<div class="poe-pager">${b(p, 0)}${b(n, 1)}</div>`; };
  pages.forEach((g, i) => {
    const isA = g === info;
    h += `<section class="qgroup poe-tab" id="poe-g-${g.id}" role="tabpanel"${g.id === POE_TAB ? '' : ' hidden'}><h3>${esc(ar ? g.titleAr : g.title)}</h3><p>${esc(ar ? g.introAr : g.intro)}${!isA && g.con ? ' ' + poeLink(g.con, ar) : ''}</p>${!isA && g.mean ? `<p class="pv-sum poe-smean"><span class="pv-lbl">${ar ? 'ماذا كان يعني' : 'What it meant'}</span>${esc(ar ? g.meanAr : g.mean)}</p>` : ''}`;
    if (isA) h += poeAnwaHTML(g, cal, ar, nowSet, aid);
    else g.items.forEach(x => { h += poePoemItem(x, ar, aid.get(x)); });
    h += pager(i) + `</section>`;
  });
  h += `<div class="src poe-src" dir="ltr" lang="en">${srcLinks("Ibn Qutayba, al-Anwa' fi Mawasim al-'Arab (the calendar, finding the way by the stars, and many verses); Ibn Manzur, Nithar al-Azhar fi al-Layl wa al-Nahar (most of the poems); Ibn Zafir, Ghara'ib al-Tanbihat (the Moon and planets meeting); al-Tadhkira al-Fakhriyya (the crescent and Venus); Oman Daily star series (al-'Ayyuq, al-Simak, Qalb al-'Aqrab); al-Abi, Nathr al-Durr, and Ibn Hamdun, al-Tadhkira al-Hamduniyya (al-Dabaran and al-Thurayya, Jadhima's companions); al-Maydani, Majma' al-Amthal, and Abu Hilal al-'Askari, Jamharat al-Amthal (proverbs); al-Nuwayri, Nihayat al-Arab (al-Zubra); sayings still repeated today (Suhail)")}</div>`;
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
    const t = document.getElementById(pg.dataset.poei || 'poe-tabs'); if (t) { if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView({block: 'start'}); } else window.scrollTo({top: 0}); return; }
  const b = ev.target.closest('[data-pcon]');
  if (b) { state.con = b.dataset.pcon; try { buildList(document.getElementById('q').value); } catch (e) {} render(); window.scrollTo({top: 0}); return; }
  const tb = ev.target.closest('.poe [data-ptab]');
  if (tb) { poeShow(tb.dataset.ptab, tb.classList.contains('poe-pg')); return; }
  const a = ev.target.closest('.poe a[href^="#poe-"]');
  if (a) { ev.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
    const sec = t.closest('.poe-tab'); if (sec) poeShow(sec.id.slice(6), false); if (t.tagName === 'DETAILS') t.open = true; t.scrollIntoView({behavior: 'smooth', block: 'start'}); }
});
function poeShow(id, toTop) {
  POE_TAB = id;
  document.querySelectorAll('.poe-tab').forEach(s => { s.hidden = s.id !== 'poe-g-' + id; });
  document.querySelectorAll('.poe-chip[data-ptab]').forEach(b => b.setAttribute('aria-selected', b.dataset.ptab === id));
  const on = document.querySelector('.poe-chip[aria-selected="true"]'); if (on) { const r = on.parentElement; if (r.scrollWidth > r.clientWidth) r.scrollLeft += on.getBoundingClientRect().left - r.getBoundingClientRect().left - (r.clientWidth - on.offsetWidth) / 2; }
  if (toTop) { const t = document.getElementById('poe-tabs'); if (t) t.scrollIntoView({behavior: 'smooth', block: 'start'}); }
}
