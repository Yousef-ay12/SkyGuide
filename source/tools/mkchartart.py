#!/usr/bin/env python3
"""Constellation art on the constellation charts: al-Sufi's drawings (Arab sky) and the Western drawings (Johan Meuris, Free Art License),
placed on the same anchor stars the sky map uses. The charts in data/lore.json label their bright stars by name; the labelled stars and the
star dots fix where each chart's stars sit, and from that each drawing's position. Writes data/chartart.json:
{key: {"s": [file, width, height, matrix], "w": [...]}}.  Run: python3 tools/mkchartart.py"""
import json, math, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, 'data', 'lore.json'), encoding='utf-8'))
P = json.load(open(os.path.join(ROOT, 'data', 'pointsky.json'), encoding='utf-8'))
S = {s[0]: s for s in P['stars']}
NAME = {k.lower(): v for k, v in P['sn'].items()}
for h, nm in P['names'].items():
    if nm and nm[0]: NAME.setdefault(nm[0].lower(), int(h))
ALIAS = {'Cnc': 'Can'}   # the site's key -> the sky data's key, where they differ


def proj(ra, dec, ra0, de0):
    r, d = math.radians(ra), math.radians(dec)
    k = 2 / (1 + math.sin(de0) * math.sin(d) + math.cos(de0) * math.cos(d) * math.cos(r - ra0))
    return (k * math.cos(d) * math.sin(r - ra0), k * (math.cos(de0) * math.sin(d) - math.sin(de0) * math.cos(d) * math.cos(r - ra0)))


def lsq_affine(src, dst):
    """Least-squares affine map src -> dst: returns (a, b, c, d, e, f) with x' = a x + c y + e, y' = b x + d y + f."""
    n = len(src)
    sx = sum(p[0] for p in src); sy = sum(p[1] for p in src)
    sxx = sum(p[0] * p[0] for p in src); syy = sum(p[1] * p[1] for p in src); sxy = sum(p[0] * p[1] for p in src)
    M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]]
    def solve(v):
        bx = [sum(src[i][0] * v[i] for i in range(n)), sum(src[i][1] * v[i] for i in range(n)), sum(v)]
        A = [row[:] + [bx[i]] for i, row in enumerate(M)]
        for i in range(3):
            piv = max(range(i, 3), key=lambda r: abs(A[r][i])); A[i], A[piv] = A[piv], A[i]
            if abs(A[i][i]) < 1e-12: return None
            for r in range(3):
                if r != i:
                    f = A[r][i] / A[i][i]; A[r] = [A[r][k] - f * A[i][k] for k in range(4)]
        return [A[i][3] / A[i][i] for i in range(3)]
    X = solve([p[0] for p in dst]); Y = solve([p[1] for p in dst])
    if not X or not Y: return None
    return (X[0], Y[0], X[1], Y[1], X[2], Y[2])


def apply(m, p): return (m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5])


def fit(key, svg):
    """Find where the chart's stars are: try pairing its two biggest dots with pairs of bright stars around the constellation
    (charts are drawn east-left, north roughly up), keep the pairing that lands the most catalogue stars on dots, then refine."""
    dots = [(float(x), float(y), float(r)) for x, y, r in re.findall(r'<circle class="st" cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"', svg)]
    if len(dots) < 4: return None, 'few dots'
    c = P['cul']['w'].get(ALIAS.get(key, key)) or P['cul']['s'].get(ALIAS.get(key, key))
    if not c: return None, 'no stars'
    hs = sorted({h for l in c['l'] for h in l if h in S})
    vx = sum(math.cos(math.radians(S[h][2])) * math.cos(math.radians(S[h][1])) for h in hs); vy = sum(math.cos(math.radians(S[h][2])) * math.sin(math.radians(S[h][1])) for h in hs)
    vz = sum(math.sin(math.radians(S[h][2])) for h in hs)
    ra0 = math.atan2(vy, vx); de0 = math.atan2(vz, math.hypot(vx, vy))
    cat = [s for s in P['stars'] if s[3] < 5.2]
    pc = {s[0]: proj(s[1], s[2], ra0, de0) for s in cat}
    near = [s for s in cat if math.hypot(*pc[s[0]]) < 1.2]
    bright = sorted([s for s in near if s[0] in hs] or near, key=lambda s: s[3])[:8]
    big = sorted(dots, key=lambda d: -d[2])[:6]
    import bisect
    def score(m, tol=2.5):
        n, src, dst = 0, [], []
        for s in near:
            q = apply(m, pc[s[0]])
            if not (-5 < q[0] < 605 and -5 < q[1] < 485): continue
            d = min(dots, key=lambda t: (t[0] - q[0]) ** 2 + (t[1] - q[1]) ** 2)
            if math.hypot(d[0] - q[0], d[1] - q[1]) < tol: n += 1; src.append(pc[s[0]]); dst.append(d[:2])
        return n, src, dst
    best = (0, None)
    for i, d1 in enumerate(big):
        for d2 in big[i + 1:]:
            for s1 in bright:
                for s2 in bright:
                    if s1 is s2: continue
                    for mir in (-1, 1):   # east to the left (mirror) or not
                        (x1, y1), (x2, y2) = pc[s1[0]], pc[s2[0]]
                        u1, u2 = complex(mir * x1, y1), complex(mir * x2, y2)
                        w1, w2 = complex(d1[0], -d1[1]), complex(d2[0], -d2[1])
                        if abs(u2 - u1) < 1e-9: continue
                        z = (w2 - w1) / (u2 - u1); t = w1 - z * u1
                        if not (40 < abs(z) < 4000): continue
                        m = (mir * z.real, -mir * z.imag, -z.imag, -z.real, t.real, -t.imag)
                        n = score(m)[0]
                        if n > best[0]: best = (n, m)
    if not best[1] or best[0] < 4: return None, f'no match ({best[0]})'
    m = best[1]
    for tol in (3, 2.5):
        n, src, dst = score(m, tol)
        if len(src) >= 4: m = lsq_affine(src, dst) or m
    n, src, dst = score(m, 2)
    err = sum(math.hypot(*(a - b for a, b in zip(apply(m, s_), d_))) for s_, d_ in zip(src, dst)) / max(1, len(src))
    return (lambda ra, dec: apply(m, proj(ra, dec, ra0, de0))), f'{n} stars, err {err:.2f}px'


def line_err(key, svg, to_chart):
    """How far the constellation's figure stars land from the corners of the chart's figure lines (median, in chart pixels)."""
    verts = [(float(a), float(b)) for a, b in re.findall(r'([-\d.]+),([-\d.]+)', ' '.join(re.findall(r'class="ln" d="([^"]+)"', svg)))]
    c = P['cul']['w'].get(ALIAS.get(key, key))
    if not verts or not c: return 0
    ds = sorted(min(math.hypot(x - v[0], y - v[1]) for v in verts) for x, y in (to_chart(S[h][1], S[h][2]) for h in {h for l in c['l'] for h in l if h in S}))
    return ds[len(ds) // 2] if ds else 0


def fit_lines(key, svg):
    """For wide charts where the bright-dot match lands on the wrong patch of sky: place the chart by its figure lines, pairing
    the line corners with the figure's own stars, then refine on every star dot."""
    dots = [(float(x), float(y), float(r)) for x, y, r in re.findall(r'<circle class="st" cx="([-\d.]+)" cy="([-\d.]+)" r="([\d.]+)"', svg)]
    verts = [(float(a), float(b)) for a, b in re.findall(r'([-\d.]+),([-\d.]+)', ' '.join(re.findall(r'class="ln" d="([^"]+)"', svg)))]
    verts = list(dict.fromkeys(verts))
    c = P['cul']['w'].get(ALIAS.get(key, key))
    hs = sorted({h for l in c['l'] for h in l if h in S})
    vx = sum(math.cos(math.radians(S[h][2])) * math.cos(math.radians(S[h][1])) for h in hs); vy = sum(math.cos(math.radians(S[h][2])) * math.sin(math.radians(S[h][1])) for h in hs)
    vz = sum(math.sin(math.radians(S[h][2])) for h in hs)
    ra0 = math.atan2(vy, vx); de0 = math.atan2(vz, math.hypot(vx, vy))
    pl = {h: proj(S[h][1], S[h][2], ra0, de0) for h in hs}
    def hits(m, tol=3):
        k = 0
        for h in hs:
            q = apply(m, pl[h])
            if min((v[0] - q[0]) ** 2 + (v[1] - q[1]) ** 2 for v in verts) < tol * tol: k += 1
        return k
    vb = sorted(verts, key=lambda v: -max((d[2] for d in dots if abs(d[0] - v[0]) < 1 and abs(d[1] - v[1]) < 1), default=0))[:10]
    sb = sorted(hs, key=lambda h: S[h][3])[:10]
    best = (0, None)
    for i, a in enumerate(vb):
        for b in vb[i + 1:]:
            for h1 in sb:
                for h2 in sb:
                    if h1 == h2: continue
                    for mir in (-1, 1):
                        (x1, y1), (x2, y2) = pl[h1], pl[h2]
                        u1, u2 = complex(mir * x1, y1), complex(mir * x2, y2)
                        w1, w2 = complex(a[0], -a[1]), complex(b[0], -b[1])
                        if abs(u2 - u1) < 1e-9: continue
                        z = (w2 - w1) / (u2 - u1); t = w1 - z * u1
                        if not (40 < abs(z) < 4000): continue
                        m = (mir * z.real, -mir * z.imag, -z.imag, -z.real, t.real, -t.imag)
                        n = hits(m)
                        if n > best[0]: best = (n, m)
    if not best[1]: return None, 'no line match'
    m = best[1]
    cat = [s for s in P['stars'] if s[3] < 5.2]
    for tol in (4, 3, 2.5):
        src, dst = [], []
        for s_ in cat:
            p_ = proj(s_[1], s_[2], ra0, de0)
            if math.hypot(*p_) > 1.4: continue
            q = apply(m, p_)
            if not (-5 < q[0] < 605 and -5 < q[1] < 485): continue
            d = min(dots, key=lambda t: (t[0] - q[0]) ** 2 + (t[1] - q[1]) ** 2)
            if math.hypot(d[0] - q[0], d[1] - q[1]) < tol: src.append(p_); dst.append(d[:2])
        if len(src) >= 4: m = lsq_affine(src, dst) or m
    return (lambda ra, dec: apply(m, proj(ra, dec, ra0, de0))), f'by lines: {hits(m)}/{len(hs)} figure stars on the lines'


def art_matrix(a, to_chart):
    from itertools import product
    src = [(p[0], p[1]) for p in a['p']]; dst = [to_chart(S[p[2]][1], S[p[2]][2]) for p in a['p']]
    m = lsq_affine(src, dst)
    return [round(v, 4) for v in m[:4]] + [round(m[4], 1), round(m[5], 1)]


def main():
    out, report = {}, []
    for key, svg in D['charts'].items():
        to_chart, q = fit(key, svg)
        if not to_chart: report.append(f'{key}: not enough named stars ({q})'); continue
        if line_err(key, svg, to_chart) > 5:   # the dots matched a wrong patch of sky: place it by the figure lines instead
            t2, q2 = fit_lines(key, svg)
            if t2 and line_err(key, svg, t2) < line_err(key, svg, to_chart): to_chart, q = t2, q2
        e = {}
        for cul in ('s', 'w'):
            c = P['cul'][cul].get(ALIAS.get(key, key)) or P['cul'][cul].get(key)
            if c and c.get('a') and all(p[2] in S for p in c['a']['p']):
                a = c['a']; e[cul] = [a['f'], a['sz'][0], a['sz'][1], art_matrix(a, to_chart)]
                if cul == 's' and c.get('l'):   # al-Sufi's own figure lines, shown with his art in place of the modern ones
                    d = []
                    for line in c['l']:
                        pts = [to_chart(S[h][1], S[h][2]) for h in line if h in S]
                        if len(pts) > 1: d.append('M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts))
                    if d: e['sl'] = ' '.join(d)
        if e: out[key] = e
        report.append(f'{key}: {q}, art {"".join(sorted(e))}')
    with open(os.path.join(ROOT, 'data', 'chartart.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, separators=(',', ':'))
    print('\n'.join(report)); print(len(out), 'charts with art')


if __name__ == '__main__':
    main()
