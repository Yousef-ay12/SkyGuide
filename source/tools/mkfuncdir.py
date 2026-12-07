"""List the functions and modules in src/js for docs/FUNCTION_DIRECTORY.md: name, file and line range, the comment above it
(its purpose), and the other files that call it. Run: python3 tools/mkfuncdir.py > /tmp/funcs.md"""
import re, os, glob, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = sorted(glob.glob(os.path.join(ROOT, 'src', 'js', '*.js')))
src = {os.path.relpath(f, os.path.dirname(ROOT)): open(f, encoding='utf-8').read() for f in files}
DEF = re.compile(r'^(?P<ind>\s*)(?:async\s+)?function\s+(?P<n>[A-Za-z_$][\w$]*)\s*\(|^(?P<ind2>\s*)(?:const|let)\s+(?P<m>[A-Za-z_$][\w$]*)\s*=\s*(?:\(\(\)\s*=>|\([^)]*\)\s*=>|async\s|function\b|[a-z_]+\s*=>)')
rows = []
for f, text in src.items():
    lines = text.split('\n')
    for i, ln in enumerate(lines):
        m = DEF.match(ln)
        if not m: continue
        ind = len(m.group('ind') or m.group('ind2') or '')
        if ind > 2: continue            # top level, or one level inside a module
        name = m.group('n') or m.group('m')
        # the end: the next line at the same or lower indent that closes it
        end = i
        if ln.rstrip().endswith('{') or '=> {' in ln or ln.rstrip().endswith('(() => {'):
            depth = 0
            for j in range(i, len(lines)):
                depth += lines[j].count('{') - lines[j].count('}')
                if depth <= 0 and j > i: end = j; break
            else: end = len(lines) - 1
        # purpose: the comment lines straight above, or a trailing // comment
        com = []
        k = i - 1
        while k >= 0 and re.match(r'\s*(//|/\*|\*)', lines[k]):
            com.insert(0, re.sub(r'^\s*(//+|/\*+|\*+/?)\s?', '', lines[k]).rstrip(' */')); k -= 1
        tail = re.search(r'//\s*(.+)$', ln)
        purpose = ' '.join(c for c in com if c).strip() or (tail.group(1).strip() if tail else '')
        callers = sorted({os.path.basename(g) for g, t in src.items() if g != f and re.search(r'(?<![\w$.])' + re.escape(name) + r'(?![\w$])', t)})
        rows.append({'name': name, 'file': f, 'a': i + 1, 'b': end + 1, 'module': ind == 0 and ('(() =>' in ln), 'inner': ind > 0, 'purpose': purpose, 'callers': callers})
json.dump(rows, open('/tmp/funcs.json', 'w'), indent=0)
print(len(rows), 'definitions;', sum(1 for r in rows if r['purpose']), 'with a comment')
