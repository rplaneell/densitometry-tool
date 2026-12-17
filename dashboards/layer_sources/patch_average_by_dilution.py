"""Average only lanes that share the typed name AND the dilution (an empty dilution counts as 1:1).

Usage: python3 patch_average_by_dilution.py <your_page.html> <output.html>
Every replacement must match exactly once, otherwise the script stops and writes nothing.
"""
import sys
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding="utf8").read()
R = [
 # helper: averaging key = typed name + dilution
 ('const AVG_KEY = n => String(n == null ? "" : n).trim().replace(/\\s+/g, " ").toLowerCase();\n',
  'const AVG_KEY = n => String(n == null ? "" : n).trim().replace(/\\s+/g, " ").toLowerCase();\n'
  '/* Averaging: lanes are the same sample only when they share the typed name AND the dilution. "Sample 1" at 1:5 and at 1:10\n'
  '   stay apart (the dilution series check below still puts them side by side). An empty dilution counts as 1:1. */\n'
  'const avgName = r => String(nameOf0(r) == null ? "" : nameOf0(r)).trim() + (r.dil > 1 ? " (1:" + fmtN(r.dil) + ")" : "");\n'),
 # group within a gel
 ('rows.forEach(r => { const k = AVG_KEY(nameOf0(r)) || ("lane" + r.lane);',
  'rows.forEach(r => { const k = (AVG_KEY(nameOf0(r)) && AVG_KEY(avgName(r))) || ("lane" + r.lane);'),
 # name of the merged entry
 ('base = String(nameOf0(ms[0])).trim(), above', 'base = avgName(ms[0]), above'),
 # duplicate list under a gel's results
 ('const by = {}; S.L.filter(r => r.type === "sample" && AVG_KEY(nameOf0(r))).forEach(r => (by[AVG_KEY(nameOf0(r))] = by[AVG_KEY(nameOf0(r))] || []).push(r));',
  'const by = {}; S.L.filter(r => r.type === "sample" && AVG_KEY(nameOf0(r))).forEach(r => (by[AVG_KEY(avgName(r))] = by[AVG_KEY(avgName(r))] || []).push(r));'),
 ('return { name: String(nameOf0(g[0])).trim(), lanes: g.map(r => r.lane), usable',
  'return { name: avgName(g[0]), lanes: g.map(r => r.lane), usable'),
 # global: duplicates list and the key used to average across gels
 ('var k = AVG_KEY(nameOf0(r)); if (!k) return; var e = rawNames[k] = rawNames[k] || { name: String(nameOf0(r)).trim(), lanes',
  'if (!AVG_KEY(nameOf0(r))) return; var k = AVG_KEY(avgName(r)); var e = rawNames[k] = rawNames[k] || { name: avgName(r), lanes'),
 ('base: r.base || nameOf0(r), gel: g', 'base: r.base || avgName(r), gel: g'),
 # wording
 ('AT("Average the lanes that share a name.", "Fes la mitjana dels carrils que comparteixen nom.")',
  'AT("Average the lanes that share a name and a dilution.", "Fes la mitjana dels carrils que comparteixen nom i dilució.")'),
 ('To mark lanes as the same sample, give them the same name in step 2.",',
  'To mark lanes as the same sample, give them the same name and the same dilution in step 2. Lanes of one sample at different dilutions are not averaged: see the dilution check instead.",'),
 ('Per marcar carrils com la mateixa mostra, posa\'ls el mateix nom al pas 2.")',
  'Per marcar carrils com la mateixa mostra, posa\'ls el mateix nom i la mateixa dilució al pas 2. Els carrils d\'una mostra a dilucions diferents no es fan la mitjana: mira la comprovació de dilucions.")'),
 ('AT("Average samples that share a name.", "Fes la mitjana de les mostres que comparteixen nom.")',
  'AT("Average samples that share a name and a dilution.", "Fes la mitjana de les mostres que comparteixen nom i dilució.")'),
 ('Samples are matched by name (step 2).",', 'Samples are matched by name and dilution (step 2).",'),
 ('Les mostres s\'emparellen pel nom (pas 2).")', 'Les mostres s\'emparellen pel nom i la dilució (pas 2).")'),
]
for a, b in R:
    n = s.count(a)
    assert n == 1, (n, a[:80])
    s = s.replace(a, b)
open(dst, "w", encoding="utf8").write(s); print("ok", len(s))
