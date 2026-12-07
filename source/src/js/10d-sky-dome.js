/* ---------- Sky map: the whole sky above the chosen place, as a round map (horizon at the edge, overhead in the middle) ----------
   Zoom, drag, any time tonight, search, Western or Arab constellations, bright stars, the Moon and planets.
   "Point at the sky" opens the live view (10c-point-sky.js). Star data and lines come from that view's data file. */
const DOME = (() => {
  const R = Math.PI / 180;
  const T = {
    en: {title: 'Sky map', search: 'Search stars, constellations, planets', none: 'No matches', west: 'Western', arab: 'Arab', lines: 'Constellation lines', names: 'Constellation names', stars: 'Bright star names', planets: 'Moon and planets',
      layers: 'Layers', culture: 'Culture', show: 'Show', now: 'Now', play: 'Play the night', point: 'Point at the sky', close: 'Close', height: 'Height', dir: 'Direction', above: 'above the horizon', below: 'Below the horizon now',
      open: 'Open its page', con: 'Constellation', sufi: 'One of al-Sufi’s figures', star: 'Star, magnitude ', planet: 'Planet', moon: 'The Moon', hint: 'Drag to look around. Scroll or pinch to zoom. Tap anything.', zin: 'Zoom in', zout: 'Zoom out', all: 'Show the whole sky',
      dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'], nsew: ['N', 'S', 'E', 'W'], load: 'Loading the stars…', fail: 'The star data could not load. Check your connection and try again.'},
    ar: {title: 'خريطة السماء', search: 'ابحث عن نجم أو كوكبة أو كوكب', none: 'لا نتائج', west: 'الغربية', arab: 'العربية', lines: 'خطوط الكوكبات', names: 'أسماء الكوكبات', stars: 'أسماء النجوم اللامعة', planets: 'القمر والكواكب',
      layers: 'الطبقات', culture: 'الحضارة', show: 'إظهار', now: 'الآن', play: 'شغّل الليلة', point: 'وجّه هاتفك إلى السماء', close: 'إغلاق', height: 'الارتفاع', dir: 'الاتجاه', above: 'فوق الأفق', below: 'تحت الأفق الآن',
      open: 'افتح صفحتها', con: 'كوكبة', sufi: 'من صور الصوفي', star: 'نجم، القدر ', planet: 'كوكب', moon: 'القمر', hint: 'اسحب لتتجوّل، وكبّر بالقرص أو العجلة، واضغط على أي شيء.', zin: 'تكبير', zout: 'تصغير', all: 'أظهر السماء كلها',
      dirs: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'], nsew: ['ش', 'ج', 'ق', 'غ'], load: 'جارٍ تحميل النجوم…', fail: 'تعذّر تحميل بيانات النجوم. تحقّق من الاتصال وحاول مرة أخرى.'}};
  const PL = [['mercury', 'Mercury', 'عطارد', '#d8c8b0'], ['venus', 'Venus', 'الزهرة', '#fff4d6'], ['mars', 'Mars', 'المريخ', '#ff9a6e'], ['jupiter', 'Jupiter', 'المشتري', '#ffe7b8'], ['saturn', 'Saturn', 'زحل', '#f2dda6']];
  let el = null, cv = null, ctx = null, D = null, RA = null, DEC = null, raf = 0, playT = null, back = null;
  const v = {cu: 'w', lines: true, names: true, stars: true, planets: true, sel: null, z: 1, px: 0, py: 0, Y: 0, M: 0, Dd: 0, mins: 1260, proj: [], cent: {}, bodies: [], geo: null};
  const t = () => T[state.lang === 'ar' ? 'ar' : 'en'], ar = () => state.lang === 'ar';
  const red = () => document.documentElement.getAttribute('data-skin') === 'red';
  try { const s = JSON.parse(localStorage.getItem('osms-dome') || '{}'); ['cu', 'lines', 'names', 'stars', 'planets'].forEach(k => { if (k in s) v[k] = s[k]; }); } catch (e) {}
  const save = () => { try { localStorage.setItem('osms-dome', JSON.stringify({cu: v.cu, lines: v.lines, names: v.names, stars: v.stars, planets: v.planets})); } catch (e) {} };
  const place = () => { try { return placeObj(); } catch (e) { return {lat: 24.71, lon: 46.68, tz: 3, en: 'Riyadh', ar: 'الرياض'}; } };
  const when = () => { const p = place(); return localUTC(v.Y, v.M, v.Dd, 0, p.tz) + v.mins * 6e4; };
  const lstOf = (ms, lon) => ((280.46061837 + 360.98564736629 * (ms / 864e5 + 2440587.5 - 2451545) + lon) % 360 + 360) % 360;
  function altaz(ra, dec, lst, lat) {
    const h = (lst - ra) * R, d = dec * R, la = lat * R;
    const alt = Math.asin(Math.sin(d) * Math.sin(la) + Math.cos(d) * Math.cos(la) * Math.cos(h));
    const az = Math.atan2(-Math.sin(h) * Math.cos(d), Math.cos(la) * Math.sin(d) - Math.sin(la) * Math.cos(d) * Math.cos(h));
    return [alt / R, (az / R + 360) % 360];
  }
  function setNow() {
    const p = place(), n = new Date(Date.now() + p.tz * 36e5); let Y = n.getUTCFullYear(), M = n.getUTCMonth(), Dd = n.getUTCDate(), mi = n.getUTCHours() * 60 + n.getUTCMinutes();
    if (mi < 720) { const q = new Date(Date.UTC(Y, M, Dd - 1)); Y = q.getUTCFullYear(); M = q.getUTCMonth(); Dd = q.getUTCDate(); mi += 1440; }
    v.Y = Y; v.M = M; v.Dd = Dd; v.mins = Math.max(1020, Math.min(1800, mi < 1020 ? 1260 : mi));
  }
  const fmtT = m => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = String(Math.round(m % 60)).padStart(2, '0'); return ar() ? `${(h % 12) || 12}:${mm} ${h < 12 ? 'ص' : 'م'}` : `${(h % 12) || 12}:${mm} ${h < 12 ? 'am' : 'pm'}`; };
  const geo = () => { const b = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); return {W: Math.round(b.width * dpr), H: Math.round(b.height * dpr), dpr}; };
  const req = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  function starCol(i) { return D.C[i]; }
  function draw() {
    if (!el || !D) return; const {W, H, dpr} = geo(); if (!W || !H) return; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const c = ctx, z = v.z, Rr = Math.min(W, H) * .45 * z, cx = W / 2 + v.px, cy = H / 2 + v.py, p = place(), ms = when(), lst = lstOf(ms, p.lon), rd = red();
    const P = (ra, dec) => { const [a, az] = altaz(ra, dec, lst, p.lat); if (a < -1) return null; const r = Rr * Math.tan((90 - a) * R / 2), A = az * R; return [cx - r * Math.sin(A), cy - r * Math.cos(A), a, az]; };
    c.clearRect(0, 0, W, H);
    const s = SKY.sun(ms), sa = altaz(s.ra, s.dec, lst, p.lat)[0], tw = Math.max(0, Math.min(1, (sa + 18) / 18));
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, Rr);
    g.addColorStop(0, rd ? '#0a0000' : `rgb(${7 + tw * 30},${11 + tw * 40},${26 + tw * 70})`); g.addColorStop(1, rd ? '#160202' : `rgb(${13 + tw * 50},${22 + tw * 60},${48 + tw * 80})`);
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, Rr, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(cx, cy, Rr, 0, 7); c.clip();
    c.strokeStyle = rd ? 'rgba(255,90,74,.12)' : 'rgba(157,189,240,.07)'; c.lineWidth = dpr; [30, 60].forEach(a => { c.beginPath(); c.arc(cx, cy, Rr * Math.tan((90 - a) * R / 2), 0, 7); c.stroke(); });
    const on = q => q && q[0] > -40 && q[0] < W + 40 && q[1] > -40 && q[1] < H + 40;
    v.proj = new Array(D.n); for (let i = 0; i < D.n; i++) v.proj[i] = P(RA[i], DEC[i]);
    const cul = D.cul[v.cu] || {};
    if (v.lines) { c.lineWidth = 1.2 * dpr; c.strokeStyle = rd ? 'rgba(255,90,74,.45)' : v.cu === 'w' ? 'rgba(157,189,240,.4)' : 'rgba(216,180,106,.52)'; c.beginPath();
      for (const k in cul) for (const ln of cul[k].li) for (let i = 1; i < ln.length; i++) { const a = v.proj[ln[i - 1]], b = v.proj[ln[i]]; if (a && b && (on(a) || on(b))) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } } c.stroke(); }
    const dim = 1 - tw * .85, mlim = Math.min(6.6, 4.6 + Math.log2(z) * .9) - tw * 4, sz = dpr * Math.pow(Math.min(W, H) / 900, .35) * Math.pow(z, .3);
    for (let i = 0; i < D.n; i++) { const q = v.proj[i]; if (!on(q)) continue; const m = D.M[i]; if (m > mlim) continue;
      const ext = q[2] < 15 ? .55 + q[2] / 33 : 1, r = Math.max(.5, (mlim + .6 - m) * .55) * sz;
      c.globalAlpha = Math.min(1, (.3 + (mlim + .5 - m) / 4.5) * ext * dim + .05); c.fillStyle = rd ? '#ff6a55' : starCol(i); c.beginPath(); c.arc(q[0], q[1], r, 0, 7); c.fill();
      if (m < 1.3) { c.globalAlpha = .16 * dim; c.beginPath(); c.arc(q[0], q[1], r * 3, 0, 7); c.fill(); } }
    c.globalAlpha = 1;
    v.cent = {}; for (const k in cul) { let sx = 0, sy = 0, n = 0, mn = 1e9, mx = -1e9; for (const ln of cul[k].li) for (const i of ln) { const q = v.proj[i]; if (q) { sx += q[0]; sy += q[1]; n++; mn = Math.min(mn, q[0]); mx = Math.max(mx, q[0]); } } if (n >= 2) v.cent[k] = [sx / n, sy / n, mx - mn]; }
    v.bodies = [];
    if (v.planets) {
      const mo = SKY.moon(ms), mp = P(mo.ra, mo.dec);
      if (mp) { v.bodies.push({k: 'moon', n: ar() ? 'القمر' : 'Moon', p: mp}); const rr = Math.max(8, 7 * Math.sqrt(z)) * dpr, lit = mo.illum;
        c.fillStyle = rd ? '#ff6a55' : `rgb(${Math.round(40 + 200 * lit)},${Math.round(44 + 198 * lit)},${Math.round(60 + 188 * lit)})`; c.beginPath(); c.arc(mp[0], mp[1], rr, 0, 7); c.fill(); c.strokeStyle = 'rgba(237,239,245,.6)'; c.lineWidth = dpr; c.stroke(); }
      for (const [k, en, a, col] of PL) { const q = SKY.planet(k, ms), pp = P(q.ra, q.dec); if (!pp) continue; v.bodies.push({k, n: ar() ? a : en, p: pp});
        c.fillStyle = rd ? '#ff6a55' : col; c.beginPath(); c.arc(pp[0], pp[1], 3.4 * dpr, 0, 7); c.fill(); c.globalAlpha = .22; c.beginPath(); c.arc(pp[0], pp[1], 8 * dpr, 0, 7); c.fill(); c.globalAlpha = 1; }
    }
    // names, placed by importance and never on top of each other
    const boxes = [], fs = Math.round(12.5 * dpr), font = `"Readex Pro", system-ui, sans-serif`;
    const free = (x, y, w, h) => !boxes.some(b => x < b[0] + b[2] && x + w > b[0] && y < b[1] + b[3] && y + h > b[1]);
    const label = (txt, x, y, f, col, center) => { c.font = f; const w = c.measureText(txt).width, h = fs * 1.25, bx = center ? x - w / 2 : x, by = y - h / 2;
      if (bx < 4 || bx + w > W - 4 || by < 4 || by + h > H - 4 || !free(bx - 3, by - 2, w + 6, h + 4)) return; boxes.push([bx - 3, by - 2, w + 6, h + 4]); c.fillStyle = col; c.textAlign = 'start'; c.textBaseline = 'middle'; c.fillText(txt, bx, y); };
    const sp = selPos(); if (sp) { c.strokeStyle = rd ? '#ff6a55' : '#e3c27c'; c.lineWidth = 1.6 * dpr; c.beginPath(); c.arc(sp[0], sp[1], 20 * dpr, 0, 7); c.stroke(); boxes.push([sp[0] - 20 * dpr, sp[1] - 20 * dpr, 40 * dpr, 40 * dpr]); }
    if (v.planets) v.bodies.forEach(b => { if (on(b.p)) label(b.n, b.p[0] + 12 * dpr, b.p[1], `500 ${fs}px ${font}`, rd ? '#ff6a55' : '#f3f5f9'); });
    if (v.stars) { const smax = z < 1.6 ? 1.0 : z < 3 ? 2.0 : 3.0; D.NM.forEach(([i, nm]) => { if (D.M[i] > smax) return; const q = v.proj[i]; if (on(q)) label(ar() && nm[1] ? nm[1] : nm[0], q[0] + 7 * dpr, q[1] - 7 * dpr, `400 ${Math.round(fs * .95)}px ${font}`, rd ? '#d0453a' : 'rgba(240,226,192,.92)'); }); }
    if (v.names) { const minW = z < 1.5 ? Math.min(W, H) * .06 : 0; Object.entries(v.cent).sort((a, b) => b[1][2] - a[1][2]).forEach(([k, [x, y, w]]) => { const isSel = v.sel && v.sel.type === 'con' && v.sel.k === k; if (!isSel && w < minW) return;
      label(conName(k), x, y, `400 ${fs}px ${font}`, isSel ? '#fff' : rd ? '#b33a30' : v.cu === 's' ? 'rgba(232,207,150,.75)' : 'rgba(201,213,234,.7)', true); }); }
    c.restore(); c.strokeStyle = rd ? 'rgba(255,90,74,.4)' : 'rgba(157,189,240,.35)'; c.lineWidth = 1.4 * dpr; c.beginPath(); c.arc(cx, cy, Rr, 0, 7); c.stroke();
    c.fillStyle = rd ? '#ff6a55' : '#9dbdf0'; c.font = `500 ${Math.round(fs * 1.1)}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; const L4 = t().nsew, o = fs * 1.1;
    [[cx, cy - Rr - o, 0], [cx, cy + Rr + o, 1], [cx - Rr - o, cy, 2], [cx + Rr + o, cy, 3]].forEach(([x, y, i]) => { if (x > 0 && x < W && y > 0 && y < H) c.fillText(L4[i], x, y); });
    v.geo = {W, H, dpr, lst, lat: p.lat}; info();
  }
  const CON_AR = {"And": "المرأة المسلسلة", "Ant": "مفرغة الهواء", "Aps": "طائر الفردوس", "Aqr": "الدلو", "Aql": "العقاب", "Ara": "المجمرة", "Ari": "الحمل", "Aur": "ممسك الأعنة", "Boo": "العواء", "Cae": "آلة النقش", "Cam": "الزرافة", "Cnc": "السرطان", "CVn": "كلبا الصيد", "CMa": "الكلب الأكبر", "CMi": "الكلب الأصغر", "Cap": "الجدي", "Car": "القاعدة", "Cas": "ذات الكرسي", "Cen": "قنطورس", "Cep": "قيفاوس", "Cet": "قيطس", "Cha": "الحرباء", "Cir": "البيكار", "Col": "الحمامة", "Com": "الهلبة", "CrA": "الإكليل الجنوبي", "CrB": "الإكليل الشمالي", "Crv": "الغراب", "Crt": "الباطية", "Cru": "الصليب الجنوبي", "Cyg": "الدجاجة", "Del": "الدلفين", "Dor": "أبو سيف", "Dra": "التنين", "Equ": "قطعة الفرس", "Eri": "النهر", "For": "الكور", "Gem": "التوأمان", "Gru": "الكركي", "Her": "الجاثي", "Hor": "الساعة", "Hya": "الشجاع", "Hyi": "الحية المائية", "Ind": "الهندي", "Lac": "العظاءة", "Leo": "الأسد", "LMi": "الأسد الأصغر", "Lep": "الأرنب", "Lib": "الميزان", "Lup": "الذئب", "Lyn": "الوشق", "Lyr": "القيثارة", "Men": "الجبل", "Mic": "المجهر", "Mon": "وحيد القرن", "Mus": "الذبابة", "Nor": "الزاوية", "Oct": "الثمن", "Oph": "الحواء", "Ori": "الجبار", "Pav": "الطاووس", "Peg": "الفرس الأعظم", "Per": "حامل رأس الغول", "Phe": "العنقاء", "Pic": "آلة الرسم", "Psc": "الحوت", "PsA": "الحوت الجنوبي", "Pup": "الكوثل", "Pyx": "بيت الإبرة", "Ret": "الشبكة", "Sge": "السهم", "Sgr": "الرامي", "Sco": "العقرب", "Scl": "النحات", "Sct": "الترس", "Ser": "الحية", "Sex": "السدس", "Tau": "الثور", "Tel": "المقراب", "Tri": "المثلث", "TrA": "المثلث الجنوبي", "Tuc": "الطوقان", "UMa": "الدب الأكبر", "UMi": "الدب الأصغر", "Vel": "الشراع", "Vir": "العذراء", "Vol": "السمكة الطائرة", "Vul": "الثعلب"};
  function conName(k) {
    if (v.cu === 's') { const c = (D.cul.s || {})[k]; return c ? (ar() ? c.n[1] : c.n[0]) : k; }
    const b = byKey[k]; if (b && (b.ar || !ar())) return ar() ? b.ar : b.latin; if (ar() && CON_AR[k]) return CON_AR[k]; const c = (D.cul.w || {})[k]; return c ? c.n[1] || c.n[0] : k;
  }
  function selPos() {
    const s = v.sel; if (!s) return null;
    if (s.type === 'con') { const c = v.cent[s.k]; return c ? [c[0], c[1]] : null; }
    if (s.type === 'star') { const q = v.proj[s.i]; return q ? [q[0], q[1]] : null; }
    const b = v.bodies.find(b => b.k === s.k); return b ? [b.p[0], b.p[1]] : null;
  }
  function selAltAz() {
    const s = v.sel, ms = when(), {lst, lat} = v.geo; let ra, dec;
    if (s.type === 'star') { ra = RA[s.i]; dec = DEC[s.i]; }
    else if (s.type === 'body') { const q = s.k === 'moon' ? SKY.moon(ms) : SKY.planet(s.k, ms); ra = q.ra; dec = q.dec; }
    else { const c = (D.cul[v.cu] || {})[s.k] || (D.cul.w || {})[s.k]; let x = 0, y = 0, zz = 0; c.li.forEach(ln => ln.forEach(i => { x += D.X[i]; y += D.Y[i]; zz += D.Z[i]; })); ra = (Math.atan2(y, x) / R + 360) % 360; dec = Math.atan2(zz, Math.hypot(x, y)) / R; }
    return altaz(ra, dec, lst, lat);
  }
  function info() {
    const box = el.querySelector('.dm-info'), s = v.sel, L = t(); box.hidden = !s; if (!s) return;
    let title = '', sub = '', page = '';
    if (s.type === 'con') { title = conName(s.k); sub = v.cu === 's' ? L.sufi : L.con; page = byKey[s.k] ? s.k : ''; }
    if (s.type === 'star') { const nm = D.NM.find(x => x[0] === s.i); title = nm ? (ar() && nm[1][1] ? nm[1][1] : nm[1][0]) : ''; sub = L.star + D.M[s.i].toFixed(2); }
    if (s.type === 'body') { const pl = PL.find(x => x[0] === s.k); title = s.k === 'moon' ? L.moon : pl[ar() ? 2 : 1]; sub = s.k === 'moon' ? '' : L.planet; }
    const [a, az] = selAltAz();
    box.querySelector('.dm-it').textContent = title; box.querySelector('.dm-is').textContent = sub;
    box.querySelector('.dm-ia').textContent = a > 0 ? `${Math.round(a)}° ${L.above}` : L.below;
    box.querySelector('.dm-id').textContent = a > 0 ? L.dirs[Math.round(az / 45) % 8] : '–';
    const op = box.querySelector('.dm-open'); op.hidden = !page; op.dataset.k = page;
    box.querySelector('.dm-pt').dataset.k = s.type === 'con' ? s.k : '';
  }
  function zoomAt(f, sx, sy) { hint(); const {W, H} = geo(); const nz = Math.max(1, Math.min(10, v.z * f)); f = nz / v.z; const ox = sx - W / 2, oy = sy - H / 2; v.px = ox - (ox - v.px) * f; v.py = oy - (oy - v.py) * f; v.z = nz; clamp(); req(); }
  function clamp() { const {W, H} = geo(); const R0 = Math.min(W, H) * .45, mx = R0 * (v.z - 1), my = R0 * (v.z - 1);   /* the map stays centred until you zoom in; then it moves only as far as the zoom allows */ v.px = Math.max(-mx, Math.min(mx, v.px)); v.py = Math.max(-my, Math.min(my, v.py)); }
  function flyTo(x, y, z) { const {W, H} = geo(), z0 = v.z, nz = Math.max(z0, z), px0 = v.px, py0 = v.py, oy = innerWidth < 800 ? H * .2 : 0;
    const tx = (v.px - (x - W / 2)) * nz / z0, ty = (v.py - (y - H / 2)) * nz / z0 - oy; let i = 0;
    const run = () => { i++; const k = 1 - Math.pow(1 - i / 18, 3); v.z = z0 + (nz - z0) * k; v.px = px0 + (tx - px0) * k; v.py = py0 + (ty - py0) * k; clamp(); draw(); if (i < 18) requestAnimationFrame(run); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.z = nz; v.px = tx; v.py = ty; clamp(); draw(); } else run(); }
  function hint() { const h = el && el.querySelector('.dm-hint'); if (h) h.remove(); }
  function pick(ev) {
    const b = cv.getBoundingClientRect(), dpr = geo().dpr, x = (ev.clientX - b.left) * dpr, y = (ev.clientY - b.top) * dpr; let best = null, bd = 1e9;
    v.bodies.forEach(bo => { const d = Math.hypot(bo.p[0] - x, bo.p[1] - y); if (d < 24 * dpr && d < bd) { bd = d; best = {type: 'body', k: bo.k}; } });
    if (!best) D.NM.forEach(([i]) => { const q = v.proj[i]; if (q && D.M[i] < 3.5) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < 16 * dpr && d < bd) { bd = d; best = {type: 'star', i}; } } });
    if (!best) { const lim = Math.min(v.geo.W, v.geo.H) * .12; for (const k in v.cent) { const d = Math.hypot(v.cent[k][0] - x, v.cent[k][1] - y); if (d < lim && d < bd) { bd = d; best = {type: 'con', k}; } } }
    v.sel = best; el.querySelector('.dm-lay').hidden = true; el.querySelector('[data-dm=lay]').setAttribute('aria-expanded', 'false'); draw();
  }
  function searchList() {
    const out = [];
    for (const k in D.cul.w || {}) { const b = byKey[k]; out.push({l: b ? b.latin : ((D.cul.w[k] || {}).n || [])[1] || k, a: (b && b.ar) || CON_AR[k] || '', type: 'con', k, cu: 'w'}); }
    for (const k in D.cul.s || {}) { const c = D.cul.s[k]; out.push({l: c.n[0], a: c.n[1], type: 'con', k, cu: 's'}); }
    D.NM.forEach(([i, nm]) => { if (D.M[i] < 3.5) out.push({l: nm[0], a: nm[1] || '', type: 'star', i}); });
    PL.forEach(([k, en, a]) => out.push({l: en, a, type: 'body', k})); out.push({l: 'Moon', a: 'القمر', type: 'body', k: 'moon'});
    return out;
  }
  let SL = [];
  function html() {
    const L = t(), ic = d => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const sw = (k, lbl) => `<button type="button" class="dm-sw" role="switch" data-dmly="${k}" aria-checked="${v[k]}"><span>${lbl}</span><i></i></button>`;
    const p = place();
    return `<div class="dm-in"${ar() ? ' dir="rtl" lang="ar"' : ''}>
      <canvas class="dm-cv" role="img" aria-label="${L.title}: ${L.hint}"></canvas>
      <div class="dm-top"><button type="button" class="dm-x" data-dm="x" aria-label="${L.close}">${ic('<path d="M6 6l12 12M18 6L6 18"/>')}</button>
        <div class="dm-tt"><b>${L.title}</b><span>${esc(ar() ? (p.ar || p.en) : p.en)}</span></div>
        <div class="dm-q"><label class="dm-sr" for="dm-q">${L.search}</label>${ic('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>')}<input id="dm-q" type="search" autocomplete="off" placeholder="${L.search}"><ul class="dm-sug" hidden></ul></div></div>
      <div class="dm-zoom" role="group"><button type="button" data-dm="zin" aria-label="${L.zin}">+</button><button type="button" data-dm="zout" aria-label="${L.zout}">−</button><button type="button" data-dm="all" aria-label="${L.all}">${ic('<circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>')}</button></div>
      <aside class="dm-info" hidden aria-live="polite"><button type="button" class="dm-ix" data-dm="ix" aria-label="${L.close}">×</button><p class="dm-is"></p><h2 class="dm-it"></h2>
        <dl><dt>${L.height}</dt><dd class="dm-ia"></dd><dt>${L.dir}</dt><dd class="dm-id"></dd></dl>
        <div class="dm-acts"><button type="button" class="dm-pri dm-open" data-dm="open">${L.open}</button><button type="button" class="dm-sec dm-pt" data-dm="pt">${L.point}</button></div></aside>
      <div class="dm-lay" hidden><p>${L.culture}</p><div class="dm-segs" role="group"><button type="button" data-dmcu="w" aria-pressed="${v.cu === 'w'}">${L.west}</button><button type="button" data-dmcu="s" aria-pressed="${v.cu === 's'}">${L.arab}</button></div>
        <p>${L.show}</p>${sw('lines', L.lines)}${sw('names', L.names)}${sw('stars', L.stars)}${sw('planets', L.planets)}</div>
      <p class="dm-hint">${L.hint}</p>
      <div class="dm-bar"><label class="dm-date">${ic('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>')}<span class="dm-dv dm-wide"></span><input type="date" class="dm-d" aria-label="Date"></label>
        <div class="dm-tm"><b class="dm-tv"></b><input type="range" class="dm-t" min="1020" max="1800" step="5" aria-label="Time"></div>
        <button type="button" class="dm-b" data-dm="play" aria-pressed="false" aria-label="${L.play}">${ic('<path d="M7 5l12 7-12 7z" fill="currentColor"/>')}</button>
        <button type="button" class="dm-b dm-wide" data-dm="now">${L.now}</button>
        <button type="button" class="dm-b" data-dm="lay" aria-expanded="false">${ic('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>')}<span class="dm-wide">${L.layers}</span></button>
        <button type="button" class="dm-b dm-ptb" data-dm="pt">${ic('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M12 7.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>')}<span class="dm-wide">${L.point}</span></button></div></div>`;
  }
  function syncTime() {
    const d = el.querySelector('.dm-d'), p = place();
    d.value = `${v.Y}-${String(v.M + 1).padStart(2, '0')}-${String(v.Dd).padStart(2, '0')}`;
    el.querySelector('.dm-dv').textContent = fmtD(Date.UTC(v.Y, v.M, v.Dd), state.lang, {day: 'numeric', month: 'short'});
    el.querySelector('.dm-t').value = v.mins; el.querySelector('.dm-tv').textContent = fmtT(v.mins);
  }
  function bind() {
    const ptrs = new Map(); let drag = null, moved = 0, lastD = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); lastD = 0; if (ptrs.size === 1) { moved = 0; drag = {x: e.clientX, y: e.clientY, px: v.px, py: v.py}; } else drag = null; });
    cv.addEventListener('pointermove', e => { if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]); const dpr = geo().dpr;
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d1 = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect(); if (lastD) zoomAt(d1 / lastD, ((a[0] + b[0]) / 2 - r.left) * dpr, ((a[1] + b[1]) / 2 - r.top) * dpr); lastD = d1; moved = 99; return; }
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; moved = Math.max(moved, Math.hypot(dx, dy)); if (moved > 5) { hint(); v.px = drag.px + dx * dpr; v.py = drag.py + dy * dpr; clamp(); req(); } } });
    const end = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); lastD = 0; if (e.type === 'pointerup' && moved <= 5 && !ptrs.size) pick(e); if (ptrs.size === 1) { const [q] = [...ptrs.values()]; drag = {x: q[0], y: q[1], px: v.px, py: v.py}; moved = 99; } else drag = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(), dpr = geo().dpr; zoomAt(Math.exp(-e.deltaY * .0015), (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr); }, {passive: false});
    cv.addEventListener('dblclick', e => { const r = cv.getBoundingClientRect(), dpr = geo().dpr; zoomAt(2, (e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr); });
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-dm],[data-dmly],[data-dmcu]'); if (!b) return; const a = b.dataset.dm, {W, H} = geo();
      if (a === 'x') close();
      else if (a === 'zin') zoomAt(1.6, W / 2, H / 2); else if (a === 'zout') zoomAt(1 / 1.6, W / 2, H / 2);
      else if (a === 'all') { v.z = 1; v.px = 0; v.py = 0; draw(); }
      else if (a === 'ix') { v.sel = null; draw(); }
      else if (a === 'now') { setNow(); syncTime(); draw(); }
      else if (a === 'play') { if (playT) { clearInterval(playT); playT = null; b.setAttribute('aria-pressed', 'false'); } else { b.setAttribute('aria-pressed', 'true'); playT = setInterval(() => { v.mins += 4; if (v.mins > 1800) v.mins = 1020; syncTime(); draw(); }, 50); } }
      else if (a === 'lay') { const p = el.querySelector('.dm-lay'); p.hidden = !p.hidden; b.setAttribute('aria-expanded', !p.hidden); }
      else if (a === 'open') { const k = b.dataset.k; close(); state.con = k; if (state.cul === 'astro' || TOOL_TABS.has(state.cul)) state.cul = 'science'; if (!hasLore(state.con, state.cul)) state.cul = 'science'; buildList(document.getElementById('q').value); render(); window.scrollTo({top: 0}); }
      else if (a === 'pt') { const k = b.dataset.k || ''; close(); PSKY.open(k); }
      else if (b.dataset.dmly) { const k = b.dataset.dmly; v[k] = !v[k]; b.setAttribute('aria-checked', v[k]); save(); draw(); }
      else if (b.dataset.dmcu) { v.cu = b.dataset.dmcu; el.querySelectorAll('[data-dmcu]').forEach(x => x.setAttribute('aria-pressed', x === b)); if (v.sel && v.sel.type === 'con' && !(D.cul[v.cu] || {})[v.sel.k]) v.sel = null; save(); draw(); }
    });
    el.querySelector('.dm-t').addEventListener('input', e => { v.mins = +e.target.value; syncTime(); req(); });
    el.querySelector('.dm-d').addEventListener('change', e => { const [y, m, d] = e.target.value.split('-').map(Number); if (y) { v.Y = y; v.M = m - 1; v.Dd = d; syncTime(); draw(); } });
    const q = el.querySelector('#dm-q'), ul = el.querySelector('.dm-sug');
    q.addEventListener('input', () => { const raw = q.value.trim(), lo = raw.toLowerCase(); if (!lo) { ul.hidden = true; return; }
      const r = SL.filter(x => (x.l || '').toLowerCase().includes(lo) || (x.a || '').includes(raw)).slice(0, 7);
      ul.innerHTML = r.map(x => `<li><button type="button" data-si="${SL.indexOf(x)}">${esc(ar() && x.a ? x.a : x.l)} <span>${esc(ar() ? x.l : (x.a || ''))}</span></button></li>`).join('') || `<li class="dm-none">${t().none}</li>`; ul.hidden = false; });
    q.addEventListener('keydown', e => { if (e.key === 'Enter') { const b = ul.querySelector('button'); if (b) b.click(); } if (e.key === 'Escape') ul.hidden = true; });
    ul.addEventListener('click', e => { const b = e.target.closest('[data-si]'); if (!b) return; const x = SL[+b.dataset.si];
      if (x.type === 'con' && x.cu !== v.cu) { v.cu = x.cu; el.querySelectorAll('[data-dmcu]').forEach(y => y.setAttribute('aria-pressed', y.dataset.dmcu === x.cu)); }
      v.sel = x.type === 'con' ? {type: 'con', k: x.k} : x.type === 'star' ? {type: 'star', i: x.i} : {type: 'body', k: x.k};
      ul.hidden = true; q.value = ''; q.blur(); draw(); const p = selPos(); if (p) flyTo(p[0], p[1], x.type === 'con' ? 2.2 : 3); });
  }
  function key(e) { if (e.key === 'Escape' && el && !el.querySelector('.dm-sug:not([hidden])')) close(); }
  let ro = null;
  function open() {
    if (el) return; back = document.activeElement; setNow();
    el = document.createElement('div'); el.className = 'dome'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', t().title);
    el.innerHTML = `<p class="dm-load">${t().load}</p>`; document.body.appendChild(el); document.documentElement.classList.add('dome-open');
    document.addEventListener('keydown', key);
    PSKY.data().then(d => {
      if (!el) return; D = d;
      if (!RA) { RA = new Float32Array(D.n); DEC = new Float32Array(D.n); for (let i = 0; i < D.n; i++) { RA[i] = (Math.atan2(D.Y[i], D.X[i]) / R + 360) % 360; DEC[i] = Math.asin(Math.max(-1, Math.min(1, D.Z[i]))) / R; } }
      el.innerHTML = html(); cv = el.querySelector('.dm-cv'); ctx = cv.getContext('2d'); SL = searchList(); bind(); syncTime();
      ro = new ResizeObserver(() => { clamp(); draw(); }); ro.observe(el); draw(); el.querySelector('[data-dm=x]').focus({preventScroll: true});
    }).catch(() => { if (el) el.innerHTML = `<div class="dm-fail"><p>${t().fail}</p><button type="button" class="dm-pri" data-dmf>${t().close}</button></div>`; const b = el && el.querySelector('[data-dmf]'); if (b) b.onclick = close; });
  }
  function close() {
    if (!el) return; if (playT) { clearInterval(playT); playT = null; } if (ro) { ro.disconnect(); ro = null; }
    el.remove(); el = null; cv = null; v.sel = null; v.z = 1; v.px = 0; v.py = 0; document.documentElement.classList.remove('dome-open'); document.removeEventListener('keydown', key);
    if (back && back.focus && back !== document.body) back.focus({preventScroll: true});
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dome]'); if (b) open(); });
  return {open, close, isOpen: () => !!el};
})();
