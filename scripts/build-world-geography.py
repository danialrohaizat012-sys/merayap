"""Bake a north-up geographic terrain foundation from the checked-in geoBoundaries data.
Requires Shapely only when regenerating this small build-time JSON; not a game dependency.
The shared projection anchors the existing bridge to the real district border, while
the historic playable terrain and fishing bay are protected from the geographic clip.
"""
import json
from pathlib import Path
from shapely.geometry import Polygon, box

ROOT = Path(__file__).resolve().parents[1]
cells = json.loads((ROOT / 'src/data/kelantan.json').read_text())['cells']

def project(p):
    x, z = p
    # Same transform for both districts. Compress the north to keep existing coastal gameplay nearby.
    return [-58 + (x - 25.71) * 37, 1 + (z + 85.48) * (16 if z < -85.48 else 22)]

kb = Polygon([project(p) for p in cells['Kota Bharu']])
tumpat = Polygon([project(p) for p in cells['Tumpat']])
# Keep the existing city, west-bank approach, kart grounds, east spur, canal and river intact.
core = Polygon([(-130,-76),(260,-76),(260,76),(328,76),(328,185),
                (215,185),(215,275),(175,350),(-130,350)])
# Keep the old beach, jetty, moored fishing boats and nautical approach in open water.
bay = Polygon([(-210,-600),(330,-600),(285,-130),(245,-76),(-125,-76),(-175,-113)])
kb_ground = kb.union(core).difference(bay)
tumpat_ground = tumpat.difference(kb_ground).difference(bay)
# Administrative borders are not coastlines: neighboring land remains visible beyond them.
context_ground = box(-1500,-76,1500,1250).difference(kb_ground).difference(tumpat_ground)
assert core.difference(kb_ground).area < .001
assert kb.intersection(tumpat).area < .001
assert kb_ground.is_valid and tumpat_ground.is_valid and context_ground.is_valid

def ring(r):
    return [[round(x, 3), round(z, 3)] for x,z in r.coords[:-1]]
def polygons(g):
    if g.geom_type == 'Polygon':
        return [{'outer':ring(g.exterior),'holes':[ring(r) for r in g.interiors]}]
    return [p for sub in g.geoms if sub.geom_type == 'Polygon' for p in polygons(sub)]

data = {'source':'geoBoundaries (CC BY 4.0) via kelantan.json; shared compressed north-up projection; legacy gameplay footprint and coastal basin protected',
        'kbOutline':ring(kb.exterior),'tumpatOutline':ring(tumpat.exterior),
        'kbGround':polygons(kb_ground),'tumpatGround':polygons(tumpat_ground),
        'contextGround':polygons(context_ground)}
(ROOT/'src/data/world-geography.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
