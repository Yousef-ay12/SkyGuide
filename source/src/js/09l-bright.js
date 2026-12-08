/* ---------- Science: the brightest stars, as a list you can filter, and the temperature–brightness chart ---------- */
const BRIGHT = (() => {
  let ALL = null;
  const PICK = new Set(['Sirius', 'Rigel', 'Betelgeuse', 'Vega']);
  const F = {mag: 1.5, where: {n: true, e: true, s: true}, kind: {super: true, giant: true, dwarf: true}, col: {OB: true, AF: true, G: true, K: true, M: true}, sort: 'mag', more: false};
  const ar = () => state.lang === 'ar', L = (en, a) => ar() ? a : en;
  function all() {
    if (ALL) return ALL; const seen = new Set(); ALL = [];
    Object.values(DATA.sci).forEach(sc => (sc.parts || []).forEach(p => (p.stars || []).forEach(s => {
      if (seen.has(s.name) || !(s.mag < 7) || /^Gliese /.test(s.name)) return; seen.add(s.name);
      const d = p.vis ? p.vis.dec : 0;
      ALL.push({...s, con: p.name, conAr: p.ar, abbr: p.abbr, where: d > 20 ? 'n' : d < -20 ? 's' : 'e'}); })));
    ALL.sort((a, b) => a.mag - b.mag); return ALL;
  }
  const kindOf = s => s.kind === 'super' || s.kind === 'bright' ? 'super' : s.kind === 'giant' ? 'giant' : 'dwarf';
  const colOf = s => ({O: 'OB', B: 'OB', A: 'AF', F: 'AF', G: 'G', K: 'K', M: 'M'})[s.cls] || 'G';
  const KIND = {super: ['Supergiant', 'عملاق فائق'], giant: ['Giant', 'عملاق'], dwarf: ['Main sequence', 'نجم في النسق الرئيسي']};
  const COL = {OB: ['Blue (O and B)', 'أزرق (O وB)', '#AABFFF'], AF: ['White (A and F)', 'أبيض (A وF)', '#E6EBFF'], G: ['Yellow-white (G)', 'أبيض مصفر (G)', '#FFF1DE'], K: ['Orange (K)', 'برتقالي (K)', '#FFD2A1'], M: ['Red (M)', 'أحمر (M)', '#FFB56C']};
  const WHERE = {n: ['Northern sky', 'السماء الشمالية'], e: ['Near the equator', 'قرب خط الاستواء السماوي'], s: ['Southern sky', 'السماء الجنوبية']};
  const nm = s => ar() && DATA.starAr && DATA.starAr[s.name] ? DATA.starAr[s.name].split(' أو ')[0] : s.name;
  function list() {
    return all().filter(s => s.mag <= F.mag && F.where[s.where] && F.kind[kindOf(s)] && F.col[colOf(s)])
      .sort((a, b) => F.sort === 'dist' ? a.dist - b.dist : F.sort === 'temp' ? b.temp - a.temp : a.mag - b.mag);
  }
  const box = (grp, k, on, lbl, dot) => `<label class="br-ck"><input type="checkbox" data-brf="${grp}" value="${k}"${on ? ' checked' : ''}>${dot ? `<i style="background:${dot}"></i>` : ''}<span>${lbl}</span></label>`;
  function rows() {
    const r = list(), n = F.more ? r.length : Math.min(r.length, 30);
    const head = `<p class="br-n" aria-live="polite">${L(`${r.length} stars brighter than magnitude ${F.mag.toFixed(1)}`, `${r.length} نجمًا أسطع من القدر ${F.mag.toFixed(1)}`)}</p>`;
    if (!r.length) return head + `<p class="muted">${L('No stars match. Try a fainter limit or more types.', 'لا نجوم مطابقة. جرّب حدًا أخفت أو أنواعًا أكثر.')}</p>`;
    const bar = m => Math.max(4, Math.min(100, (7 - m) / 8.5 * 100)).toFixed(0);
    return head + `<p class="br-hint">${L('Tap the circle beside a star to show its name on the chart below. Tap a dot on the chart to do the same.', 'اضغط الدائرة بجانب أي نجم ليظهر اسمه في الرسم أدناه، أو اضغط النقطة في الرسم نفسه.')}${PICK.size ? ` <button type="button" class="br-clr" data-brclr>${L('Clear names', 'امسح الأسماء')}</button>` : ''}</p><div class="br-tw"><table class="br-t"><thead><tr><th></th><th>${L('Star', 'النجم')}</th><th>${L('Constellation', 'الكوكبة')}</th><th>${L('Magnitude', 'القدر')}</th><th class="r">${L('Light years', 'سنة ضوئية')}</th><th>${L('Type', 'النوع')}</th><th class="r">${L('Surface', 'الحرارة')}</th></tr></thead><tbody>
      ${r.slice(0, n).map(s => `<tr${PICK.has(s.name) ? ' class="br-on"' : ''}><td><button type="button" class="br-pick" data-brpick="${esc(s.name)}" aria-pressed="${PICK.has(s.name)}" aria-label="${esc(L(`Name ${nm(s)} on the chart`, `أظهر اسم ${nm(s)} في الرسم`))}"><i class="br-dot" style="background:${bvColour(s.ci, s.cls)}"></i></button></td><td class="br-nm"><a href="#${s.abbr}-science">${esc(nm(s))}</a></td><td>${esc(ar() ? s.conAr : s.con)}</td>
        <td><span class="br-m"><span class="br-bar"><span style="width:${bar(s.mag)}%"></span></span>${s.mag.toFixed(2)}</span></td><td class="r">${nf(s.dist < 20 ? Math.round(s.dist * 10) / 10 : Math.round(s.dist), 1)}</td><td>${KIND[kindOf(s)][ar() ? 1 : 0]}, ${esc(s.cls)}</td><td class="r">${nf(s.temp)} K</td></tr>`).join('')}</tbody></table></div>
      ${r.length > n ? `<button type="button" class="br-more" data-brmore>${L(`Show all ${r.length}`, `اعرض الكل (${r.length})`)}</button>` : ''}`;
  }
  function html(lang) {
    const c = (g, o) => Object.keys(o).map(k => box(g, k, F[g][k], (g === 'kind' ? KIND : g === 'col' ? COL : WHERE)[k][ar() ? 1 : 0], g === 'col' ? COL[k][2] : '')).join('');
    setTimeout(mount, 0);
    return `<div class="br">
      <p class="sci-intro">${L('The brightest stars on Sky Guide, with distances, types and temperatures from the HYG catalogue. Filter the list, then see the same stars on the chart below.', 'ألمع النجوم في دليل السماء، بمسافاتها وأنواعها وحرارتها من فهرس HYG. صفِّ القائمة، ثم شاهد النجوم نفسها في الرسم أدناه.')}</p>
      <div class="br-l">
        <aside class="br-f" aria-label="${L('Filters', 'التصفية')}">
          <label class="br-rg"><span>${L('Brighter than', 'أسطع من')} <b data-brmag>${L('magnitude', 'القدر')} ${F.mag.toFixed(1)}</b></span><input type="range" min="-1" max="6" step="0.5" value="${F.mag}" data-brf="mag"><span class="br-ends"><span>${L('Brightest', 'الأسطع')}</span><span>${L('Faint, needs a dark sky', 'خافتة، تحتاج سماء مظلمة')}</span></span></label>
          <fieldset><legend>${L('Where in the sky', 'موضعها في السماء')}</legend>${c('where', F.where)}</fieldset>
          <fieldset><legend>${L('Type', 'النوع')}</legend>${c('kind', F.kind)}</fieldset>
          <fieldset><legend>${L('Colour and temperature', 'اللون والحرارة')}</legend>${c('col', F.col)}</fieldset>
          <label class="br-sel">${L('Sort by', 'الترتيب حسب')}<select data-brf="sort"><option value="mag"${F.sort === 'mag' ? ' selected' : ''}>${L('Brightness', 'السطوع')}</option><option value="dist"${F.sort === 'dist' ? ' selected' : ''}>${L('Distance', 'المسافة')}</option><option value="temp"${F.sort === 'temp' ? ' selected' : ''}>${L('Temperature', 'الحرارة')}</option></select></label>
        </aside>
        <div class="br-main"><div data-brrows>${rows()}</div>
          <figure class="br-hrf"><figcaption><span class="sect-lbl">${L('The same stars, by temperature and power', 'النجوم نفسها، بحسب الحرارة والقوة')}</span><span class="fg-u">${L('Hertzsprung–Russell diagram', 'مخطط هرتزشبرونغ–راسل')}</span></figcaption>
            <div class="br-hr" data-brhr></div>
            <p class="fg-note">${L('Hotter stars sit to the left, more powerful ones higher up. Most stars, the Sun among them, lie on the diagonal band called the main sequence. Red supergiants such as Betelgeuse and Antares sit top right: cool, but so large that each outshines thousands of Suns.', 'النجوم الأسخن إلى اليسار، والأقوى إلى الأعلى. معظم النجوم، ومنها الشمس، على الشريط المائل المسمّى النسق الرئيسي. والعمالقة الحمر مثل منكب الجوزاء وقلب العقرب في الأعلى يمينًا: باردة نسبيًا، لكنها ضخمة حتى يفوق ضوء كل منها آلاف الشموس.')}</p></figure></div></div></div>`;
  }
  function drawHR() {
    const host = document.querySelector('[data-brhr]'); if (!host) return;
    const W = Math.max(280, host.clientWidth), H = Math.round(Math.min(420, Math.max(260, W * .55))), small = W < 520;
    const lt = Math.log10, x = t => 62 + (lt(40000) - lt(t)) / (lt(40000) - lt(2400)) * (W - 76), y = l => H - 34 - (lt(Math.max(l, .01)) + 2) / 7.5 * (H - 50);
    let o = '';
    for (const l of [0.01, 1, 100, 10000, 1000000].filter((_, i) => !small || i % 2 === 0)) o += `<line x1="62" x2="${W - 10}" y1="${y(l)}" y2="${y(l)}" class="hr-g"/><text x="56" y="${y(l) + 4}" text-anchor="end" class="hr-t">${l >= 1 ? nf(l) : l}</text>`;
    for (const T of (small ? [30000, 10000, 5000, 3000] : [30000, 20000, 10000, 6000, 4000, 3000])) o += `<text x="${x(T)}" y="${H - 12}" text-anchor="middle" class="hr-t">${nf(T)} K</text>`;
    const r = list().filter(s => s.lum > 0 && s.temp > 0).slice(0, 300), sx = x(5772), sy = y(1), boxes = [[sx - 10 - 60, sy + 4, 60, 16]], labs = [];
    for (const s of r) { const X = x(s.temp), Y = y(s.lum), rr = 2.5 + Math.max(0, 2.5 - s.mag) * 1.1, on = PICK.has(s.name);
      o += `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${bvColour(s.ci, s.cls)}" class="hr-s${on ? ' hr-on' : ''}" data-brpick="${esc(s.name)}"><title>${esc(nm(s))}</title></circle>`;
      if (on) labs.push([X, Y, rr, nm(s)]); }
    // a picked star's name goes where it covers no other name and no dot; if nothing is free it goes out on a short leader line
    const dots = r.map(s => { const X = x(s.temp), Y = y(s.lum), rr = 2.5 + Math.max(0, 2.5 - s.mag) * 1.1; return [X - rr - 1, Y - rr - 1, 2 * rr + 2, 2 * rr + 2]; });
    const hit = (b, list) => list.some(q => b[0] < q[0] + q[2] && b[0] + b[2] > q[0] && b[1] < q[1] + q[3] && b[1] + b[3] > q[1]);
    for (const [X, Y, rr, t] of labs) {
      const w = t.length * 7.2 + 4, g = rr + 5, cand = [];
      for (const k of [0, 1, 2]) { const e = k * 16; cand.push([X + g + e, Y + 4, 'start'], [X - g - e, Y + 4, 'end'], [X + g + e, Y - 10 - e, 'start'], [X - g - e, Y - 10 - e, 'end'], [X + g + e, Y + 18 + e, 'start'], [X - g - e, Y + 18 + e, 'end']); }
      let done = false;
      for (const [pass, lst] of [[0, boxes.concat(dots)], [1, boxes]]) { if (done) break;
        for (const [lx, ly, a] of cand) { const b = [a === 'end' ? lx - w : lx, ly - 12, w, 15];
          if (b[0] < 50 || b[0] + w > W - 2 || b[1] < 0 || b[1] + 15 > H - 24 || hit(b, lst)) continue;
          boxes.push(b); const far = Math.hypot(lx - X, ly - 4 - Y) > g + 8;
          if (far) o += `<line x1="${X.toFixed(1)}" y1="${Y.toFixed(1)}" x2="${(a === 'end' ? lx + 2 : lx - 2).toFixed(1)}" y2="${(ly - 4).toFixed(1)}" class="hr-ld"/>`;
          o += `<text x="${lx.toFixed(0)}" y="${ly.toFixed(0)}" text-anchor="${a}" class="hr-n">${esc(t)}</text>`; done = true; break; }
      }
    } o += `<circle cx="${sx}" cy="${sy}" r="6" class="hr-sun"/><circle cx="${sx}" cy="${sy}" r="1.8" class="hr-sund"/><text x="${sx - 10}" y="${sy + 16}" text-anchor="end" class="hr-n hr-sunt">${L('the Sun', 'الشمس')}</text>`;
    o += `<text x="12" y="${H / 2}" transform="rotate(-90 12 ${H / 2})" text-anchor="middle" class="hr-t">${L('Brightness, in Suns', 'السطوع بالشموس')}</text>`;
    host.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Temperature against brightness for the stars in the list, with the Sun for comparison', 'الحرارة مقابل السطوع لنجوم القائمة، مع الشمس للمقارنة')}" style="direction:ltr">${o}</svg>`;
  }
  let ro = null;
  function mount() {
    const host = document.querySelector('[data-brhr]'); if (!host) return; drawHR();
    if (ro) ro.disconnect(); ro = new ResizeObserver(() => drawHR()); ro.observe(host);
  }
  function refresh() { const r = document.querySelector('[data-brrows]'); if (r) r.innerHTML = rows(); drawHR(); const m = document.querySelector('[data-brmag]'); if (m) m.textContent = `${L('magnitude', 'القدر')} ${F.mag.toFixed(1)}`; }
  document.addEventListener('input', e => { const t = e.target.closest && e.target.closest('[data-brf]'); if (!t) return; const g = t.dataset.brf;
    if (g === 'mag') F.mag = +t.value; else if (g === 'sort') F.sort = t.value; else F[g][t.value] = t.checked; F.more = false; refresh(); });
  document.addEventListener('change', e => { const t = e.target.closest && e.target.closest('select[data-brf]'); if (t) { F.sort = t.value; refresh(); } });
  document.addEventListener('click', e => { if (!e.target.closest) return; let t;
    if (e.target.closest('[data-brmore]')) { F.more = true; refresh(); }
    else if (e.target.closest('[data-brclr]')) { PICK.clear(); refresh(); }
    else if ((t = e.target.closest('[data-brpick]'))) { const n = t.dataset.brpick; PICK.has(n) ? PICK.delete(n) : PICK.add(n);
      const tw = document.querySelector('.br-tw'), sl = tw ? tw.scrollLeft : 0; refresh(); const t2 = document.querySelector('.br-tw'); if (t2) t2.scrollLeft = sl; } });
  return {html, mount};
})();
