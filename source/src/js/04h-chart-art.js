/* ---------- Constellation art on the constellation charts: al-Sufi's drawings in the Arab sky (with a switch to the Western ones),
   the Western drawings (Johan Meuris, Free Art License) everywhere else. Positions made by tools/mkchartart.py into data/chartart.json ---------- */
const CART = {arab: 's', other: 'w'};
try { const s = JSON.parse(localStorage.getItem('osms-cart') || '{}'); if (['s', 'w', 'off'].includes(s.arab)) CART.arab = s.arab; if (['w', 'off'].includes(s.other)) CART.other = s.other; } catch (e) {}
const cartMode = cul => { const m = cul === 'arab' ? CART.arab : CART.other; return m; };
function chartArt(key, svg, cul) {
  const a = CHART_ART[key]; if (!a || !svg) return svg;
  const img = ([f, w, h, m], c) => `<image class="cart cart-${c}" href="art/${f}" width="${w}" height="${h}" transform="matrix(${m.join(' ')})"/>`;
  const layers = (a.s ? img(a.s, 's') : '') + (a.w ? img(a.w, 'w') : '');
  const mode = cartMode(cul), show = mode === 'off' ? 'off' : (a[mode] ? mode : (a.w ? 'w' : 's'));
  let out = svg.replace(/(<rect class="sky"[^>]*\/>)/, `$1<g class="carts" data-show="${show}">${layers}</g>`);
  // al-Sufi's figure lines join the stars the way his drawings do; they take the place of the modern lines while his art is shown
  if (a.sl) out = out.replace('<path class="ln"', `<path class="ln ln-s" d="${a.sl}"/><path class="ln"`);
  return out;
}
// the caption says which figure the lines follow: al-Sufi's while his art is shown, the modern one otherwise (CSS swaps them)
function lineNote(key, lang) {
  const t = {en: ['Lines show the modern constellation figure.', "Lines follow al-Sufi's figure."], ar: ['الخطوط تُظهر شكل الكوكبة الحديث.', 'الخطوط تتبع شكل الصوفي.'], af: ['Die lyne wys die moderne vorm van die sterrebeeld.', "Die lyne volg al-Sufi se figuur."]}[lang] || ['', ''];
  return `<span class="cap-w">${t[0]}</span>` + (CHART_ART[key] && CHART_ART[key].sl ? `<span class="cap-s">${t[1]}</span>` : '');
}
function chartArtBtns(key, cul, lang) {
  const a = CHART_ART[key]; if (!a) return '';
  const ar = lang === 'ar', cur = cartMode(cul);
  const b = (m, en, arT) => `<button type="button" class="cart-b" data-cart="${m}" aria-pressed="${cur === m}">${ar ? arT : en}</button>`;
  const opts = cul === 'arab' ? (a.s ? b('s', "al-Sufi's art", 'رسوم الصوفي') : '') + (a.w ? b('w', 'Western art', 'الرسوم الغربية') : '') + b('off', 'No art', 'بلا رسوم')
                              : b('w', 'Western art', 'الرسوم الغربية') + b('off', 'No art', 'بلا رسوم');
  return `<div class="cart-bs"${ar ? ' dir="rtl"' : ''}>${opts}</div>`;
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-cart]'); if (!b) return;
  const m = b.dataset.cart, arab = state.cul === 'arab';
  if (arab) CART.arab = m; else CART.other = m;
  try { localStorage.setItem('osms-cart', JSON.stringify(CART)); } catch (e) {}
  const fig = b.closest('figure'); if (!fig) return;
  const g = fig.querySelector('.carts'); if (g) g.dataset.show = m;
  fig.querySelectorAll('[data-cart]').forEach(x => x.setAttribute('aria-pressed', x.dataset.cart === m));
});
