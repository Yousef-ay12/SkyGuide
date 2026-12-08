"""Make src/js/04a1-atlas-data.js: the stars, Western lines and star names the home page draws (from data/pointsky.json and data/lore.json)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = json.load(open(os.path.join(ROOT, 'data', 'pointsky.json')))
SA = json.load(open(os.path.join(ROOT, 'data', 'lore.json')))['starAr']
# every star a figure line passes through is kept, even when fainter than 4.8, so no line is cut short
used = {h for v in D['cul']['w'].values() for l in v['l'] for h in l} | {h for l in D['cul']['s']['Ori']['l'] for h in l}
S = [[s[0], round(s[1], 2), round(s[2], 2), round(s[3], 1), round(s[4] if s[4] is not None else 0.6, 2)] for s in D['stars'] if s[3] <= 4.8 or s[0] in used]
have = {s[0] for s in S}
W = {}
for k, v in D['cul']['w'].items():
    L = [[h for h in l if h in have] for l in v['l']]
    L = [l for l in L if len(l) > 1]
    if L: W[k] = L
inv = {v: k for k, v in D['sn'].items()}
NM = {}
for s in D['stars']:
    if s[3] <= 1.7 and s[0] in inv:
        en = inv[s[0]]; v = D['names'].get(str(s[0]))
        a = SA.get(en) or (v[1] if isinstance(v, list) else '') or ''
        a = re.sub(r'\s*\d+$', '', a.split(' _')[0].split(' أو ')[0]).strip()
        NM[s[0]] = [en.replace(' B', ''), a]
SUFI = [[h for h in l if h in have] for l in D['cul']['s']['Ori']['l']]
out = '/* ---------- Stars to magnitude 4.8, plus fainter ones that figure lines pass through [hip, ra, dec, mag, colour index], Western lines and bright-star names, for the home page (made by tools/mkatlas.py) ---------- */\n'
out += 'const ATLAS = ' + json.dumps({'S': S, 'W': W, 'N': NM, 'SUFI': [l for l in SUFI if len(l) > 1]}, separators=(',', ':'), ensure_ascii=False) + ';\n'
open(os.path.join(ROOT, 'src', 'js', '04a1-atlas-data.js'), 'w').write(out)
print(len(S), len(W), len(NM), len(out))
