# Refreshes the one-by-one numbers in next.json from the balance session's result files, so that no number is retyped.
# python3 balance/next_each.py <file with the wild animals> <file with farm animals, extinct animals and special crosses>
# A line reads: lynx  40.0%  31-50%  wins 40 of 100. The kinds in the second file are told apart by their runs each.
import json, os, re, sys
LINE = re.compile(r'^(\w+)\s+([\d.]+)%\s+(\d+)-(\d+)%\s+wins (\d+) of (\d+)')
def rows(path, start=None):
    out, on = [], start is None
    for line in open(path):
        if start and line.startswith(start): on = True; continue
        m = LINE.match(line)
        if on and m and m[1] not in ('ALL', 'cross'):
            out.append({'id': m[1], 'percent': float(m[2]), 'low': int(m[3]), 'high': int(m[4]), 'wins': int(m[5]), 'lives': int(m[6])})
    return out
wild, rest = rows(sys.argv[1], '## Wild animals new'), rows(sys.argv[2])
sizes = sorted({r['lives'] for r in rest}, reverse=True)
assert len(sizes) == 3, sizes
each = {'starters': [r for r in rest if r['lives'] == sizes[0]], 'wild': wild, 'extinct': [r for r in rest if r['lives'] == sizes[1]], 'specials': [r for r in rest if r['lives'] == sizes[2]]}
assert [len(v) for v in each.values()] == [6, 36, 6, 24], [len(v) for v in each.values()]
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'next.json')
page = json.load(open(path))
page['each'] = each
json.dump(page, open(path, 'w'), indent=1, ensure_ascii=False)
print({k: len(v) for k, v in each.items()})
