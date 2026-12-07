# Slims a rod GLB: keeps geometry + base-colour texture only (resized to 512 px JPEG), drops normal / metal-rough maps.
# Usage: python3 scripts/slim-rod.py <in.glb> <out.glb>
import json, struct, sys, io
from PIL import Image
src, out = sys.argv[1:3]
b = open(src, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20+jl]); BIN = b[20+jl+8:]
def bv(i): v = J['bufferViews'][i]; o = v.get('byteOffset', 0); return BIN[o:o+v['byteLength']]
bc = next(i for i, im in enumerate(J['images']) if im['name'].endswith('_BC'))
img = Image.open(io.BytesIO(bv(J['images'][bc]['bufferView']))).convert('RGB'); img.thumbnail((512, 512))
jb = io.BytesIO(); img.save(jb, 'JPEG', quality=85); jpg = jb.getvalue()
keep = sorted({J['bufferViews'].index(v) for v in J['bufferViews']} - {im['bufferView'] for im in J['images']})
newbin = b''; nv = []; remap = {}
for i in keep:
    d = bv(i); pad = (-len(newbin)) % 4; newbin += b'\0' * pad
    v = dict(J['bufferViews'][i]); v['byteOffset'] = len(newbin); remap[i] = len(nv); nv.append(v); newbin += d
newbin += b'\0' * ((-len(newbin)) % 4); jv = {'buffer': 0, 'byteOffset': len(newbin), 'byteLength': len(jpg)}; newbin += jpg + b'\0' * ((-len(jpg)) % 4); nv.append(jv)
for a in J['accessors']:
    if 'bufferView' in a: a['bufferView'] = remap[a['bufferView']]
J['bufferViews'] = nv; J['images'] = [{'bufferView': len(nv) - 1, 'mimeType': 'image/jpeg'}]
J['textures'] = [{'source': 0, 'sampler': J['textures'][0].get('sampler')} if 'sampler' in J['textures'][0] else {'source': 0}]
for m in J['materials']:
    pb = m.setdefault('pbrMetallicRoughness', {}); pb['baseColorTexture'] = {'index': 0}; pb['metallicFactor'] = .3; pb['roughnessFactor'] = .6; pb.pop('metallicRoughnessTexture', None); m.pop('normalTexture', None)
J['buffers'] = [{'byteLength': len(newbin)}]
js = json.dumps(J, separators=(',', ':')).encode(); js += b' ' * ((-len(js)) % 4)
open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(newbin)) + struct.pack('<I', len(js)) + b'JSON' + js + struct.pack('<I', len(newbin)) + b'BIN\0' + newbin)
print(len(b) // 1024, '->', (12 + 16 + len(js) + len(newbin)) // 1024, 'KB')
