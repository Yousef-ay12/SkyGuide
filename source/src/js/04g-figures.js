/* ---------- Figures across the sky (Arab sky): figures that stretch over several constellations, each drawn as it looks from Riyadh,
   with al-Sufi's drawings on their own stars (charts made by tools/mkfigures.py into data/figchart.json), the story, sayings and poems.
   The page opens on the figures up tonight (big cards), then the rest in the order they come back; each figure opens on its own. ---------- */
let FIG_TAB = '';   // the figure shown ('' = the list of all figures)
const FIG_VIEW = {art: 's', lines: true, names: true};   // art: al-Sufi's (s), Western (w) or none (off)
function figPoeItem(g, i) { const G = ((DATA.lore.POE || {}).arab || {poemGroups: []}).poemGroups.find(x => x.id === g); return G && G.items[i]; }
function figChart(id, ar, thumb) {
  const c = FIGC[id]; if (!c) return '';
  if (thumb) return `<svg viewBox="0 0 ${c.W} ${c.H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${c.W}" height="${c.H}" class="fg-sky"/>`
    + `<g class="fg-art" data-show="s">${c.art.filter(a => a[5] === 's').map(([f, w, h, m, strong]) => `<image class="fa-s" href="art/${f}" width="${w}" height="${h}" transform="matrix(${m.join(' ')})" opacity="${strong ? 0.62 : 0.2}"/>`).join('')}</g>`
    + `<g class="fg-stars">${c.stars.filter(s => s[2] > 1.2).map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><g class="fg-fig">${c.fig.map(([d, dash]) => `<path d="${d}"${dash ? ' class="dash"' : ''}/>`).join('')}</g>`
    + (c.ground ? `<polygon class="fg-ground" points="${c.ground}"/>` : '') + `</svg>`;
  const L = c.labels.map(([x, y, a, e, anc]) => `<text x="${x}" y="${y}" text-anchor="${anc}">${esc(ar ? a : e)}</text>`).join('');
  return `<svg viewBox="0 0 ${c.W} ${c.H}" role="img" aria-label="${esc(ar ? c.when[1] : c.when[0])}"><rect width="${c.W}" height="${c.H}" class="fg-sky"/>`
    + `<g class="fg-art" data-show="${FIG_VIEW.art}">${c.art.map(([f, w, h, m, strong, cu]) => `<image class="fa-${cu}" href="art/${f}" width="${w}" height="${h}" transform="matrix(${m.join(' ')})" opacity="${strong ? 0.62 : 0.2}"/>`).join('')}</g>`
    + `<g class="fg-lines">${c.lines.map(p => `<polyline points="${p}"/>`).join('')}</g>`
    + `<g class="fg-stars">${c.stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
    + `<g class="fg-fig">${c.fig.map(([d, dash]) => `<path d="${d}"${dash ? ' class="dash"' : ''}/>`).join('')}${c.dots.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5"/>`).join('')}</g>`
    + (c.ground ? `<polygon class="fg-ground" points="${c.ground}"/><polyline class="fg-hz" points="${c.horizon}"/>` + c.card.map(([x, y, a, e]) => `<text class="fg-card" x="${x}" y="${y + 26}" text-anchor="middle">${esc(ar ? a : e)}</text>`).join('') : '')
    + `<g class="fg-lab">${L}</g></svg>`;
}
function figMonths(f, ar) {
  if (f.when) return `<p>${esc(ar ? f.when[1] : f.when[0])}</p>`;
  const m = FIGC[f.id].months, top = Math.max(...m), ok = Math.min(10, top / 2), best = Math.max(ok, top - 12);
  const MN = ar ? ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'] : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const okM = m.map((v, i) => v >= ok ? i : -1).filter(i => i >= 0), bestM = m.map((v, i) => v >= best ? i : -1).filter(i => i >= 0);
  const list = a => a.map(i => MN[i]).join(ar ? '، ' : ', ');
  const txt = okM.length ? (ar ? `في التاسعة مساءً تكون الصورة كلها فوق الأفق في: ${list(okM)}. وأفضلها ${list(bestM)}.` : `At 9 pm the whole figure is above the horizon in ${list(okM)}; best in ${list(bestM)}.`)
                         : (ar ? 'لا تكون كلها فوق الأفق في التاسعة مساءً، فابحث عنها في وقت آخر من الليل.' : 'It is never all above the horizon at 9 pm; look for it at another hour of the night.');
  return `<p>${txt}</p><div class="fg-months" aria-hidden="true">${m.map((v, i) => `<div class="${v >= best ? 'best' : v >= ok ? 'ok' : ''}"><i></i><span>${ar ? i + 1 : MN[i][0]}</span></div>`).join('')}</div>`;
}
function figSection(f, ar) {
  const c = FIGC[f.id], arts = f.con.map(k => (FIGC._art[k] ? k : null)).filter(Boolean);
  let h = `<h2 class="fg-t">${esc(ar ? f.t[1] : f.t[0])}</h2><p class="fg-sub">${esc(ar ? f.sub[1] : f.sub[0])}</p>`;
  h += `<div class="fg-chart${FIG_VIEW.lines ? '' : ' nolines'}${FIG_VIEW.names ? '' : ' nonames'}">${figChart(f.id, ar)}</div>`;
  h += `<p class="fg-when muted">${esc(ar ? c.when[1] : c.when[0])}</p>`;
  const tg = (k, en, a) => `<button type="button" class="fg-tg" data-figtg="${k}" aria-pressed="${FIG_VIEW[k]}">${ar ? a : en}</button>`;
  const ab = (m, en, a) => `<button type="button" class="fg-tg fg-ab" data-figart="${m}" aria-pressed="${FIG_VIEW.art === m}">${ar ? a : en}</button>`;
  h += `<div class="fg-tgs">${ab('s', "al-Sufi's art", 'رسوم الصوفي')}${ab('w', 'Western art', 'الرسوم الغربية')}${ab('off', 'No art', 'بلا رسوم')}</div><div class="fg-tgs">${tg('lines', 'Lines', 'الخطوط')}${tg('names', 'Names', 'الأسماء')}<button type="button" class="fg-tg fg-map" data-psky="${esc(f.con[0])}">${ar ? 'افتح في خريطة السماء ›' : 'Open in sky map ›'}</button></div>`;
  if (arts.length) h += `<div class="fg-strip">${arts.map(k => { const b = byKey[k]; return `<button type="button" data-pcon="${k}"><img src="art/${FIGC._art[k]}" alt="" loading="lazy"><span>${esc(b ? (ar ? b.ar : b.latin) : k)}</span></button>`; }).join('')}</div><p class="fg-note muted">${ar ? 'رسوم عبد الرحمن الصوفي من «صور الكواكب»، موضوعة على النجوم نفسها التي رسمها عليها.' : "Drawings from al-Sufi's Book of the Fixed Stars, placed on the same stars he drew them on."}</p>`;
  h += `<section class="fg-sec"><h3>${ar ? 'الحكاية' : 'The story'}</h3><p>${esc(ar ? f.story[1] : f.story[0])}</p></section>`;
  const vs = (f.verses || []).concat((f.poe || []).map(([g, i]) => figPoeItem(g, i)).filter(Boolean));
  if (vs.length || (f.anwa || []).length) {
    h += `<section class="fg-sec"><h3>${ar ? 'الأقوال والأشعار' : 'Sayings and poems'}</h3>${vs.map(x => poePoemItem(x, ar, '')).join('')}`;
    if ((f.anwa || []).length) {
      const G = (DATA.lore.POE || {}).arab.poemGroups;
      h += `<p class="fg-sl">${ar ? 'منازلها في الأنواء' : "Its mansions in al-Anwa'"}</p><div class="fg-anwa">${f.anwa.map(ref => { const [g, i] = ref.split('-'); const x = (G.find(q => q.id === g) || {items: []}).items[+i]; if (!x) return '';
        return `<button type="button" data-poeg="manazil" data-poei="poe-${g}-${i}"><b>${esc(ar ? x.nameAr : x.name)}</b><span lang="ar">${esc(String(x.ar).split(/[،,]/)[0])}…</span></button>`; }).join('')}</div>`;
    }
    h += `</section>`;
  }
  h += `<section class="fg-sec"><h3>${ar ? 'متى تراها كاملة؟' : 'When can you see it whole?'}</h3>${figMonths(f, ar)}</section>`;
  const links = f.con.map(k => byKey[k] ? `<button type="button" data-pcon="${k}" style="--cc:var(--c-arab)"><span class="dot"></span>${esc(ar ? byKey[k].ar : byKey[k].latin)}</button>` : '').join('')
    + (f.groups || []).map(g => { const G = (DATA.lore.POE || {}).arab.poemGroups.find(q => q.id === g); return G ? `<button type="button" data-poeg="${g}" style="--cc:var(--c-arab)"><span class="dot"></span>${esc(ar ? G.titleAr : G.title)}</button>` : ''; }).join('');
  h += `<section class="fg-sec"><h3>${ar ? 'الكوكبات والأقسام' : 'Constellations and more'}</h3><div class="links">${links}</div></section>`;
  return h;
}
// the months each figure can be seen whole at 9 pm (the two growlers: December dawns)
function figMonthsOk(f) {
  if (f.when) return {ok: [11], best: [11]};
  const m = FIGC[f.id].months, top = Math.max(...m), ok = Math.min(10, top / 2), best = Math.max(ok, top - 12);
  return {ok: m.map((v, i) => v >= ok ? i : -1).filter(i => i >= 0), best: m.map((v, i) => v >= best ? i : -1).filter(i => i >= 0)};
}
const FIG_MON = [['January', 'يناير'], ['February', 'فبراير'], ['March', 'مارس'], ['April', 'أبريل'], ['May', 'مايو'], ['June', 'يونيو'], ['July', 'يوليو'], ['August', 'أغسطس'], ['September', 'سبتمبر'], ['October', 'أكتوبر'], ['November', 'نوفمبر'], ['December', 'ديسمبر']];
function figIndex(F, ar) {
  const now = new Date().getMonth(), mon = i => FIG_MON[i][ar ? 1 : 0];
  const up = F.filter(f => figMonthsOk(f).ok.includes(now));
  const away = k => Math.min(...k.map(m => (m - now + 12) % 12));
  const later = F.filter(f => !up.includes(f)).map(f => ({f, k: away(figMonthsOk(f).ok)})).sort((a, b) => a.k - b.k);
  const con = f => f.con.map(k => byKey[k] ? (ar ? byKey[k].ar : byKey[k].latin) : k).join(' · ');
  let h = `<p class="fg-badge">${ar ? 'يُرى الليلة' : 'Up tonight'} · ${mon(now)}</p>`;
  h += up.length ? `<div class="fg-hero">${up.map(f => `<button type="button" class="fg-big" data-fig="${f.id}">${figChart(f.id, ar, true)}<span>${esc(ar ? f.t[1] : f.t[0])}</span></button>`).join('')}</div>`
                 : `<p class="muted">${ar ? 'لا صورة كاملة فوق الأفق في التاسعة مساءً هذا الشهر.' : 'No figure is whole above the horizon at 9 pm this month.'}</p>`;
  h += `<h3 class="fg-sh">${ar ? 'لاحقًا في السنة' : 'Later in the year'}</h3><div class="fg-list">${later.map(({f, k}) => `<button type="button" class="fg-row" data-fig="${f.id}"><span class="fg-th">${figChart(f.id, ar, true)}</span><span class="fg-rt"><b>${esc(ar ? f.t[1] : f.t[0])}</b><span class="fg-back">${f.when ? esc(ar ? f.when[1] : f.when[0]) : (ar ? 'يعود في ' : 'Back in ') + mon((now + k) % 12)}</span><span class="fg-cons">${esc(con(f))}</span></span><span class="fg-chev" aria-hidden="true">${ar ? '‹' : '›'}</span></button>`).join('')}</div>`;
  return h;
}
function figHTML(e, ar) {
  const F = e.figures, i = F.findIndex(f => f.id === FIG_TAB);
  let h = `<div class="fg${ar ? ' rtl' : ''}"${ar ? ' dir="rtl" lang="ar"' : ''}>`;
  if (i < 0) { FIG_TAB = ''; h += `<p class="poe-lead">${esc(ar ? e.intro[1] : e.intro[0])}</p>` + figIndex(F, ar); }
  else {
    const p = F[i - 1], n = F[i + 1];
    h += `<button type="button" class="fg-all" data-fig="">${ar ? '› كل الصور' : '‹ All figures'}</button><div class="fg-body">${figSection(F[i], ar)}</div>`;
    const b = (g, k) => g ? `<button type="button" class="pbtn" data-fig="${g.id}">${k ? '' : (ar ? '› ' : '‹ ')}${esc(ar ? g.t[1] : g.t[0])}${k ? (ar ? ' ‹' : ' ›') : ''}</button>` : '<span></span>';
    h += `<div class="poe-pager">${b(p, 0)}${b(n, 1)}</div>`;
  }
  h += `<div class="src poe-src" dir="ltr" lang="en">${srcLinks("al-Sufi, Book of the Fixed Stars (the drawings, as used by Stellarium's sky culture); Western drawings by Johan Meuris (Free Art License); Ibn Qutayba, al-Anwa' fi Mawasim al-'Arab; University of Arizona, One Sky Arabic star catalogue (the folkloric figures and their stars); star positions: Hipparcos")}</div>`;
  return h + `</div>`;
}
// on a constellation's Arab-sky page: the bigger figures it is part of
function figConLinks(key, ar) {
  const F = ((DATA.lore.FIG || {}).arab || {}).figures || [], m = F.filter(f => f.con.includes(key));
  if (!m.length) return '';
  return `<div class="none-box poe-cl"><span class="sect-lbl">${ar ? 'جزء من صورة أكبر' : 'Part of a bigger figure'}</span><div class="links">${m.map(f => `<button type="button" data-figgo="${f.id}" style="--cc:var(--c-arab)"><span class="dot"></span>${esc(ar ? f.t[1] : f.t[0])}</button>`).join('')}</div></div>`;
}
document.addEventListener('click', ev => {
  const go = ev.target.closest('[data-figgo]');
  if (go) { FIG_TAB = go.dataset.figgo; state.con = 'FIG'; state.cul = 'arab'; try { buildList(document.getElementById('q').value); } catch (e) {} render(); window.scrollTo({top: 0}); return; }
  const ch = ev.target.closest('.fg [data-fig]');
  if (ch) { FIG_TAB = ch.dataset.fig; render(); window.scrollTo({top: 0}); return; }
  const ab = ev.target.closest('[data-figart]');
  if (ab) { FIG_VIEW.art = ab.dataset.figart; const g = document.querySelector('.fg-art'); if (g) g.dataset.show = FIG_VIEW.art;
    document.querySelectorAll('[data-figart]').forEach(x => x.setAttribute('aria-pressed', x.dataset.figart === FIG_VIEW.art)); return; }
  const tg = ev.target.closest('[data-figtg]');
  if (tg) { const k = tg.dataset.figtg; FIG_VIEW[k] = !FIG_VIEW[k]; tg.setAttribute('aria-pressed', FIG_VIEW[k]);
    const c = document.querySelector('.fg-chart'); if (c) c.classList.toggle('no' + k, !FIG_VIEW[k]); }
});
