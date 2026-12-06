#!/usr/bin/env python3
"""Turns raw Overpass JSON (ways with geometry) into src/game/osm-kb.json: road polylines in game units.
Usage: python3 tools/osm-prep.py /path/osm_all.json   (accepts {main:[],res:[]} or {hw:[]} or {elements:[]})
Projection: x = east, z = south, 1 km = 250 units, origin = HRPZ (6.1247 N, 102.2462 E). Credit: (c) OpenStreetMap contributors (ODbL)."""
import json, math, sys
LAT0, LON0, K = 6.1247, 102.2462, 0.25
BOX = (6.115, 6.155, 102.225, 102.265)  # lat0, lat1, lon0, lon1 kept
def pr(p): return ((p['lon'] - LON0) * 111320 * math.cos(math.radians(LAT0)) * K, -(p['lat'] - LAT0) * 110574 * K)
def dp(pts, eps):
    if len(pts) < 3: return pts
    (x0, z0), (x1, z1) = pts[0], pts[-1]; dx, dz = x1 - x0, z1 - z0; L = math.hypot(dx, dz) or 1e-9
    d, i = max(((abs((p[0] - x0) * dz - (p[1] - z0) * dx) / L), k) for k, p in enumerate(pts[1:-1], 1))
    if d <= eps: return [pts[0], pts[-1]]
    return dp(pts[:i + 1], eps)[:-1] + dp(pts[i:], eps)
raw = json.load(open(sys.argv[1]))
els = raw if isinstance(raw, list) else raw.get('elements') or sum((raw[k] for k in ('main', 'res', 'hw') if k in raw), [])
CLASS = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3, 'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 5, 'motorway_link': 1, 'trunk_link': 1, 'primary_link': 2, 'secondary_link': 3, 'tertiary_link': 3}
seen, out = set(), []
for e in els:
    if e['id'] in seen or 'geometry' not in e: continue
    seen.add(e['id']); t = e.get('tags', {}); h = t.get('highway')
    if h not in CLASS: continue
    g = [p for p in e['geometry'] if BOX[0] <= p['lat'] <= BOX[1] and BOX[2] <= p['lon'] <= BOX[3]]
    if len(g) < 2: continue
    pts = dp([pr(p) for p in g], .6)
    L = sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))
    if CLASS[h] == 5 and L < 12: continue
    out.append({'c': CLASS[h], 'n': t.get('name', ''), 'b': 1 if t.get('bridge') in ('yes', 'viaduct') else 0, 'o': 1 if t.get('oneway') == 'yes' else 0, 'p': [[round(x, 1), round(z, 1)] for x, z in pts]})
json.dump({'origin': [LAT0, LON0], 'scale': K, 'ways': out}, open('src/game/osm-kb.json', 'w'), separators=(',', ':'))
print(len(out), 'ways', sum(len(w['p']) for w in out), 'points')
