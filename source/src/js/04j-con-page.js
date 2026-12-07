/* ---------- Constellation pages: the facts row and the culture tabs under the big chart ---------- */
function conFacts(key, ar) {
  const sc = DATA.sci[key]; if (!sc || !sc.parts || !sc.parts.length) return '';
  const p = sc.parts[0], st = (p.stars || []).slice().sort((a, b) => a.mag - b.mag)[0];
  const n = x => Number(x).toLocaleString(ar ? 'ar-EG' : 'en-US');
  const f = [];
  if (p.area) f.push([`${n(p.area)} ${ar ? 'درجة مربعة' : 'sq°'}`, p.rank ? (ar ? `المساحة، المرتبة ${n(p.rank)} من ٨٨` : `area, ${ordinal(p.rank)} of 88`) : (ar ? 'المساحة' : 'area')]);
  if (st) {
    f.push([esc(st.name), ar ? `ألمع نجم، القدر ${n(st.mag)}` : `brightest star, magnitude ${st.mag}`]);
    if (st.dist) f.push([`${n(Math.round(st.dist))} ${ar ? 'سنة ضوئية' : 'ly'}`, ar ? `بُعد ${esc(st.name)} عنّا` : `from us to ${esc(st.name)}`]);
  }
  if ((p.stars || []).length) f.push([n(p.stars.length), ar ? 'نجومًا لامعة في صفحتها العلمية' : 'bright stars on its science page']);
  return `<div class="con-facts"${ar ? ' dir="rtl"' : ''}>${f.slice(0, 4).map(([b, s]) => `<div class="con-fact"><b>${b}</b><span>${s}</span></div>`).join('')}</div>`;
}
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
// one tab for each culture with a story for these stars, and one for the science
function conTabs(key, ar) {
  const lo = DATA.lore[key] || {};
  const tabs = CULTURES.filter(cu => lo[cu.id]).map(cu => [cu.id, culLbl(cu)]);
  if (DATA.sci[key]) tabs.push(['science', ar ? 'العلوم' : 'Science']);
  if (tabs.length < 2) return '';
  return `<div class="con-tabs" role="tablist" aria-label="${ar ? 'كيف رأتها الشعوب' : 'How each culture saw it'}"${ar ? ' dir="rtl"' : ''}>${tabs.map(([id, lbl]) => `<button type="button" role="tab" data-cul="${id}" aria-selected="${state.cul === id}" style="--cc:var(--c-${id})"><span class="dot"></span>${lbl}</button>`).join('')}</div>`;
}

/* ---------- Stories overview: the seven skies, and Orion read seven ways ---------- */
const SKY_NAT = {arab: ['السماء العربية', 'ar'], greek: ['Ἑλληνικός οὐρανός', 'el'], egypt: ['Sah · Sopdet', 'en'], china: ['星官', 'zh'], japan: ['星座', 'ja'], india: ['नक्षत्र', 'sa'], safrica: ['Khoikhoi · San · Sotho', 'en']};
const SKY_SUB = {
  en: {arab: 'al-Sufi’s drawings, the lunar mansions, poems and the Quran', greek: 'Heroes, monsters and gods', egypt: 'Sah, Sopdet and the gods of the night', china: 'Asterisms, lunar lodges and the four guardians', japan: 'Subaru, Tanabata and farmers’ star names', india: 'The nakshatras and their Vedic stories', safrica: 'Zebras, lions and stars that told the seasons'},
  ar: {arab: 'رسوم الصوفي ومنازل القمر والشعر والقرآن', greek: 'أبطال ووحوش وآلهة', egypt: 'ساح وسوبدت وآلهة الليل', china: 'مجموعات النجوم ومنازل القمر والحرّاس الأربعة', japan: 'سوبارو وتاناباتا وأسماء الفلاحين للنجوم', india: 'النكشاترا وحكاياتها الفيدية', safrica: 'حُمُر وحش وأسود ونجوم تخبر بالفصول'}};
function sevenSkiesHTML(cur, ar) {
  const n = id => DATA.constellations.filter(c => !c.hidden && !ARAB_SRC.has(c.key) && (DATA.lore[c.key] || {})[id]).length;
  const num = x => Number(x).toLocaleString(ar ? 'ar-EG' : 'en-US');
  const tiles = CULTURES.map(cu => { const big = cu.id === 'arab';
    return `<button type="button" class="sk-tile${big ? ' big' : ''}${cu.id === cur ? ' on' : ''}" data-hubcul="${cu.id}" aria-pressed="${cu.id === cur}" style="--cc:var(--c-${cu.id})">${big ? '<img src="art/s/Ori.webp" alt="" loading="lazy">' : ''}
      <span class="sk-nat" lang="${SKY_NAT[cu.id][1]}">${SKY_NAT[cu.id][0]}</span><b>${esc(ar ? CUL_AR_SKY[cu.id] : cname(cu.id))}</b><small>${esc(SKY_SUB[ar ? 'ar' : 'en'][cu.id])}. ${ar ? `قصص على ${num(n(cu.id))} كوكبة.` : `Stories on ${n(cu.id)} constellations.`}</small></button>`; }).join('');
  let cmp = '';
  if (typeof HOME_ORI !== 'undefined') {
    const st = HOME_ORI.stars, dots = Object.entries(st).map(([nm, [x, y]]) => `<circle cx="${x}" cy="${y}" r="${nm === 'Betelgeuse' || nm === 'Rigel' ? 10 : 6.5}"/>`).join('');
    cmp = `<h3 class="hub-h">${ar ? 'النجوم نفسها، بسبع طرق' : 'The same stars, seven ways'}</h3><p class="muted sk-p">${ar ? 'نجوم الجبار في مواضعها الحقيقية، كما قرأتها كل حضارة. اضغط لتفتح حكايتها.' : 'Orion’s bright stars, exactly where they are in the sky, read by each culture. Tap one to open its story.'}</p>
      <div class="sk-cmp">${HOME_ORI.cul.map(c => `<a class="sk-cc" href="#Ori-${c.k}"><svg viewBox="480 220 640 840" role="img" aria-label="${esc(ar ? c.seenar : c.seen)}" style="--cc:var(--c-${c.k})"><g fill="#f3f5f9">${dots}</g>${WELCOME.overlay(c.k).replace(/<image[^>]*\/>/g, '').replace(/stroke-width="[\d.]+"/g, 'stroke-width="5"')}</svg>
        <span><small style="color:var(--c-${c.k})">${esc(ar ? c.nar : c.n)}</small><b>${esc(ar ? c.seenar : c.seen)}</b><em>${esc(ar ? c.linear : c.line)}</em></span></a>`).join('')}</div>`;
  }
  return `<section class="sk-sec"><div class="eyebrow"><span class="dot"></span>${ar ? 'القصص' : 'Stories'}</div><h2 class="sk-h">${ar ? 'سبع سماوات' : 'Seven skies'}</h2>
    <p class="muted sk-p">${ar ? 'رسمت كل حضارة صورها الخاصة في النجوم نفسها. اختر واحدة لتفتح سماءها.' : 'Every culture drew its own pictures in the same stars. Pick one to open its sky.'}</p><div class="sk-bento">${tiles}</div>${cmp}</section>`;
}
document.addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('[data-hubcul]'); if (!b) return;
  state.cul = b.dataset.hubcul; state.con = 'CUL'; buildList(document.getElementById('q').value); render();
  const nx = document.querySelector('.hub-top'); if (nx) nx.scrollIntoView({behavior: 'smooth', block: 'start'});
});
