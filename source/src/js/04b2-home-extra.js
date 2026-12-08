/* ---------- Home: tonight's real sky for the chosen place, the next nine months of events, and Orion in six traditions ----------
   Drawn from the stars in 04a1-atlas-data.js and the events engine; positions are true for the place and time. */
const HOMEX = (() => {
  const A = {
    en: {tn: 'Tonight from', look: 'Looking', at: 'at', tonight: 'tonight', south: 'From the southern hemisphere Orion stands on his head: Rigel is above Betelgeuse.',
      sunset: 'Sunset', dark: 'Fully dark', moon: 'Moon', lit: 'lit', rises: 'rises', sets: 'sets', upAll: 'up all night', notUp: 'not up tonight', newm: 'New Moon, a dark night', dusk: 'at dusk',
      open: 'Open the sky map', change: 'Change place', tl: 'The next nine months', vis: 'Visible from here', part: 'Partly', no: 'Not from here', rare: 'Larger marks are rarer events',
      sh: 'The same stars, six ways of seeing them', shp: 'Every panel shows exactly the same stars of Orion, in their true positions. Only the lines change. Tap one to read its story.',
      dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']},
    ar: {tn: 'الليلة من', look: 'النظر نحو', at: 'في الساعة', tonight: 'الليلة', south: 'من نصف الكرة الجنوبي يبدو الجبار مقلوبًا: رجل الجبار فوق منكب الجوزاء.',
      sunset: 'غروب الشمس', dark: 'يحلّ الظلام التام', moon: 'القمر', lit: 'مضاء', rises: 'يشرق', sets: 'يغيب', upAll: 'طوال الليل', notUp: 'لا يظهر الليلة', newm: 'محاق، ليلة مظلمة', dusk: 'عند الغروب',
      open: 'افتح خريطة السماء', change: 'غيّر المكان', tl: 'الأشهر التسعة القادمة', vis: 'يُرى من هنا', part: 'جزئيًا', no: 'لا يُرى من هنا', rare: 'العلامة الأكبر لحدث أندر',
      sh: 'النجوم نفسها، بستّ طرق للنظر إليها', shp: 'تُظهر كل لوحة النجوم نفسها من كوكبة الجبار بمواضعها الحقيقية، ولا يتغيّر إلا الخطوط. اضغط على أي لوحة لتقرأ حكايتها.',
      dirs: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي']}};
  const isAr = () => state.lang === 'ar', L = k => A[isAr() ? 'ar' : 'en'][k];
  const RD = Math.PI / 180, HR = 36e5, ST = Object.fromEntries(ATLAS.S.map(s => [s[0], s]));
  const STOPS = [[-.33, [155, 176, 255]], [-.1, [170, 191, 255]], [.15, [202, 215, 255]], [.45, [248, 247, 255]], [.65, [255, 244, 234]], [1, [255, 210, 161]], [1.5, [255, 181, 108]], [2, [255, 160, 80]]];
  function bv(ci) { for (let i = 0; i < STOPS.length - 1; i++) { const [a, ca] = STOPS[i], [b, cb] = STOPS[i + 1]; if (ci <= b) { const t = Math.max(0, Math.min(1, (ci - a) / (b - a))); return `rgb(${ca.map((v, k) => Math.round(v + (cb[k] - v) * t)).join(',')})`; } } return 'rgb(255,160,80)'; }
  function sp(lon, lat, lon0, lat0) {
    const l = lon * RD, b = lat * RD, l0 = lon0 * RD, b0 = lat0 * RD, c = Math.cos(l - l0), k = 2 / (1 + Math.sin(b0) * Math.sin(b) + Math.cos(b0) * Math.cos(b) * c);
    return [k * Math.cos(b) * Math.sin(l - l0) / RD, k * (Math.cos(b0) * Math.sin(b) - Math.sin(b0) * Math.cos(b) * c) / RD];
  }
  const rad = (m, lim, sz) => Math.max(.55, Math.pow(Math.max(0, lim + 1.2 - m), 1.35) * .5 * sz);
  function segs(lines, P, R, gap) {
    let o = '';
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const a = P[l[i - 1]], b = P[l[i]]; if (!a || !b) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d < 1 || d > 600) continue;
      const sh = Math.min(1, d * .5 / (R(l[i - 1]) + R(l[i]) + 2 * gap)), ga = (R(l[i - 1]) + gap) * sh, gb = (R(l[i]) + gap) * sh, ux = dx / d, uy = dy / d;
      o += `<line x1="${(a[0] + ux * ga).toFixed(0)}" y1="${(a[1] + uy * ga).toFixed(0)}" x2="${(b[0] - ux * gb).toFixed(0)}" y2="${(b[1] - uy * gb).toFixed(0)}"/>`;
    }
    return o;
  }
  const dirName = az => L('dirs')[Math.round(((az % 360) + 360) % 360 / 45) % 8];
  const HL = [[26311, 'Ori', 'Orion', 'الجبار'], [80763, 'Sco', 'Scorpius', 'العقرب'], [60718, 'Cru', 'Crux', 'الصليب'], [49669, 'Leo', 'Leo', 'الأسد'], [54061, 'UMa', 'Ursa Major', 'الدب الأكبر'],
    [102098, 'Cyg', 'Cygnus', 'الدجاجة'], [113963, 'Peg', 'Pegasus', 'الفرس الأعظم'], [21421, 'Tau', 'Taurus', 'الثور'], [65474, 'Vir', 'Virgo', 'العذراء'], [91262, 'Lyr', 'Lyra', 'السلياق']];
  function skyTime(P) {
    const now = Date.now(), s = EPH.sunEq(now);
    if (EPH.altaz(s.ra, s.dec, now, P.lat, P.lon).alt < -12) return {t: now, now: true};
    const tz = P.tz * HR, d = new Date(now + tz); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 22, 0) - tz;
    if (t < now - 3 * HR) t += 864e5;
    return {t, now: false};
  }
  function sky() {
    const P = EVENTS.place(), {t, now} = skyTime(P), W = 860, H = 600;
    const pos = {}; for (const s of ATLAS.S) { const a = EPH.altaz(s[1], s[2], t, P.lat, P.lon); pos[s[0]] = [a.alt, a.az]; }
    const hl = HL.find(h => pos[h[0]][0] > 18 && pos[h[0]][0] < 75) || HL.find(h => pos[h[0]][0] > 5) || HL[0];
    const az0 = pos[hl[0]][1], alt0 = Math.max(22, Math.min(28, pos[hl[0]][0] - 8)), sc = 9.4;
    const XY = (alt, az) => { const [x, y] = sp(az, alt, az0, alt0); return [W / 2 + x * sc, H / 2 - y * sc]; };
    const P2 = {}; for (const s of ATLAS.S) { const [al, az] = pos[s[0]]; if (al > -2) P2[s[0]] = XY(al, az); }
    const R = h => rad(ST[h][3], 4.9, 1.05);
    let o = `<g class="hx-ln">${segs(Object.values(ATLAS.W).flat(), P2, R, 3)}</g>`;
    for (const s of [...ATLAS.S].sort((a, b) => b[3] - a[3])) {
      const p = P2[s[0]]; if (!p || pos[s[0]][0] < -1 || p[0] < -10 || p[0] > W + 10 || p[1] < -10 || p[1] > H + 10) continue;
      const r = R(s[0]), c = bv(s[4]);
      if (s[3] < 1.6) o += `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${(r * 3.2).toFixed(1)}" fill="${c}" fill-opacity=".14"/>`;
      o += `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${r.toFixed(1)}" fill="${c}"/>`;
    }
    const hp = []; for (let d = -100; d <= 100; d += 2) hp.push(XY(0, az0 + d));
    const hpath = 'M' + hp.map(p => p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join(' L');
    o += `<path class="hx-gr" d="${hpath} L${W + 20} ${H + 20} L-20 ${H + 20} Z"/><path class="hx-hz" d="${hpath}"/>`;
    const BN = isAr() ? ['ش', 'ش ق', 'ق', 'ج ق', 'ج', 'ج غ', 'غ', 'ش غ'] : ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    for (let b = 0; b < 360; b += 15) {
      const d = ((b - az0 + 540) % 360) - 180; if (Math.abs(d) > 100) continue;
      const [x, y] = XY(0, b); if (x < 0 || x > W) continue; const big = b % 45 === 0;
      o += `<line class="hx-tk" x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${x.toFixed(0)}" y2="${(y + (big ? 9 : 5)).toFixed(0)}"/>`;
      if (big) o += `<text class="hx-b" x="${x.toFixed(0)}" y="${(y + 30).toFixed(0)}" text-anchor="middle">${BN[b / 45]}</text>`;
    }
    const boxes = [];
    for (const [h, [en, a]] of Object.entries(ATLAS.N).sort((x, y) => ST[x[0]][3] - ST[y[0]][3])) {
      const p = P2[h]; if (!p || pos[h][0] < 2 || p[0] < 20 || p[0] > W - 90 || p[1] < 14 || p[1] > H - 40) continue;
      const nm = isAr() ? (a || en) : en, w = nm.length * 8, bx = [p[0] + 9, p[1] - 9, p[0] + 13 + w, p[1] + 9];
      if (boxes.some(q => bx[0] < q[2] && bx[2] > q[0] && bx[1] < q[3] && bx[3] > q[1])) continue; boxes.push(bx);
      o += `<text class="hx-s" x="${(p[0] + 11).toFixed(0)}" y="${(p[1] + 5).toFixed(0)}">${esc(nm)}</text>`;
    }
    const ph = P2[hl[0]]; if (ph) o += `<text class="hx-c" x="${(ph[0] - 28).toFixed(0)}" y="${(ph[1] - 22).toFixed(0)}" text-anchor="end">${isAr() ? hl[3] : hl[2]}</text>`;
    const up = hl[1] === 'Ori' && P.lat < 0 && pos[24436][0] > pos[27989][0];
    const when = now ? EVENTS.fTime(t) : `${EVENTS.fTime(t)} ${L('tonight')}`;
    const cap = `${L('look')} ${dirName(az0)} ${L('at')} ${when}.` + (up ? ' ' + L('south') : '');
    return {svg: `<svg class="hx-sky" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cap)}">${o}</svg>`, cap, t};
  }
  function tonight(t) {
    const P = EVENTS.place(), tz = P.tz * HR, d = new Date(t - 10 * HR + tz), t0 = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12, 0) - tz;
    const fT = x => EVENTS.fTime(x), rows = [];
    const down = (f, h) => (EPH.crossings(f, h, t0, P.lat, P.lon).find(c => !c.up) || {}).t;
    const sset = down(EPH.sunEq, -.833), dark = down(EPH.sunEq, -18), sunrise = (EPH.crossings(EPH.sunEq, -.833, t0, P.lat, P.lon).find(c => c.up) || {}).t || t0 + 864e5;
    if (sset) rows.push([L('sunset'), fT(sset)]);
    if (dark) rows.push([L('dark'), fT(dark)]);
    const mc = EPH.crossings(EPH.moonEq, .125, t0, P.lat, P.lon), lit = Math.round(EPH.illum(t) * 100);
    const mUp = x => { const m = EPH.moonEq(x); return EPH.altaz(m.ra, m.dec, x, P.lat, P.lon).alt > 0; };
    const mr = mc.find(c => c.up && c.t > (sset || t0) && c.t < sunrise), ms = mc.find(c => !c.up && c.t > (sset || t0) && c.t < sunrise);
    let mtxt;
    if (lit <= 2) mtxt = L('newm');
    else { mtxt = `${lit}% ${L('lit')}${isAr() ? '، ' : ', '}`; if (mUp((sset || t0) + HR) && !ms) mtxt += L('upAll'); else if (mr) mtxt += `${L('rises')} ${fT(mr.t)}`; else if (ms) mtxt += `${L('sets')} ${fT(ms.t)}`; else mtxt = `${lit}% ${L('lit')}${isAr() ? '، ' : ', '}${L('notUp')}`; }
    rows.push([L('moon'), mtxt]);
    const NM = {venus: ['Venus', 'الزهرة'], jupiter: ['Jupiter', 'المشتري'], mars: ['Mars', 'المريخ'], saturn: ['Saturn', 'زحل']}, pr = [];
    for (const pl of ['venus', 'jupiter', 'mars', 'saturn']) {
      const f = x => EPH.planetEq(pl, x), c = EPH.crossings(f, -.5, t0, P.lat, P.lon), tD = (sset || t0) + .75 * HR;
      const q = f(tD), a = EPH.altaz(q.ra, q.dec, tD, P.lat, P.lon), nm = NM[pl][isAr() ? 1 : 0];
      const s = c.find(x => !x.up && x.t > tD && x.t < sunrise), r = c.find(x => x.up && x.t > tD && x.t < sunrise);
      if (a.alt > 8) pr.push([0, nm, `${L('dusk')}${isAr() ? '، ' : ', '}${dirName(a.az)}${s ? `${isAr() ? '؛ ' : '; '}${L('sets')} ${fT(s.t)}` : ''}`]);
      else if (r && r.t < sunrise - HR) pr.push([r.t, nm, `${L('rises')} ${fT(r.t)}`]);
    }
    pr.sort((a, b) => a[0] - b[0]).slice(0, 7 - rows.length).forEach(([, n, v]) => rows.push([n, v]));
    return rows;
  }
  function tonightHTML() {
    let s, rows; try { s = sky(); rows = tonight(s.t); } catch (e) { console.error(e); return ''; }
    const P = EVENTS.place();
    return `<section class="hx-tn" aria-labelledby="hx-tnh"><div class="hx-tnl"><span class="hm-eb">${L('tn')} ${esc(P.name)}</span><h3 id="hx-tnh">${esc(s.cap.split('.')[0])}</h3>
      <dl class="hx-dl">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
      <div class="hx-acts"><button type="button" class="hm-pri" data-hxsky>${L('open')}</button><button type="button" class="hm-sec" data-hxplace>${L('change')}</button></div></div>
      <figure class="hx-fig" dir="ltr">${s.svg}<figcaption${isAr() ? ' dir="rtl"' : ''}>${esc(s.cap)}</figcaption></figure></section>`;
  }
  // the next nine months on one line
  function timeline(W) {
    const now = Date.now(), t1 = now + 270 * 864e5, rtl = isAr(), x = t => { const f = 10 + (t - now) / (t1 - now) * (W - 20); return rtl ? W - f : f; }, P = EVENTS.place();
    const ev = EVENTS.upcoming().filter(e => e.t < t1 && e.weight >= 1);
    let o = `<line class="tl-ax" x1="0" y1="64" x2="${W}" y2="64"/>`;
    const d0 = new Date(now + P.tz * HR);
    for (let i = 0; i < 10; i++) {
      const m = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth() + i, 1) - P.tz * HR; if (m < now - 2 * 864e5 || m > t1) continue; const skip = W < 700 && i % 2;
      const X = x(Math.max(m, now)), mt = EVENTS.fDay(m).replace(/^\d+\s*/, '').replace(/\s*\d+$/, ''); if (rtl ? X - mt.length * 7 < 0 : X + mt.length * 7 > W) continue; o += skip ? `<line class="tl-tk" x1="${X.toFixed(0)}" y1="60" x2="${X.toFixed(0)}" y2="68"/>` : '';  if (skip) continue; o += `<line class="tl-tk" x1="${X.toFixed(0)}" y1="58" x2="${X.toFixed(0)}" y2="70"/><text class="tl-m" x="${(X + (rtl ? -4 : 4)).toFixed(0)}" y="88" text-anchor="${rtl ? 'end' : 'start'}">${esc(mt)}</text>`;
    }
    const cw = rtl ? 6.6 : 7.2, lab = [];
    for (const e of [...ev].sort((a, b) => b.weight - a.weight || a.t - b.t)) {
      if (e.weight < 2) continue;
      const X = x(e.t), txt = `${EVENTS.title(e)}${rtl ? '، ' : ', '}${EVENTS.fDay(e.t)}`, w = txt.length * cw, back = rtl ? X - w >= 0 : X + w <= W, anc = (back !== rtl) ? 'start' : 'end', x0 = anc === 'end' ? X - w : X, x1 = x0 + w;
      for (let r = 0; r < 2; r++) if (lab.every(l => l.r === r ? x1 + 16 < l.x0 || x0 > l.x1 + 16 : r ? (l.X < x0 - 6 || l.X > x1 + 6) && (X < l.x0 - 6 || X > l.x1 + 6) : (X < l.x0 - 6 || X > l.x1 + 6) && (l.X < x0 - 6 || l.X > x1 + 6))) { lab.push({X, txt, anc, x0, x1, r}); break; }
      if (lab.length >= (W < 600 ? 3 : 6)) break;
    }
    lab.forEach(l => { o += `<line class="tl-tk" x1="${l.X.toFixed(0)}" y1="${l.r ? 10 : 34}" x2="${l.X.toFixed(0)}" y2="54"/><text class="tl-l" x="${l.X.toFixed(0)}" y="${l.r ? 4 : 28}" text-anchor="${l.anc}">${esc(l.txt)}</text>`; });
    for (const e of ev) {
      const X = x(e.t), r = [0, 3.5, 5, 7.5][Math.min(3, e.weight)], s = EVENTS.local(e).s, Xs = X.toFixed(0);
      o += s === 'yes' ? `<circle class="tl-y" cx="${Xs}" cy="64" r="${r}"/>` : s === 'part' ? `<circle class="tl-p" cx="${Xs}" cy="64" r="${r}"/><path class="tl-y" d="M${(X - r).toFixed(1)} 64 A${r} ${r} 0 0 0 ${(X + r).toFixed(1)} 64 Z"/>` : `<circle class="tl-n" cx="${Xs}" cy="64" r="${r}"/>`;
    }
    return `<svg class="hx-tl" viewBox="-10 -14 ${W + 20} 112" direction="ltr" style="direction:ltr" role="img" aria-label="${esc(L('tl'))}">${o}</svg>`;
  }
  function timelineHTML(host) {
    const W = Math.round(Math.max(300, Math.min(1180, (host && host.clientWidth) || 900)));
    return `<div class="hx-tlw"><span class="hm-eb">${L('tl')}</span>${timeline(W)}<div class="hx-key"><span><i class="k-y"></i>${L('vis')}</span><span><i class="k-p"></i>${L('part')}</span><span><i class="k-n"></i>${L('no')}</span><span>${L('rare')}</span></div></div>`;
  }
  // Orion six ways
  const B = {Bet: 27989, Bel: 25336, Rig: 24436, Sai: 27366, Ank: 26727, Anl: 26311, Min: 25930, Mei: 26207};
  const STRIP = [['greek', ATLAS.W.Ori], ['arab', ATLAS.SUFI], ['china', [[B.Bet, B.Bel, B.Rig, B.Sai, B.Bet]]],
    ['japan', [[B.Bet, B.Bel], [B.Bet, B.Ank], [B.Bel, B.Min], [B.Ank, B.Anl, B.Min], [B.Ank, B.Sai], [B.Min, B.Rig], [B.Sai, B.Rig]]],
    ['india', []], ['safrica', [[B.Ank, B.Anl, B.Min], [26311, 26237, 26221, 26241]]]];
  function panel(lines, rings) {
    const W = 250, H = 300, P = {};
    for (const s of ATLAS.S) { const [x, y] = sp(s[1], s[2], 83.3, 5.3); const X = W / 2 - x * 8.9, Y = H / 2 - y * 8.9; if (X > -10 && X < W + 10 && Y > -10 && Y < H + 10) P[s[0]] = [X, Y]; }
    const R = h => ST[h] && ST[h][3] <= 4.6 ? rad(ST[h][3], 4.6, .9) : 1.1;
    let o = `<g class="hx-pl">${segs(lines, P, R, 4)}</g>`;
    for (const [h, p] of Object.entries(P)) if (ST[h][3] <= 4.6 || lines.some(l => l.includes(+h))) o += `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${R(+h).toFixed(1)}" fill="${bv(ST[h][4])}"/>`;
    for (const [h, r] of rings || []) if (P[h]) o += `<circle class="hx-rg" cx="${P[h][0].toFixed(0)}" cy="${P[h][1].toFixed(0)}" r="${r}"/>`;
    return `<svg class="hx-pn" viewBox="0 0 ${W} ${H}" aria-hidden="true">${o}</svg>`;
  }
  function stripHTML() {
    const cul = Object.fromEntries(HOME_ORI.cul.map(c => [c.k, c])), ar = isAr(), belt = [[B.Ank, 8], [B.Anl, 8], [B.Min, 8]], rings = {safrica: [...belt, [B.Bet, 11]], china: belt, india: [...belt, [B.Mei, 13]]};
    return `<section class="hx-six" aria-labelledby="hx-sixh"><h3 id="hx-sixh">${L('sh')}</h3><p class="hm-fp">${L('shp')}</p>
      <div class="hx-strip">${STRIP.map(([k, l]) => { const c = cul[k]; return `<a class="hx-pan" href="#Ori-${k}" data-hxgo style="--cc:${c.col}">${panel(l, rings[k])}<span class="hx-pk">${ar ? c.nar : c.n}</span><span class="hx-pt">${ar ? c.seenar : c.seen}</span><span class="hx-pd">${ar ? c.linear : c.line}</span></a>`; }).join('')}</div></section>`;
  }
  function fill(root) {
    const tn = root.querySelector('#hx-tonight'); if (tn) tn.innerHTML = tonightHTML();
    EVENTS.ready().then(() => { const h = root.querySelector('#hx-tl'); if (h) h.innerHTML = timelineHTML(h); });
  }
  return {stripHTML, fill};
})();
