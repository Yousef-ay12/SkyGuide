/* ---------- The International Space Station: where it is, and when it can be seen ----------
   Its orbit comes as a two-line element set (TLE) from CelesTrak (celestrak.org), downloaded by the browser
   like the weather, at most every few hours, and kept on the device so it also works offline.
   Nothing about the visitor is sent. Positions use SGP4, the model the TLEs are made for
   (Hoots and Roehrich, Spacetrack Report No. 3, 1980, with the corrections in Vallado and others, 2006).
   Only the near-Earth part of SGP4 is here: the ISS goes round the Earth in about 92 minutes. */
const ISS = (() => {
  const R = Math.PI / 180, TAU = 2 * Math.PI;
  // WGS-72, the constants the TLEs are made with
  const RE = 6378.135, MU = 398600.8, XKE = 60 / Math.sqrt(RE * RE * RE / MU), J2 = 0.001082616, J3 = -0.00000253881, J4 = -0.00000165597, J3OJ2 = J3 / J2;
  const SRC = ['https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE', 'https://api.wheretheiss.at/v1/satellites/25544/tles?format=text'];
  const KEY = 'osms-iss-tle', FRESH = 6 * 36e5, STALE = 14 * 864e5;   // look again after 6 hours; after 14 days the orbit is too old to trust

  // ---- reading a TLE ----
  const num = s => parseFloat(s.trim() || '0');
  const expo = s => { s = s.trim(); if (!s) return 0; const m = s.match(/^([+-]?)(\d+)([+-]\d)$/); return m ? (m[1] === '-' ? -1 : 1) * parseFloat('0.' + m[2]) * Math.pow(10, +m[3]) : parseFloat(s); };
  function parse(l1, l2) {
    if (!l1 || !l2 || l1[0] !== '1' || l2[0] !== '2') return null;
    const yy = +l1.slice(18, 20), day = num(l1.slice(20, 32)), year = yy < 57 ? 2000 + yy : 1900 + yy;
    const epoch = Date.UTC(year, 0, 1) + (day - 1) * 864e5;
    const xpdotp = 1440 / TAU;
    const o = {epoch, ndot: num(l1.slice(33, 43)) / (xpdotp * 1440), bstar: expo(l1.slice(53, 61)),
      inclo: num(l2.slice(8, 16)) * R, nodeo: num(l2.slice(17, 25)) * R, ecco: parseFloat('0.' + l2.slice(26, 33).trim()),
      argpo: num(l2.slice(34, 42)) * R, mo: num(l2.slice(43, 51)) * R, no: num(l2.slice(52, 63)) / xpdotp};
    return [o.inclo, o.ecco, o.no].every(isFinite) && o.no > 0 ? init(o) : null;
  }

  // ---- SGP4: set up the orbit once ----
  function init(s) {
    const {ecco, inclo, bstar} = s, cosio = Math.cos(inclo), sinio = Math.sin(inclo), cosio2 = cosio * cosio;
    const omeosq = 1 - ecco * ecco, rteosq = Math.sqrt(omeosq);
    // recover the "un-Kozai'd" mean motion
    const ak = Math.pow(XKE / s.no, 2 / 3), d1 = 0.75 * J2 * (3 * cosio2 - 1) / (rteosq * omeosq);
    let del = d1 / (ak * ak); const adel = ak * (1 - del * del - del * (1 / 3 + 134 * del * del / 81)); del = d1 / (adel * adel);
    const no = s.no / (1 + del), ao = Math.pow(XKE / no, 2 / 3), po = ao * omeosq, con42 = 1 - 5 * cosio2, con41 = -con42 - 2 * cosio2;
    const posq = po * po, rp = ao * (1 - ecco);
    let isimp = rp < 220 / RE + 1;
    let sfour = 78 / RE + 1, qzms24 = Math.pow((120 - 78) / RE, 4); const perige = (rp - 1) * RE;
    if (perige < 156) { sfour = perige < 98 ? 20 : perige - 78; qzms24 = Math.pow((120 - sfour) / RE, 4); sfour = sfour / RE + 1; }
    const pinvsq = 1 / posq, tsi = 1 / (ao - sfour), eta = ao * ecco * tsi, etasq = eta * eta, eeta = ecco * eta, psisq = Math.abs(1 - etasq);
    const coef = qzms24 * Math.pow(tsi, 4), coef1 = coef / Math.pow(psisq, 3.5);
    const cc2 = coef1 * no * (ao * (1 + 1.5 * etasq + eeta * (4 + etasq)) + 0.375 * J2 * tsi / psisq * con41 * (8 + 3 * etasq * (8 + etasq)));
    const cc1 = bstar * cc2, cc3 = ecco > 1e-4 ? -2 * coef * tsi * J3OJ2 * no * sinio / ecco : 0, x1mth2 = 1 - cosio2;
    const cc4 = 2 * no * coef1 * ao * omeosq * (eta * (2 + 0.5 * etasq) + ecco * (0.5 + 2 * etasq) - J2 * tsi / (ao * psisq) * (-3 * con41 * (1 - 2 * eeta + etasq * (1.5 - 0.5 * eeta)) + 0.75 * x1mth2 * (2 * etasq - eeta * (1 + etasq)) * Math.cos(2 * s.argpo)));
    const cc5 = 2 * coef1 * ao * omeosq * (1 + 2.75 * (etasq + eeta) + eeta * etasq);
    const cosio4 = cosio2 * cosio2, temp1 = 1.5 * J2 * pinvsq * no, temp2 = 0.5 * temp1 * J2 * pinvsq, temp3 = -0.46875 * J4 * pinvsq * pinvsq * no;
    const mdot = no + 0.5 * temp1 * rteosq * con41 + 0.0625 * temp2 * rteosq * (13 - 78 * cosio2 + 137 * cosio4);
    const argpdot = -0.5 * temp1 * con42 + 0.0625 * temp2 * (7 - 114 * cosio2 + 395 * cosio4) + temp3 * (3 - 36 * cosio2 + 49 * cosio4);
    const xhdot1 = -temp1 * cosio, nodedot = xhdot1 + (0.5 * temp2 * (4 - 19 * cosio2) + 2 * temp3 * (3 - 7 * cosio2)) * cosio;
    const o = {...s, no, ao, con41, x1mth2, x7thm1: 7 * cosio2 - 1, isimp, eta, cc1, cc4, cc5, mdot, argpdot, nodedot,
      omgcof: bstar * cc3 * Math.cos(s.argpo), xmcof: ecco > 1e-4 ? -2 / 3 * coef * bstar / eeta : 0, nodecf: 3.5 * omeosq * xhdot1 * cc1, t2cof: 1.5 * cc1,
      xlcof: -0.25 * J3OJ2 * sinio * (3 + 5 * cosio) / (Math.abs(cosio + 1) > 1.5e-12 ? 1 + cosio : 1.5e-12), aycof: -0.5 * J3OJ2 * sinio,
      delmo: Math.pow(1 + eta * Math.cos(s.mo), 3), sinmao: Math.sin(s.mo)};
    if (!isimp) {
      const cc1sq = cc1 * cc1, d2 = 4 * ao * tsi * cc1sq, tmp = d2 * tsi * cc1 / 3, d3 = (17 * ao + sfour) * tmp, d4 = 0.5 * tmp * ao * tsi * (221 * ao + 31 * sfour) * cc1;
      Object.assign(o, {d2, d3, d4, t3cof: d2 + 2 * cc1sq, t4cof: 0.25 * (3 * d3 + cc1 * (12 * d2 + 10 * cc1sq)), t5cof: 0.2 * (3 * d4 + 12 * cc1 * d3 + 6 * d2 * d2 + 15 * cc1sq * (2 * d2 + cc1sq))});
    }
    return o;
  }

  // ---- SGP4: position (km) and velocity (km/s) in the TEME frame, t minutes after the epoch ----
  function prop(s, t) {
    const xmdf = s.mo + s.mdot * t, argpdf = s.argpo + s.argpdot * t, nodedf = s.nodeo + s.nodedot * t, t2 = t * t;
    let argpm = argpdf, mm = xmdf, nodem = nodedf + s.nodecf * t2, tempa = 1 - s.cc1 * t, tempe = s.bstar * s.cc4 * t, templ = s.t2cof * t2;
    if (!s.isimp) {
      const delomg = s.omgcof * t, delm = s.xmcof * (Math.pow(1 + s.eta * Math.cos(xmdf), 3) - s.delmo), tmp = delomg + delm, t3 = t2 * t, t4 = t3 * t;
      mm = xmdf + tmp; argpm = argpdf - tmp;
      tempa -= s.d2 * t2 + s.d3 * t3 + s.d4 * t4; tempe += s.bstar * s.cc5 * (Math.sin(mm) - s.sinmao); templ += s.t3cof * t3 + t4 * (s.t4cof + t * s.t5cof);
    }
    const am = Math.pow(XKE / s.no, 2 / 3) * tempa * tempa, nm = XKE / Math.pow(am, 1.5);
    let em = s.ecco - tempe; if (em < 1e-6) em = 1e-6;
    mm += s.no * templ;
    const mod = x => ((x % TAU) + TAU) % TAU;
    let xlm = mod(mm + argpm + nodem); nodem = mod(nodem); argpm = mod(argpm); mm = mod(xlm - argpm - nodem);
    const sinip = Math.sin(s.inclo), cosip = Math.cos(s.inclo);
    // long-period terms
    const axnl = em * Math.cos(argpm), tmp0 = 1 / (am * (1 - em * em)), aynl = em * Math.sin(argpm) + tmp0 * s.aycof;
    const xl = mm + argpm + nodem + tmp0 * s.xlcof * axnl;
    // Kepler's equation
    const u = mod(xl - nodem); let eo1 = u, sineo1 = 0, coseo1 = 1;
    for (let k = 0; k < 10; k++) {
      sineo1 = Math.sin(eo1); coseo1 = Math.cos(eo1);
      let d = (u - aynl * coseo1 + axnl * sineo1 - eo1) / (1 - coseo1 * axnl - sineo1 * aynl);
      if (Math.abs(d) >= 0.95) d = d > 0 ? 0.95 : -0.95; eo1 += d; if (Math.abs(d) < 1e-12) break;
    }
    // short-period terms
    const ecose = axnl * coseo1 + aynl * sineo1, esine = axnl * sineo1 - aynl * coseo1, el2 = axnl * axnl + aynl * aynl, pl = am * (1 - el2);
    if (pl < 0) return null;
    const rl = am * (1 - ecose), rdotl = Math.sqrt(am) * esine / rl, rvdotl = Math.sqrt(pl) / rl, betal = Math.sqrt(1 - el2), tb = esine / (1 + betal);
    const sinu = am / rl * (sineo1 - aynl - axnl * tb), cosu = am / rl * (coseo1 - axnl + aynl * tb);
    let su = Math.atan2(sinu, cosu); const sin2u = 2 * cosu * sinu, cos2u = 1 - 2 * sinu * sinu;
    const tp = 1 / pl, tp1 = 0.5 * J2 * tp, tp2 = tp1 * tp;
    const mrt = rl * (1 - 1.5 * tp2 * betal * s.con41) + 0.5 * tp1 * s.x1mth2 * cos2u;
    su -= 0.25 * tp2 * s.x7thm1 * sin2u;
    const xnode = nodem + 1.5 * tp2 * cosip * sin2u, xinc = s.inclo + 1.5 * tp2 * cosip * sinip * cos2u;
    const mvt = rdotl - nm * tp1 * s.x1mth2 * sin2u / XKE, rvdot = rvdotl + nm * tp1 * (s.x1mth2 * cos2u + 1.5 * s.con41) / XKE;
    if (mrt < 1) return null;   // it has come down
    const sinsu = Math.sin(su), cossu = Math.cos(su), snod = Math.sin(xnode), cnod = Math.cos(xnode), sini = Math.sin(xinc), cosi = Math.cos(xinc);
    const xmx = -snod * cosi, xmy = cnod * cosi;
    const ux = xmx * sinsu + cnod * cossu, uy = xmy * sinsu + snod * cossu, uz = sini * sinsu;
    const vx = xmx * cossu - cnod * sinsu, vy = xmy * cossu - snod * sinsu, vz = sini * cossu, vk = RE * XKE / 60;
    return {r: [mrt * ux * RE, mrt * uy * RE, mrt * uz * RE], v: [(mvt * ux + rvdot * vx) * vk, (mvt * uy + rvdot * vy) * vk, (mvt * uz + rvdot * vz) * vk]};
  }

  // ---- from the orbit to the sky of a place ----
  const gmst = ms => { const d = ms / 864e5 + 2440587.5 - 2451545, T = d / 36525; return (((280.46061837 + 360.98564736629 * d + 0.000387933 * T * T) % 360) + 360) % 360 * R; };
  // the observer, on the WGS-84 ellipsoid, in the same Earth-turning frame
  function site(lat, lon, hkm) { const f = 1 / 298.257223563, e2 = f * (2 - f), la = lat * R, N = 6378.137 / Math.sqrt(1 - e2 * Math.sin(la) ** 2);
    return [(N + hkm) * Math.cos(la) * Math.cos(lon * R), (N + hkm) * Math.cos(la) * Math.sin(lon * R), (N * (1 - e2) + hkm) * Math.sin(la)]; }
  // the Sun's direction (unit vector, equator of date), accurate to a fraction of a degree
  function sunVec(ms) { const n = ms / 864e5 + 2440587.5 - 2451545, L = (280.46 + 0.9856474 * n) * R, g = (357.528 + 0.9856003 * n) * R;
    const lam = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, eps = (23.439 - 4e-7 * n) * R; return [Math.cos(lam), Math.cos(eps) * Math.sin(lam), Math.sin(eps) * Math.sin(lam)]; }
  let S = null, meta = null;   // the orbit set up, and {l1, l2, got}
  // where the ISS is at time ms, seen from place P {lat, lon}: height and direction, sky position, in sunlight or not, brightness
  function look(ms, P) {
    if (!S) return null; const q = prop(S, (ms - S.epoch) / 6e4); if (!q) return null;
    const g = gmst(ms), cg = Math.cos(g), sg = Math.sin(g), r = q.r;
    const ex = cg * r[0] + sg * r[1], ey = -sg * r[0] + cg * r[1], ez = r[2];   // Earth-turning frame
    const o = site(P.lat, P.lon, 0), dx = ex - o[0], dy = ey - o[1], dz = ez - o[2], range = Math.hypot(dx, dy, dz);
    const la = P.lat * R, lo = P.lon * R, sla = Math.sin(la), cla = Math.cos(la), slo = Math.sin(lo), clo = Math.cos(lo);
    const e = -slo * dx + clo * dy, n = -sla * clo * dx - sla * slo * dy + cla * dz, u = cla * clo * dx + cla * slo * dy + sla * dz;
    const alt = Math.asin(u / range) / R, az = (Math.atan2(e, n) / R + 360) % 360;
    // the same direction as right ascension and declination (of date), for the sky map
    const ix = cg * dx - sg * dy, iy = sg * dx + cg * dy, ra = (Math.atan2(iy, ix) / R + 360) % 360, dec = Math.asin(dz / range) / R;
    // in sunlight? (the Earth's shadow as a cylinder) and the Sun's height for the observer
    const sv = sunVec(ms), dot = r[0] * sv[0] + r[1] * sv[1] + r[2] * sv[2];
    const lit = dot > 0 || Math.hypot(r[0] - dot * sv[0], r[1] - dot * sv[1], r[2] - dot * sv[2]) > RE;
    const sx = cg * sv[0] + sg * sv[1], sy = -sg * sv[0] + cg * sv[1], sz = sv[2], sunAlt = Math.asin(cla * clo * sx + cla * slo * sy + sla * sz) / R;
    // brightness: about magnitude -1.8 at 1,000 km when half lit, dimmer when farther and when we see less of its lit side
    const ph = Math.acos(Math.max(-1, Math.min(1, -((sv[0] * (r[0] - (o[0] * cg - o[1] * sg))) + sv[1] * (r[1] - (o[0] * sg + o[1] * cg)) + sv[2] * (r[2] - o[2])) / range)));
    const F = (Math.sin(ph) + (Math.PI - ph) * Math.cos(ph)) / Math.PI, mag = -1.8 + 5 * Math.log10(range / 1000) - 2.5 * Math.log10(Math.max(1e-3, F) / (1 / Math.PI));
    return {alt, az, ra, dec, range, lit, sunAlt, mag, seen: alt > 0 && lit && sunAlt < -6};
  }
  // the visible passes over a place, from ms on, for `days` days: when it rises above 10°, its highest point, when it goes
  function passes(P, from, days) {
    if (!S) return []; const out = [], end = from + days * 864e5, step = 30e3; let cur = null;
    const fine = (a, b, test) => { for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (test(m)) b = m; else a = m; } return b; };
    for (let t = from; t <= end; t += step) {
      const q = look(t, P); if (!q) break;
      const on = q.alt > 10 && q.lit && q.sunAlt < -6;
      if (on && !cur) { const t0 = t === from ? t : fine(t - step, t, m => { const x = look(m, P); return x && x.alt > 10 && x.lit && x.sunAlt < -6; }); cur = {start: t0, a0: look(t0, P), max: q, tMax: t}; }
      if (on && cur && q.alt > cur.max.alt) { cur.max = q; cur.tMax = t; }
      if (!on && cur) { const t1 = fine(t - step, t, m => { const x = look(m, P); return !(x && x.alt > 10 && x.lit && x.sunAlt < -6); }); cur.end = t1; cur.a1 = look(t1, P);
        cur.mag = Math.min(cur.a0.mag, cur.max.mag, cur.a1.mag); cur.shadow = !cur.a1.lit && cur.a1.alt > 10; if (cur.end - cur.start >= 60e3) out.push(cur); cur = null; }
    }
    return out;
  }

  // ---- the orbit data: kept on the device, refreshed when online ----
  function use(l1, l2, got) { const s = parse(l1, l2); if (!s) return false; S = s; meta = {l1, l2, got}; return true; }
  try { const m = JSON.parse(localStorage.getItem(KEY) || 'null'); if (m) use(m.l1, m.l2, m.got); } catch (e) {}
  let loading = null;
  function load() {
    if (meta && Date.now() - meta.got < FRESH) return Promise.resolve(true);
    if (loading) return loading;
    const tryAt = i => i >= SRC.length ? Promise.resolve(false) : fetch(SRC[i], {cache: 'no-store'}).then(r => r.ok ? r.text() : '').then(tx => {
      const ls = String(tx).split(/\r?\n/).map(x => x.trimEnd()), k = ls.findIndex(x => x.startsWith('1 25544'));
      if (k >= 0 && ls[k + 1] && ls[k + 1].startsWith('2 25544') && use(ls[k], ls[k + 1], Date.now())) { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (e) {} return true; }
      return tryAt(i + 1);
    }).catch(() => tryAt(i + 1));
    loading = tryAt(0).then(ok => { loading = null; return ok || ready(); });
    return loading;
  }
  // usable: there is an orbit, and it is not more than 14 days from its epoch at time ms
  const ready = ms => !!S && Math.abs((ms || Date.now()) - S.epoch) < STALE;
  return {parse, prop, init, look, passes, load, ready, use, get epoch() { return S ? S.epoch : 0; }, get got() { return meta ? meta.got : 0; }};
})();
