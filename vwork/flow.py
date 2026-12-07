import csv, json, sys
R = list(csv.DictReader(open('align_report.tsv'), delimiter='\t'))
T = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'tails_raw.json'))
n = lambda i: int(i[1:])
pairs = []
for a, b in zip(R, R[1:]):
    if a['speaker'] == b['speaker'] and n(b['id']) == n(a['id']) + 1: pairs.append((a['id'], b['id'], T[a['id']]['gap'], T[a['id']]['end']))
join = [a for a, b, g, e in pairs if g < 0.12]
if len(sys.argv) > 2:   # write _flow.json
    J = set(sys.argv[2].split(',')); F = {}
    for a, b, g, e in pairs:
        if a in J: F[a] = {'next': b, 'mode': 'flow', 'gap': -0.02}
        else: F[a] = {'next': b, 'mode': 'pause', 'gap': round(min(g, 0.45 if e else 0.17), 3), 'pause': g}
    json.dump(F, open('../voice/_flow.json', 'w'), indent=0); print('flow entries', len(F), 'joins', len(J))
else: print(','.join(join))
