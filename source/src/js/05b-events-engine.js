/* ---------- Events engine: eclipses, Moon phases, planets and meteor showers, all calculated on the device ----------
   Higher precision than SKY (05-sky-engine.js), which stays for the charts: events need times to the minute.
   Sun and Moon: Meeus, Astronomical Algorithms (2nd ed.), ch. 25 and 47 (main terms).
   Planets: JPL "Approximate positions of the planets" (Standish), valid 1800-2050.
   Eclipses: shadow geometry from those positions; local circumstances by scanning minute by minute.
   Meteor showers: peak solar longitudes, ZHR and radiants from the IMO Working List of Visual Meteor Showers. */
const EPH = (() => {
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, AU = 149597870.7, RE = 6378.14, RM = 1737.4, RS = 696000;
  const DT = 69.2;   // ΔT = TT − UT in seconds, about 69 s in 2026-2028
  const norm = a => ((a % 360) + 360) % 360, sn = x => Math.sin(x * D2R), cs = x => Math.cos(x * D2R);
  const jdUT = t => t / 864e5 + 2440587.5, Tc = t => (jdUT(t) + DT / 86400 - 2451545) / 36525;
  const obl = T => 23.4392911 - 0.0130042 * T;
  // ---- Sun (apparent, ecliptic of date) ----
  function sunEcl(t) {
    const T = Tc(t), L0 = 280.46646 + 36000.76983 * T, M = 357.52911 + 35999.05029 * T, e = 0.016708634 - 0.000042037 * T;
    const C = (1.914602 - 0.004817 * T) * sn(M) + (0.019993 - 0.000101 * T) * sn(2 * M) + 0.000289 * sn(3 * M);
    const v = M + C, R = 1.000001018 * (1 - e * e) / (1 + e * cs(v)), Om = 125.04 - 1934.136 * T;
    return {lon: norm(L0 + C - 0.00569 - 0.00478 * sn(Om)), lat: 0, dist: R * AU, T};
  }
  // ---- Moon (Meeus ch. 47, main periodic terms) ----
  const ML = [[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],
    [2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],
    [2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],
    [1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],
    [2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],
    [4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],[2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],[2,-1,0,-2,596,0],
    [4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-1739],[2,1,0,-2,-399,0],[0,0,2,-2,-381,-4421],[1,1,1,0,351,0],[3,0,-2,0,-340,0],[4,0,-3,0,330,0],
    [2,-1,2,0,327,0],[0,2,1,0,-323,1165],[1,1,-1,0,299,0],[2,0,3,0,294,0],[2,0,-1,-2,0,8752]];
  const MB = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],
    [2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],
    [0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021],[4,0,-1,1,833]];
  function moonEcl(t) {
    const T = Tc(t);
    const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T, D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
    const M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T * T, Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T, F = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
    const A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.290 * T, A3 = 313.45 + 481266.484 * T, E = 1 - 0.002516 * T - 0.0000074 * T * T;
    let sl = 0, sr = 0, sb = 0;
    for (const [d, m, mp, f, l, r] of ML) { const a = d * D + m * M + mp * Mp + f * F, k = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1; sl += l * k * sn(a); sr += r * k * cs(a); }
    for (const [d, m, mp, f, b] of MB) { const a = d * D + m * M + mp * Mp + f * F, k = Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1; sb += b * k * sn(a); }
    sl += 3958 * sn(A1) + 1962 * sn(Lp - F) + 318 * sn(A2);
    sb += -2235 * sn(Lp) + 382 * sn(A3) + 175 * sn(A1 - F) + 175 * sn(A1 + F) + 127 * sn(Lp - Mp) - 115 * sn(Lp + Mp);
    const Om = 125.04452 - 1934.136261 * T, dpsi = -0.00478 * sn(Om);
    return {lon: norm(Lp + sl / 1e6 + dpsi), lat: sb / 1e6, dist: 385000.56 + sr / 1000, T};
  }
  // ---- planets (geocentric, ecliptic J2000 → shifted to date by precession in longitude) ----
  const EL = {
    mercury: [0.38709927,0.20563593,7.00497902,252.25032350,77.45779628,48.33076593,0.00000037,0.00001906,-0.00594749,149472.67411175,0.16047689,-0.12534081],
    venus: [0.72333566,0.00677672,3.39467605,181.97909950,131.60246718,76.67984255,0.00000390,-0.00004107,-0.00078890,58517.81538729,0.00268329,-0.27769418],
    earth: [1.00000261,0.01671123,-0.00001531,100.46457166,102.93768193,0,0.00000562,-0.00004392,-0.01294668,35999.37244981,0.32327364,0],
    mars: [1.52371034,0.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891,0.00001847,0.00007882,-0.00813131,19140.30268499,0.44441088,-0.29257343],
    jupiter: [5.20288700,0.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-0.00011607,-0.00013253,-0.00183714,3034.74612775,0.21252668,0.20469106],
    saturn: [9.53667594,0.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-0.00125060,-0.00050991,0.00193609,1222.49362201,-0.41897216,-0.28867794],
    uranus: [19.18916464,0.04725744,0.77263783,313.23810451,170.95427630,74.01692503,-0.00196176,-0.00004397,-0.00242939,428.48202785,0.40805281,0.04240589],
    neptune: [30.06992276,0.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,0.00026291,0.00005105,0.00035372,218.45945325,-0.32241464,-0.00508664]};
  function helio(p, T) {
    const e0 = EL[p], a = e0[0] + e0[6] * T, e = e0[1] + e0[7] * T, I = (e0[2] + e0[8] * T) * D2R, L = e0[3] + e0[9] * T, w = e0[4] + e0[10] * T, O = e0[5] + e0[11] * T;
    const om = (w - O) * D2R, Om = O * D2R; let M = norm(L - w); if (M > 180) M -= 360; M *= D2R;
    let Ea = M + e * Math.sin(M); for (let i = 0; i < 10; i++) Ea -= (Ea - e * Math.sin(Ea) - M) / (1 - e * Math.cos(Ea));
    const x1 = a * (Math.cos(Ea) - e), y1 = a * Math.sqrt(1 - e * e) * Math.sin(Ea);
    const co = Math.cos(om), so = Math.sin(om), cO = Math.cos(Om), sO = Math.sin(Om), cI = Math.cos(I), sI = Math.sin(I);
    return [(co * cO - so * sO * cI) * x1 + (-so * cO - co * sO * cI) * y1, (co * sO + so * cO * cI) * x1 + (-so * sO + co * cO * cI) * y1, so * sI * x1 + co * sI * y1];
  }
  function planetEcl(p, t) {
    const T = Tc(t), Ea = helio('earth', T); let P = helio(p, T), g = [P[0] - Ea[0], P[1] - Ea[1], P[2] - Ea[2]];
    const tau = Math.hypot(...g) * 0.0057755183;   // light time in days
    P = helio(p, T - tau / 36525); g = [P[0] - Ea[0], P[1] - Ea[1], P[2] - Ea[2]];
    const d = Math.hypot(...g), r = Math.hypot(...P), R = Math.hypot(...Ea);
    const lon = norm(Math.atan2(g[1], g[0]) * R2D + 1.3969713 * T), lat = Math.asin(g[2] / d) * R2D;   // J2000 → equinox of date
    const i = Math.acos(Math.max(-1, Math.min(1, (r * r + d * d - R * R) / (2 * r * d)))) * R2D, l5 = 5 * Math.log10(r * d);
    const mag = {mercury: -0.42 + l5 + 0.038 * i - 0.000273 * i * i + 0.000002 * i ** 3, venus: -4.40 + l5 + 0.0009 * i + 0.000239 * i * i - 0.00000065 * i ** 3,
      mars: -1.52 + l5 + 0.016 * i, jupiter: -9.40 + l5 + 0.005 * i, saturn: -8.88 + l5, uranus: -7.19 + l5, neptune: -6.87 + l5}[p];
    return {lon, lat, dist: d * AU, mag, T};
  }
  // ---- coordinates ----
  function eclEq(lon, lat, T) {
    const e = obl(T) * D2R, l = lon * D2R, b = lat * D2R;
    const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
    return {ra: norm(ra * R2D), dec: dec * R2D};
  }
  const gmst = t => norm(280.46061837 + 360.98564736629 * (jdUT(t) - 2451545));
  function altaz(ra, dec, t, lat, lon) {
    const H = (gmst(t) + lon - ra) * D2R, d = dec * D2R, f = lat * D2R;
    const alt = Math.asin(Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H));
    const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(f) - Math.cos(d) * Math.sin(f) * Math.cos(H));
    return {alt: alt * R2D, az: norm(az * R2D)};
  }
  // topocentric place of a body at distance dist (km): Meeus ch. 40
  function topo(ra, dec, dist, t, lat, lon) {
    const u = Math.atan(0.99664719 * Math.tan(lat * D2R)), rs = 0.99664719 * Math.sin(u), rc = Math.cos(u);
    const sp = RE / dist, H = (gmst(t) + lon - ra) * D2R, d = dec * D2R;
    const dra = Math.atan2(-rc * sp * Math.sin(H), Math.cos(d) - rc * sp * Math.cos(H));
    const dec2 = Math.atan2((Math.sin(d) - rs * sp) * Math.cos(dra), Math.cos(d) - rc * sp * Math.cos(H));
    const x = Math.cos(d) * Math.cos(ra * D2R) * dist - rc * RE * Math.cos((gmst(t) + lon) * D2R), y = Math.cos(d) * Math.sin(ra * D2R) * dist - rc * RE * Math.sin((gmst(t) + lon) * D2R), z = Math.sin(d) * dist - rs * RE;
    return {ra: norm(ra + dra * R2D), dec: dec2 * R2D, dist: Math.hypot(x, y, z)};
  }
  function sep(r1, d1, r2, d2) { const c = sn(d1) * sn(d2) + cs(d1) * cs(d2) * cs(r1 - r2); return Math.acos(Math.max(-1, Math.min(1, c))) * R2D; }
  const vec = b => [b.dist * cs(b.lat) * cs(b.lon), b.dist * cs(b.lat) * sn(b.lon), b.dist * sn(b.lat)];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = v => Math.hypot(...v);
  const sunEq = t => { const s = sunEcl(t); return {...eclEq(s.lon, 0, s.T), dist: s.dist}; };
  const moonEq = t => { const m = moonEcl(t); return {...eclEq(m.lon, m.lat, m.T), dist: m.dist}; };
  const planetEq = (p, t) => { const q = planetEcl(p, t); return {...eclEq(q.lon, q.lat, q.T), dist: q.dist, mag: q.mag}; };
  // Moon's elongation from the Sun in longitude (0 new, 180 full) and illuminated fraction
  const elong = t => norm(moonEcl(t).lon - sunEcl(t).lon);
  const illum = t => { const m = moonEcl(t), s = sunEcl(t), c = cs(m.lat) * cs(m.lon - s.lon), psi = Math.acos(c), i = Math.atan2(s.dist * Math.sin(psi), m.dist - s.dist * c); return (1 + Math.cos(i)) / 2; };
  // root finder for a function that increases through a target, by bisection
  function bisect(f, lo, hi, n = 40) { for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } return (lo + hi) / 2; }
  const wrap = a => { a = norm(a); return a > 180 ? a - 360 : a; };
  // ---- Moon phases ----
  function phases(t0, t1) {
    const out = [], step = 12 * 36e5;
    for (let t = t0; t < t1; t += step) {
      const e0 = elong(t), e1 = elong(t + step);
      for (let k = 0; k < 4; k++) { const a = 90 * k, f = x => wrap(elong(x) - a); if (wrap(e0 - a) < 0 && wrap(e1 - a) >= 0) out.push({k, t: bisect(f, t, t + step)}); }
    }
    return out;
  }
  // ---- eclipses from shadow geometry ----
  function solarGeom(t) {   // distance of the shadow axis from Earth's centre, and umbra/penumbra radii there (km)
    const S = vec(sunEcl(t)), M = vec(moonEcl(t)), SM = [M[0] - S[0], M[1] - S[1], M[2] - S[2]], L = len(SM), u = SM.map(x => x / L);
    const zc = -(M[0] * u[0] + M[1] * u[1] + M[2] * u[2]);   // distance along the axis from the Moon to the point nearest Earth's centre
    const P = [M[0] + u[0] * zc, M[1] + u[1] * zc, M[2] + u[2] * zc], d = len(P);
    const umb = RM - zc * (RS - RM) / L, pen = RM + zc * (RS + RM) / L;
    return {d, umb, pen, gamma: d / RE};
  }
  function lunarGeom(t) {   // Moon's distance from the axis of Earth's shadow, and the shadow radii at the Moon (km), with the usual 2% enlargement
    const S = vec(sunEcl(t)), M = vec(moonEcl(t)), Ls = len(S), u = S.map(x => -x / Ls);
    const z = M[0] * u[0] + M[1] * u[1] + M[2] * u[2], d = len([M[0] - u[0] * z, M[1] - u[1] * z, M[2] - u[2] * z]);
    const umb = 1.02 * (RE - z * (RS - RE) / Ls), pen = 1.02 * (RE + z * (RS + RE) / Ls);
    return {d, umb, pen};
  }
  function minimize(f, a, b, n = 60) { let lo = a, hi = b; for (let i = 0; i < n; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (f(m1) < f(m2)) hi = m2; else lo = m1; } return (lo + hi) / 2; }
  function eclipses(t0, t1) {
    const out = [], ph = phases(t0 - 3 * 864e5, t1);
    for (const p of ph) {
      if (p.k !== 0 && p.k !== 2) continue;
      const m = moonEcl(p.t); if (Math.abs(m.lat) > 1.6) continue;
      if (p.k === 0) {
        const tm = minimize(x => solarGeom(x).d, p.t - 4 * 36e5, p.t + 4 * 36e5), g = solarGeom(tm);
        if (g.d > RE + g.pen) continue;
        let type = 'partial', mag;
        if (g.d < RE * 0.9972) type = g.umb > 0 ? 'total' : 'annular';
        // hybrid: the umbra reaches the surface only near the middle of the path
        if (type === 'annular' && g.umb > -RE * Math.sqrt(Math.max(0, 1 - (g.d / RE) ** 2)) * (RS - RM) / AU) type = 'hybrid';
        if (type === 'partial') mag = (RE + g.pen - g.d) / (g.pen - g.umb);
        if (tm >= t0 && tm < t1) out.push({kind: 'solar', type, t: tm, gamma: +(g.gamma * (m.lat < 0 ? -1 : 1)).toFixed(3), mag: mag && +mag.toFixed(3)});
      } else {
        const tm = minimize(x => lunarGeom(x).d, p.t - 4 * 36e5, p.t + 4 * 36e5), g = lunarGeom(tm);
        const pm = (g.pen + RM - g.d) / (2 * RM), um = (g.umb + RM - g.d) / (2 * RM);
        if (pm <= 0) continue;
        const type = um >= 1 ? 'total' : um > 0 ? 'partial' : 'penumbral';
        // contacts: P1/P4 penumbra, U1/U4 umbra, U2/U3 totality
        const cross = (lim, side) => { const f = x => { const q = lunarGeom(x); return q.d - lim(q); }; let a = tm, b = tm + side * 5 * 36e5; return f(tm) < 0 ? bisect(f, a, b) : null; };
        const c = {P1: cross(q => q.pen + RM, -1), P4: cross(q => q.pen + RM, 1), U1: um > 0 ? cross(q => q.umb + RM, -1) : null, U4: um > 0 ? cross(q => q.umb + RM, 1) : null,
          U2: um >= 1 ? cross(q => q.umb - RM, -1) : null, U3: um >= 1 ? cross(q => q.umb - RM, 1) : null};
        if (tm >= t0 && tm < t1) out.push({kind: 'lunar', type, t: tm, umag: +um.toFixed(3), pmag: +pm.toFixed(3), c});
      }
    }
    return out;
  }
  // local circumstances of a solar eclipse: scan the topocentric Sun-Moon separation minute by minute
  function solarLocal(tMax, lat, lon) {
    let best = null, start = null, end = null;
    for (let t = tMax - 4 * 36e5; t <= tMax + 4 * 36e5; t += 60e3) {
      const s = sunEq(t), m = moonEq(t), mt = topo(m.ra, m.dec, m.dist, t, lat, lon), sa = altaz(s.ra, s.dec, t, lat, lon).alt;
      const rs = Math.asin(RS / s.dist) * R2D, rm = Math.asin(RM / mt.dist) * R2D, d = sep(s.ra, s.dec, mt.ra, mt.dec);
      const on = d < rs + rm && sa > -0.83;
      if (on) { if (start === null) start = t; end = t; const mag = (rs + rm - d) / (2 * rs); if (!best || mag > best.mag) best = {t, mag, d, rs, rm, alt: sa, az: altaz(s.ra, s.dec, t, lat, lon).az}; }
    }
    if (!best) return {vis: 'none'};
    let vis = 'partial';
    if (best.rm > best.rs && best.d < best.rm - best.rs) vis = 'total'; else if (best.rm < best.rs && best.d < best.rs - best.rm) vis = 'annular';
    // fraction of the Sun's disc covered (obscuration)
    // how long the total or annular phase lasts here, to the nearest 2 seconds
    let dur = 0;
    if (vis !== 'partial') for (let t = best.t - 8 * 60e3; t <= best.t + 8 * 60e3; t += 2e3) {
      const s = sunEq(t), m = moonEq(t), mt = topo(m.ra, m.dec, m.dist, t, lat, lon), rs = Math.asin(RS / s.dist) * R2D, rm = Math.asin(RM / mt.dist) * R2D, d = sep(s.ra, s.dec, mt.ra, mt.dec);
      if (d < Math.abs(rm - rs)) dur += 2;
    }
    const r = best.rm / best.rs, dd = best.d / best.rs; let obs;
    if (dd <= Math.abs(1 - r)) obs = r >= 1 ? 1 : r * r;
    else { const a = Math.acos((dd * dd + 1 - r * r) / (2 * dd)), b = Math.acos((dd * dd + r * r - 1) / (2 * dd * r)); obs = (a + r * r * b - 0.5 * Math.sqrt(Math.max(0, (-dd + 1 + r) * (dd + 1 - r) * (dd - 1 + r) * (dd + 1 + r)))) / Math.PI; }
    return {vis, start, end, max: best.t, mag: best.mag, obs, alt: best.alt, az: best.az, dur};
  }
  function lunarLocal(e, lat, lon) {
    const altAt = t => { if (!t) return null; const m = moonEq(t); return altaz(m.ra, m.dec, t, lat, lon).alt; };
    const a = {}; for (const k in e.c) a[k] = altAt(e.c[k]); a.max = altAt(e.t);
    const up = x => x !== null && x > 0;
    let vis = 'none';
    if (up(a.max)) vis = e.type; else if ([a.P1, a.P4, a.U1, a.U4].some(up)) vis = e.type + '-part';   // only part of it, at moonrise or moonset
    return {vis, alt: a};
  }
  // ---- planets: oppositions, conjunctions, greatest elongations, transits ----
  const PL = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  function planetEvents(t0, t1) {
    const out = [], day = 864e5;
    for (const p of ['mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
      const f = t => wrap(planetEcl(p, t).lon - sunEcl(t).lon - 180);
      for (let t = t0; t < t1; t += 2 * day) if (f(t) > 0 && f(t + 2 * day) <= 0 && Math.abs(f(t)) < 20) { const to = bisect(f, t, t + 2 * day); const q = planetEcl(p, to); out.push({kind: 'opposition', planet: p, t: to, mag: +q.mag.toFixed(1), lon: q.lon, distAU: +(q.dist / AU).toFixed(3)}); }
    }
    for (const p of ['mercury', 'venus']) {
      const el = t => { const q = planetEcl(p, t), s = sunEcl(t); return {e: sep(q.lon, q.lat, s.lon, 0), east: wrap(q.lon - s.lon) > 0}; };
      for (let t = t0; t < t1; t += day) {
        const a = el(t - day).e, b = el(t).e, c = el(t + day).e;
        if (b > a && b >= c && b > 15) { const to = minimize(x => -el(x).e, t - day, t + day), q = el(to); out.push({kind: 'elongation', planet: p, t: to, deg: +q.e.toFixed(1), east: q.east, mag: +planetEcl(p, to).mag.toFixed(1), lon: planetEcl(p, to).lon}); }
        // transit across the Sun at inferior conjunction
        const s0 = sep(planetEcl(p, t).lon, planetEcl(p, t).lat, sunEcl(t).lon, 0);
        if (s0 < 1.2 && wrap(planetEcl(p, t).lon - sunEcl(t).lon) * wrap(planetEcl(p, t + day).lon - sunEcl(t + day).lon) <= 0 && planetEcl(p, t).dist < sunEcl(t).dist) {
          const tm = minimize(x => { const q = planetEcl(p, x), s = sunEcl(x); return sep(q.lon, q.lat, s.lon, 0); }, t - day, t + 2 * day), q = planetEcl(p, tm), s = sunEcl(tm);
          const d = sep(q.lon, q.lat, s.lon, 0), rs = Math.asin(RS / s.dist) * R2D;
          if (d < rs) out.push({kind: 'transit', planet: p, t: tm, sepArcmin: +(d * 60).toFixed(1)});
        }
      }
    }
    // planet–planet conjunctions closer than 2°, both at least 15° from the Sun
    for (let i = 0; i < PL.length; i++) for (let j = i + 1; j < PL.length; j++) {
      const a = PL[i], b = PL[j], f = t => { const p = planetEcl(a, t), q = planetEcl(b, t); return sep(p.lon, p.lat, q.lon, q.lat); };
      let prev = f(t0 - day), cur = f(t0);
      for (let t = t0; t < t1; t += day) {
        const nxt = f(t + day);
        if (cur <= prev && cur < nxt && cur < 2) {
          const tm = minimize(f, t - day, t + day), d = f(tm), s = sunEcl(tm), pa = planetEcl(a, tm), pb = planetEcl(b, tm);
          const el = sep(pa.lon, pa.lat, s.lon, 0);
          if (el > 15) out.push({kind: 'conjunction', planets: [a, b], t: tm, sep: +d.toFixed(2), mags: [+pa.mag.toFixed(1), +pb.mag.toFixed(1)], elong: +el.toFixed(0), east: wrap(pa.lon - s.lon) > 0, lon: pa.lon});
        }
        prev = cur; cur = nxt;
      }
    }
    return out;
  }
  // Moon close to a bright planet or star (geocentric under 2.5°): possible occultations, checked later for a place
  const STARS = {Aldebaran: [68.98, 16.51, 0.87], Regulus: [152.09, 11.97, 1.36], Spica: [201.30, -11.16, 0.97], Antares: [247.35, -26.43, 1.06], Pleiades: [56.75, 24.12, 1.6]};
  function moonApproaches(t0, t1) {
    const out = [], hr = 36e5;
    const bodies = [...['venus', 'mars', 'jupiter', 'saturn', 'mercury'].map(p => ({name: p, planet: true, eq: t => planetEq(p, t)})),
      ...Object.entries(STARS).map(([n, [ra, dec, mag]]) => ({name: n, star: true, eq: t => { const T = Tc(t); return {ra: ra + 1.3969713 * T * 0.92, dec: dec + 0.0056 * T * 100 * 0, mag}; }}))];
    for (const b of bodies) {
      const f = t => { const m = moonEq(t), q = b.eq(t); return sep(m.ra, m.dec, q.ra, q.dec); };
      for (let t = t0; t < t1; t += 6 * hr) {
        const a = f(t), c = f(t + 6 * hr), mid = f(t + 3 * hr);
        if (mid < a && mid < c && mid < 2.5) { const tm = minimize(f, t, t + 6 * hr), q = b.eq(tm), s = sunEq(tm); out.push({kind: 'moon', body: b.name, planet: !!b.planet, t: tm, sep: +f(tm).toFixed(2), mag: q.mag !== undefined ? +(+q.mag).toFixed(1) : null, elong: +sep(q.ra, q.dec, s.ra, s.dec).toFixed(0)}); }
      }
    }
    return out;
  }
  // seen from a place: the closest topocentric approach within ±5 h, and whether the Moon covers it
  function moonLocal(ev, lat, lon) {
    const b = ev.planet ? (t => planetEq(ev.body, t)) : (t => { const [ra, dec] = STARS[ev.body]; return {ra: ra + 1.3969713 * Tc(t) * 0.92, dec}; });
    let best = null;
    for (let t = ev.t - 5 * 36e5; t <= ev.t + 5 * 36e5; t += 120e3) {
      const m = moonEq(t), mt = topo(m.ra, m.dec, m.dist, t, lat, lon), q = b(t), d = sep(mt.ra, mt.dec, q.ra, q.dec), r = Math.asin(RM / mt.dist) * R2D;
      if (!best || d < best.d) best = {t, d, r, alt: altaz(mt.ra, mt.dec, t, lat, lon).alt, sunAlt: altaz(sunEq(t).ra, sunEq(t).dec, t, lat, lon).alt, az: altaz(mt.ra, mt.dec, t, lat, lon).az};
    }
    return {...best, occult: best.d < best.r, sepDeg: best.d};
  }
  // ---- supermoons: full Moons closer than 360,000 km ----
  function supermoons(t0, t1) {
    return phases(t0, t1).filter(p => p.k === 2).map(p => ({t: p.t, km: Math.round(moonEcl(p.t).dist)})).filter(x => x.km < 360000).map(x => ({kind: 'supermoon', ...x}));
  }
  // ---- meteor showers (IMO Working List): peak solar longitude, ZHR, radiant RA/Dec, speed km/s ----
  const SHOWERS = [
    {id: 'QUA', en: 'Quadrantids', ar: 'الربعيات', ls: 283.15, zhr: 120, ra: 230, dec: 49, v: 41, con: 'Boötes', conAr: 'العوّاء', parent: '2003 EH1'},
    {id: 'LYR', en: 'Lyrids', ar: 'الشلياقيات', ls: 32.32, zhr: 18, ra: 271, dec: 34, v: 49, con: 'Lyra', conAr: 'السلياق', parent: 'C/1861 G1 (Thatcher)'},
    {id: 'ETA', en: 'Eta Aquariids', ar: 'إيتا الدلويات', ls: 45.5, zhr: 50, ra: 338, dec: -1, v: 66, con: 'Aquarius', conAr: 'الدلو', parent: '1P/Halley'},
    {id: 'SDA', en: 'Southern Delta Aquariids', ar: 'دلتا الدلويات الجنوبية', ls: 127, zhr: 25, ra: 340, dec: -16.4, v: 41, con: 'Aquarius', conAr: 'الدلو', parent: '96P/Machholz?'},
    {id: 'PER', en: 'Perseids', ar: 'البرشاويات', ls: 140.0, zhr: 100, ra: 48, dec: 58, v: 59, con: 'Perseus', conAr: 'حامل رأس الغول', parent: '109P/Swift-Tuttle'},
    {id: 'DRA', en: 'Draconids', ar: 'التنينيات', ls: 195.4, zhr: 10, ra: 262, dec: 54, v: 20, con: 'Draco', conAr: 'التنين', parent: '21P/Giacobini-Zinner'},
    {id: 'ORI', en: 'Orionids', ar: 'الجباريات', ls: 208, zhr: 20, ra: 95, dec: 15.5, v: 66, con: 'Orion', conAr: 'الجبار', parent: '1P/Halley'},
    {id: 'LEO', en: 'Leonids', ar: 'الأسديات', ls: 235.27, zhr: 15, ra: 152, dec: 22, v: 71, con: 'Leo', conAr: 'الأسد', parent: '55P/Tempel-Tuttle'},
    {id: 'GEM', en: 'Geminids', ar: 'التوأميات', ls: 262.2, zhr: 150, ra: 112, dec: 33, v: 35, con: 'Gemini', conAr: 'التوأمان', parent: '(3200) Phaethon'},
    {id: 'URS', en: 'Ursids', ar: 'الدب الأصغريات', ls: 270.7, zhr: 10, ra: 217, dec: 76, v: 33, con: 'Ursa Minor', conAr: 'الدب الأصغر', parent: '8P/Tuttle'}];
  function solarLonTime(target, near) {   // time when the Sun's ecliptic longitude (J2000) reaches target, searching ±40 days around near
    const f = t => wrap(sunEcl(t).lon - 1.3969713 * sunEcl(t).T - target);
    let lo = near - 40 * 864e5, hi = near + 40 * 864e5;
    for (let t = lo; t < hi; t += 864e5) if (f(t) < 0 && f(t + 864e5) >= 0) return bisect(f, t, t + 864e5);
    return null;
  }
  function showers(t0, t1) {
    const out = [], y0 = new Date(t0).getUTCFullYear(), y1 = new Date(t1).getUTCFullYear();
    for (let y = y0 - 1; y <= y1; y++) for (const s of SHOWERS) {
      const approx = Date.UTC(y, 2, 20) + (s.ls / 360) * 365.2422 * 864e5, t = solarLonTime(s.ls, approx);
      if (t && t >= t0 && t < t1 && !out.some(o => o.id === s.id && Math.abs(o.t - t) < 30 * 864e5)) out.push({kind: 'shower', ...s, t, moon: +illum(t).toFixed(2)});
    }
    return out;
  }
  // best hours for a shower at a place: the darkest hours when the radiant is highest
  function showerLocal(s, lat, lon) {
    let best = null; const hrs = [];
    for (let t = s.t - 18 * 36e5; t <= s.t + 18 * 36e5; t += 30 * 60e3) {
      const sun = sunEq(t), sa = altaz(sun.ra, sun.dec, t, lat, lon).alt, ra = altaz(s.ra, s.dec, t, lat, lon).alt;
      const m = moonEq(t), ma = altaz(m.ra, m.dec, t, lat, lon).alt;
      if (sa < -12 && ra > 0) { const rate = s.zhr * Math.sin(ra * D2R); hrs.push({t, ra, ma, rate}); if (!best || rate > best.rate) best = {t, ra, ma, rate}; }
    }
    return {best, hrs, radiantNeverUp: !best};
  }
  // ---- sun and moon rise/set, twilight, for Tonight ----
  function crossings(eqf, h, t0, lat, lon) {   // times when altitude crosses h within 24 h from t0
    const out = []; let prev = altaz(...(o => [o.ra, o.dec])(eqf(t0)), t0, lat, lon).alt - h;
    for (let t = t0 + 10 * 60e3; t <= t0 + 864e5; t += 10 * 60e3) {
      const o = eqf(t), a = altaz(o.ra, o.dec, t, lat, lon).alt - h;
      if (prev * a <= 0 && prev !== a) out.push({t: bisect(x => { const q = eqf(x); return altaz(q.ra, q.dec, x, lat, lon).alt - h; }, t - 10 * 60e3, t, 25), up: a > prev});
      prev = a;
    }
    return out;
  }
  const ZOD = [[28.69, 'Pisces'], [53.42, 'Aries'], [90.14, 'Taurus'], [117.99, 'Gemini'], [138.02, 'Cancer'], [173.86, 'Leo'], [217.81, 'Virgo'], [241.02, 'Libra'], [247.66, 'Scorpius'], [266.26, 'Ophiuchus'], [299.66, 'Sagittarius'], [327.56, 'Capricornus'], [351.57, 'Aquarius'], [360, 'Pisces']];
  const zodiac = lonDate => { const l = norm(lonDate - 1.3969713 * ((Date.now() / 864e5 + 2440587.5 - 2451545) / 36525)); return ZOD.find(([b]) => l < b)[1]; };
  return {sunEq, moonEq, planetEq, sunEcl, moonEcl, planetEcl, altaz, topo, sep, phases, illum, elong, eclipses, solarLocal, lunarLocal, planetEvents, moonApproaches, moonLocal,
    supermoons, showers, showerLocal, crossings, zodiac, SHOWERS, PL, norm};
})();
if (typeof module !== 'undefined') module.exports = EPH;
