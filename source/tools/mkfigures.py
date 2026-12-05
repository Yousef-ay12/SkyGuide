#!/usr/bin/env python3
"""Charts for "Figures across the sky" (Arab sky): each figure drawn as it looks from Riyadh on the best
evening, with al-Sufi's drawings placed on their own stars (the same anchor stars the sky map uses).
Reads data/pointsky.json, writes data/figchart.json. Run it after changing a figure below:  python3 tools/mkfigures.py
Star identifications follow the site's own stories and the University of Arizona One Sky Arabic star catalogue."""
import json, math, os, datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = json.load(open(os.path.join(ROOT, 'data', 'pointsky.json'), encoding='utf-8'))
S = {s[0]: s for s in P['stars']}
C = P['cul']['s']
CW = P['cul']['w']
WMAP = {'Arg': ['Car', 'Pup', 'Vel'], 'Can': ['Cnc'], 'SFA': [], 'SFB': []}   # al-Sufi key -> Western keys
LAT, LON, TZ = 24.71, 46.68, 3   # Riyadh

# Each figure: art = al-Sufi drawings to show (strong), faint = neighbours shown faintly,
# paths = [stars, style] with style 'arm' (smooth curve), 'line', 'loop' (closed) or 'dash',
# labels = [star, Arabic, English, dx, dy, anchor], view = optional (month, day, hour, minute) instead of the best evening.
F = {
 'thurayya': dict(art=['Tau', 'Per', 'Cas', 'Cet'], faint=['Ari', 'And', 'Tri'],
   paths=[([17702, 18532, 17529, 17358, 15863, 14328, 13268, 746], 'arm'), ([746, 3179, 4427, 6686, 8886], 'line'),
          ([17702, 14135], 'dash'), ([14135, 12706, 12387, 13954, 14135], 'line')],
   labels=[(17702, 'الثريا', 'al-Thurayya', 14, 6), (17529, 'العضد', 'upper arm', 16, 8), (15863, 'المرفق', 'elbow (Mirfak)', 14, -10),
           (3179, 'الكف الخضيب', 'henna-dyed hand', 0, 38, 'middle'), (14135, 'الكف الجذماء', 'cut-off hand', 14, 24)]),
 'dabaran': dict(art=['Tau', 'Aur'], faint=['Per', 'Ori', 'Gem'],
   paths=[([17702, 21421], 'dash'), ([20205, 20455, 20889, 21421, 20894, 20205], 'loop'), ([24608, 21421], 'dash')],
   labels=[(17702, 'الثريا', 'al-Thurayya', 14, 6), (21421, 'الدبران', 'al-Dabaran', 14, 22), (20205, 'القلاص', 'his young camels', -14, 16, 'end'),
           (24608, 'العيّوق', "al-'Ayyuq", 14, -10)]),
 'jawza': dict(art=['Ori', 'Lep'], faint=['Eri', 'Tau', 'CMa'],
   paths=[([26207, 27989, 26727, 27366], 'line'), ([26207, 25336, 25930, 24436], 'line'), ([25930, 26311, 26727], 'line'),
          ([25985, 25606, 27072, 27654, 25985], 'loop')],
   labels=[(26207, 'رأس الجوزاء (الهقعة)', 'her head (al-Haq\'a)', 14, -10), (27989, 'يد الجوزاء', 'her hand', 14, 0), (25336, 'يد الجوزاء', 'her hand', -14, 0, 'end'),
           (26311, 'النظم', 'belt of pearls', 16, 24), (24436, 'رجل الجوزاء', 'her foot', -14, 8, 'end'), (27366, 'رجل الجوزاء', 'her foot', 14, 10),
           (25606, 'الكرسي', 'her footstool', 0, 36, 'middle'), (23875, 'كرسي الجوزاء المقدّم', 'front footstool', -14, 6, 'end')]),
 'suhail': dict(art=['Ori', 'Arg', 'CMa', 'CMi'], faint=['Lep', 'Gem', 'Mon'],
   paths=[([26311, 30438], 'dash'), ([32349, 30438], 'dash')],
   labels=[(26311, 'الجوزاء', "al-Jawza'", 16, -12), (30438, 'سهيل', 'Suhail', 14, -10), (32349, 'الشعرى العبور', "al-Shi'ra al-'Abur", 14, -10),
           (37279, 'الشعرى الغميصاء', "al-Ghumaysa'", 14, -10)]),
 'nash': dict(art=['UMa', 'UMi'], faint=['Dra', 'Boo', 'Cep'],
   paths=[([54061, 53910, 58001, 59774, 54061], 'loop'), ([59774, 62956, 65378, 67301], 'line'), ([72607, 75097], 'line')],
   labels=[(53910, 'نعش', "Na'sh, the bier", -14, 8, 'end'), (65378, 'بنات نعش', "his daughters", 12, -14), (65477, 'السها', 'al-Suha', 14, 18),
           (11767, 'الجدي', 'al-Jady', 14, -10), (72607, 'الفرقدان', 'the Farqadan', 14, -10)]),
 'asad': dict(art=['Gem', 'CMi', 'Can', 'Leo', 'Vir', 'Boo'], faint=['Crv', 'Hya'],
   paths=[([36850, 37826], 'line'), ([37279, 36188], 'line'), ([37826, 42806], 'dash'), ([36188, 42911], 'dash'), ([42806, 46750, 50335, 50583, 49583, 49669], 'arm'),
          ([50583, 54872, 54879, 57632], 'line'), ([54879, 65474], 'dash'), ([54872, 69673], 'dash')],
   labels=[(36850, 'الذراع المقبوضة', 'drawn-in forearm', -14, -8, 'end'), (37279, 'الذراع المبسوطة', 'outstretched forearm', -14, 14, 'end'),
           (42806, 'النثرة', 'nose', 12, -12), (46750, 'الطرف', 'eye', 12, -12), (50335, 'الجبهة', 'forehead', 12, -14), (54872, 'الزبرة', 'mane', 12, -12),
           (57632, 'الصرفة', 'tail (al-Sarfa)', 14, 6), (69673, 'السماك الرامح', 'shin', 14, -8), (65474, 'السماك الأعزل', 'shin', 14, 10)]),
 'simakan': dict(art=['Boo', 'Vir', 'Crv'], faint=['Lib', 'Hya', 'CrB'],
   paths=[([69673, 67927], 'line'), ([59803, 60965, 61359, 59316, 59803], 'loop')],
   labels=[(69673, 'السماك الرامح', 'the armed Simak', 14, -10), (67927, 'الرمح', 'his lance', -14, 8, 'end'), (65474, 'السماك الأعزل', 'the unarmed Simak', 14, 10),
           (60965, 'عرش السماك', 'his throne', 14, -12)]),
 'dalw': dict(art=['Peg', 'And'], faint=['Psc', 'Cas', 'Lac'],
   paths=[([113963, 113881, 677, 1067, 113963], 'loop'), ([677, 3092, 5447], 'arm')],
   labels=[(113963, 'الفرغ المقدّم', 'first spout', 14, 12), (1067, 'الفرغ المؤخّر', 'second spout', 14, 12), (5447, 'الرشاء', 'the well rope', 14, -10),
           (113881, 'الدلو', 'the bucket', -14, -10, 'end')]),
 'samakatan': dict(art=['SFA', 'SFB', 'Psc'], faint=['And', 'Peg', 'Tri'],
   frame=[3092, 3231, 7818, 11060, 9640, 113889, 5544, 9487], paths=[], labels=[(5447, 'بطن الحوت', 'the Fish\'s belly', 14, -10), (7097, 'السمكة الصغرى', 'the smaller fish', 14, 14)]),
 'aqrab': dict(art=['Sco', 'Lib'], faint=['Oph', 'Lup', 'Sgr'],
   paths=[([72622, 78820], 'line'), ([74785, 78401], 'line'), ([78820, 78401, 78265], 'line'), ([78401, 80763, 82396, 82514, 82671, 84143, 86228, 87073, 86670, 85927, 85696], 'arm')],
   labels=[(74785, 'الزبانيان', "the claws (al-Zubana)", 14, -10), (78401, 'الإكليل', 'the crown', 14, -10), (80763, 'القلب', 'the heart', 16, 0),
           (85927, 'الشولة', 'the raised tail', 0, 30, 'middle')]),
 'naaim': dict(art=['Sgr'], faint=['CrA', 'Sco', 'Aql'],
   paths=[([88635, 89931, 89642, 90185, 88635], 'loop'), ([92041, 92855, 93864, 93506, 92041], 'loop')],
   labels=[(89931, 'النعام الوارد', 'ostriches going down to drink', -14, -10, 'end'), (92855, 'النعام الصادر', 'ostriches coming back', 14, -12),
           (94141, 'البلدة', 'the open ground', 14, -10)]),
 'nasran': dict(art=['Lyr', 'Aql'], faint=['Cyg', 'Del', 'Sge'],
   paths=[([91919, 91262, 91971], 'line'), ([97278, 97649, 98036], 'line')],
   labels=[(91262, 'النسر الواقع', 'the swooping eagle', 14, -10), (97649, 'النسر الطائر', 'the flying eagle', 14, -10)]),
 'harraran': dict(art=['Sco', 'Lyr'], faint=['Her', 'Oph', 'Lib'], view=(12, 16, 5, 50),
   paths=[], labels=[(80763, 'قلب العقرب', "the Scorpion's heart", 14, -10), (91262, 'النسر الواقع', 'the swooping eagle', 14, -10)]),
 'muhlifan': dict(art=['Cen'], faint=['Lup', 'Hya'],
   frame=[62434, 60718, 66657, 68933, 71352, 73334, 65109], paths=[], labels=[(68702, 'حضار', 'Hadhar', 14, -12), (71683, 'الوزن', 'al-Wazn', -14, -12, 'end')]),
 'suud': dict(art=['Cap', 'Aqr', 'Peg'], faint=['PsA', 'Equ', 'Del'],
   paths=[([100064, 100345], 'line'), ([102618, 102624], 'line'), ([106278, 106786], 'line'), ([110395, 110960, 111497, 110672, 110395], 'loop'),
          ([106985, 107556], 'line'), ([109074, 108874], 'line'), ([112029, 112447], 'line'), ([112440, 112748], 'line'), ([112158, 112051], 'line')],
   labels=[(100345, 'سعد الذابح', "Sa'd al-Dhabih", 14, 12), (102618, 'سعد بُلَع', "Sa'd Bula'", 14, 12), (106278, 'سعد السعود', "Sa'd al-Su'ud", 14, 12),
           (110395, 'سعد الأخبية', "Sa'd al-Akhbiya", 6, 30), (107556, 'سعد ناشرة', "Sa'd Nashira", 14, 14), (109074, 'سعد الملك', "Sa'd al-Malik", -18, -28, 'end'),
           (109427, 'سعد البهائم', "Sa'd al-Baha'im", 14, -14), (112029, 'سعد الهمام', "Sa'd al-Humam", 14, -8), (112440, 'سعد البارع', "Sa'd al-Bari'", 14, 10),
           (112158, 'سعد مطر', "Sa'd Matar", 14, -8)]),
}
MON_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
MON_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
DIR = [('north', 'الشمال'), ('north-east', 'الشمال الشرقي'), ('east', 'الشرق'), ('south-east', 'الجنوب الشرقي'),
       ('south', 'الجنوب'), ('south-west', 'الجنوب الغربي'), ('west', 'الغرب'), ('north-west', 'الشمال الغربي')]
CARD = [('N', 'ش'), ('NE', 'ش ق'), ('E', 'ق'), ('SE', 'ج ق'), ('S', 'ج'), ('SW', 'ج غ'), ('W', 'غ'), ('NW', 'ش غ')]


def enu(ra, dec, lst):
    """A star's direction (east, north, up) for the local sidereal time lst (degrees)."""
    h = math.radians((lst - ra) % 360); d = math.radians(dec); la = math.radians(LAT)
    x = -math.cos(d) * math.sin(h)                                           # east
    y = math.sin(d) * math.cos(la) - math.cos(d) * math.cos(h) * math.sin(la)  # north
    z = math.sin(d) * math.sin(la) + math.cos(d) * math.cos(h) * math.cos(la)  # up
    return (x, y, z)


def lst_at(month, day, hour, minute=0):
    t = datetime.datetime(2026, month, day, hour, minute, tzinfo=datetime.timezone(datetime.timedelta(hours=TZ)))
    jd = t.timestamp() / 86400 + 2440587.5
    return (280.46061837 + 360.98564736629 * (jd - 2451545.0) + LON) % 360


def alt_of(h, lst):
    return math.degrees(math.asin(max(-1, min(1, enu(S[h][1], S[h][2], lst)[2]))))


def unit(v):
    n = math.sqrt(sum(a * a for a in v)); return tuple(a / n for a in v)


def dot(a, b): return sum(x * y for x, y in zip(a, b))


def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def affine(src, dst):
    # x' = a*px + c*py + e, y' = b*px + d*py + f, from three points (Cramer's rule)
    (x1, y1), (x2, y2), (x3, y3) = src
    det = x1 * (y2 - y3) - y1 * (x2 - x3) + (x2 * y3 - x3 * y2)
    def solve(v):
        v1, v2, v3 = v
        a = (v1 * (y2 - y3) - y1 * (v2 - v3) + (v2 * y3 - v3 * y2)) / det
        c = (x1 * (v2 - v3) - v1 * (x2 - x3) + (x2 * v3 - x3 * v2)) / det
        e = (x1 * (y2 * v3 - y3 * v2) - y1 * (x2 * v3 - x3 * v2) + v1 * (x2 * y3 - x3 * y2)) / det
        return a, c, e
    a, c, e = solve([p[0] for p in dst]); b, d, f = solve([p[1] for p in dst])
    return [round(a, 4), round(b, 4), round(c, 4), round(d, 4), round(e, 1), round(f, 1)]


def build(fid, f):
    keyst = sorted({h for h, *_ in f['labels']} | {h for path, _ in f['paths'] for h in path} | set(f.get('frame', [])))
    figst = sorted({h for h, *_ in f['labels']} | {h for path, _ in f['paths'] for h in path})
    # how high the whole figure stands at 9 pm on the 15th of each month
    months = [round(min(alt_of(h, lst_at(m, 15, 21)) for h in figst)) for m in range(1, 13)]
    if 'view' in f:
        mo, dy, hr, mi = f['view']
    else:   # an evening (7 to 11 pm) when the whole figure is up, as you would look at it: its middle about 45 degrees high
        cand = []
        for m in range(1, 13):
            for hr in range(19, 24):
                ls = lst_at(m, 15, hr); lo = min(alt_of(h, ls) for h in figst)
                mid = unit(tuple(sum(enu(S[h][1], S[h][2], ls)[k] for h in keyst) for k in range(3)))
                cand.append((lo, abs(math.degrees(math.asin(mid[2])) - 45), m, hr))
        top = max(x[0] for x in cand)
        ok = [x for x in cand if x[0] >= min(12, top - 3)]
        best = min(ok, key=lambda x: x[1]) if top > 12 else max(cand)
        mo, dy, hr, mi = best[2], 15, best[3], 0
    lst = lst_at(mo, dy, hr, mi)
    V = {h: enu(S[h][1], S[h][2], lst) for h in S}
    c = unit(tuple(sum(V[h][k] for h in keyst) for k in range(3)))
    Z = (0, 0, 1); u = unit(tuple(Z[k] - dot(Z, c) * c[k] for k in range(3))); r = cross(c, u)
    def proj(v):
        k = 2 / (1 + dot(v, c)); return (k * dot(v, r), k * dot(v, u))
    pts = [proj(V[h]) for h in keyst]
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    w, hgt = max(xs) - min(xs), max(ys) - min(ys)
    W = 640; asp = max(0.62, min(1.15, hgt / max(w, 1e-6))); H = round(W * asp)
    pad = 0.16; sc = min(W * (1 - 2 * pad) / max(w, 1e-6), H * (1 - 2 * pad) / max(hgt, 1e-6))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    def XY(v):
        x, y = proj(v); return (round(W / 2 + (x - cx) * sc, 1), round(H / 2 - (y - cy) * sc, 1))
    inside = lambda p, m=30: -m < p[0] < W + m and -m < p[1] < H + m
    out = {'W': W, 'H': H}
    # stars brighter than magnitude 5, above or just below the horizon
    out['stars'] = [[*p, round(max(0.7, 3.8 - 0.62 * s[3]), 1)] for s in P['stars'] if s[3] <= 5.0 and dot(V[s[0]], c) > 0
                    and (p := XY(V[s[0]])) and inside(p, 4)]
    # constellation lines and al-Sufi's art
    out['lines'] = []
    out['art'] = []
    for k in f['art'] + f.get('faint', []):
        if k not in C and k not in CW: continue
        for l in (C.get(k) or CW.get(k))['l']:
            q = [XY(V[h]) for h in l if h in V and dot(V[h], c) > 0]
            if len(q) > 1: out['lines'].append(' '.join(f'{x},{y}' for x, y in q))
        strong = 1 if k in f['art'] else 0
        a = (C.get(k) or {}).get('a')
        if a and all(dot(V[p[2]], c) > 0.05 for p in a['p']):
            m = affine([(p[0], p[1]) for p in a['p']], [XY(V[p[2]]) for p in a['p']])
            out['art'].append([a['f'], a['sz'][0], a['sz'][1], m, strong, 's'])
        for wk in WMAP.get(k, [k]):
            a = (CW.get(wk) or {}).get('a')
            if a and all(p[2] in V and dot(V[p[2]], c) > 0.05 for p in a['p']):
                m = affine([(p[0], p[1]) for p in a['p']], [XY(V[p[2]]) for p in a['p']])
                out['art'].append([a['f'], a['sz'][0], a['sz'][1], m, strong, 'w'])
    # the figure
    def smooth(q):
        d = f'M{q[0][0]},{q[0][1]}'
        for i in range(len(q) - 1):
            p0, p1, p2, p3 = q[max(i - 1, 0)], q[i], q[i + 1], q[min(i + 2, len(q) - 1)]
            c1 = (round(p1[0] + (p2[0] - p0[0]) / 6, 1), round(p1[1] + (p2[1] - p0[1]) / 6, 1))
            c2 = (round(p2[0] - (p3[0] - p1[0]) / 6, 1), round(p2[1] - (p3[1] - p1[1]) / 6, 1))
            d += f' C{c1[0]},{c1[1]} {c2[0]},{c2[1]} {p2[0]},{p2[1]}'
        return d
    out['fig'] = []
    for path, style in f['paths']:
        q = [XY(V[h]) for h in path]
        d = smooth(q) if style == 'arm' else 'M' + ' L'.join(f'{x},{y}' for x, y in q) + (' Z' if style == 'loop' else '')
        out['fig'].append([d, 1 if style == 'dash' else 0])
    out['dots'] = [list(XY(V[h])) for h, *_ in f['labels']]
    out['labels'] = []
    for lab in f['labels']:
        hs, ar, en, lx, ly = lab[:5]; anc = lab[5] if len(lab) > 5 else 'start'
        x, y = XY(V[hs]); out['labels'].append([round(x + lx, 1), round(y + ly, 1), ar, en, anc])
    # the ground and the horizon, with compass points
    hz = []
    for az in range(0, 361, 2):
        v = (math.sin(math.radians(az)), math.cos(math.radians(az)), 0.0)
        if dot(v, c) > -0.2: hz.append(XY(v))
    hz = [p for p in hz if -3 * W < p[0] < 4 * W and -3 * H < p[1] < 4 * H]
    if len(hz) > 1 and any(inside(p, 0) for p in hz):
        hz.sort(key=lambda p: p[0])
        out['horizon'] = ' '.join(f'{x},{y}' for x, y in hz)
        out['ground'] = ' '.join(f'{x},{y}' for x, y in hz) + f' {hz[-1][0]},{H + 400} {hz[0][0]},{H + 400}'
        out['card'] = []
        for i, (en, ar) in enumerate(CARD):
            az = i * 45; v = (math.sin(math.radians(az)), math.cos(math.radians(az)), 0.0)
            if dot(v, c) > 0.1 and inside(p := XY(v), -10): out['card'].append([p[0], p[1], ar, en])
    # caption: when and which way
    az = math.degrees(math.atan2(c[0], c[1])) % 360; alt = math.degrees(math.asin(c[2]))
    d = DIR[round(az / 45) % 8]
    t12 = f'{(hr - 1) % 12 + 1}:{mi:02d} {"am" if hr < 12 else "pm"}'
    out['when'] = [f'Seen from Riyadh on {dy} {MON_EN[mo - 1]} at {t12}, facing {d[0]}, about {round(alt / 5) * 5}° up',
                   f'كما تُرى من الرياض يوم {dy} {MON_AR[mo - 1]} الساعة {hr}:{mi:02d}، باتجاه {d[1]}، على ارتفاع نحو {round(alt / 5) * 5}°']
    out['months'] = months
    return out


def main():
    res = {fid: build(fid, f) for fid, f in F.items()}
    # poems page "Tonight": how high the stars of each poem section stand at 9 pm on the 15th of each month
    UP = {'thurayya': [17702], 'dabaran': [21421], 'jawza': [26311], 'shira': [32349], 'suhail': [30438], 'nasran': [91262, 97649],
          'farqadan': [72607, 65378], 'others': [24608, 69673, 65474, 80763]}
    res['_up'] = {g: [round(max(alt_of(h, lst_at(m, 15, 21)) for h in hs)) for m in range(1, 13)] for g, hs in UP.items()}
    res['_art'] = {('Cnc' if k == 'Can' else k): v['a']['f'] for k, v in C.items() if v.get('a') and len(k) == 3}
    with open(os.path.join(ROOT, 'data', 'figchart.json'), 'w', encoding='utf-8') as fp:
        json.dump(res, fp, ensure_ascii=False, separators=(',', ':'))
    for fid, o in res.items():
        if fid.startswith('_'): continue
        print(fid, o['W'], o['H'], len(o['stars']), len(o['art']), o['when'][0], o['months'])


if __name__ == '__main__':
    main()
