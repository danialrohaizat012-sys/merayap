// Slims the chibi character packs (both CC0) for the game: Kenney "Mini Characters" and KayKit "Adventurers".
// Usage: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//        node scripts/build-chibi.mjs <kenney mini-characters dir> <kaykit Characters/gltf dir> [out dir]
// Output: public/models/chibi/kn_<x>.glb and kk_<Name>.glb, each with three clips named Idle, Walk, Run.
// KayKit weapons, capes and IK helper nodes are dropped; every other animation is dropped.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, resample, reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';

const [kn, kk, out = 'public/models/chibi'] = process.argv.slice(2);
if (!kn || !kk) { console.error('usage: node scripts/build-chibi.mjs <kenney dir> <kaykit gltf dir> [out dir]'); process.exit(1); }
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(out, { recursive: true });
const RENAME = { idle: 'Idle', walk: 'Walk', sprint: 'Run', Idle: 'Idle', Walking_A: 'Walk', Running_A: 'Run' };
const DROP_NODE = /^(Knife|Knife_Offhand|1H_|2H_|Throwable|.*Cape|.*Hat|.*Staff|.*Spellbook|.*Shield|.*Sword|.*Axe|.*Mug|.*Hood|.*Helmet|.*Badge|.*_Cape)/i;
let total = 0;
async function slim(file, name, kind) {
  const doc = await io.read(file), r = doc.getRoot();
  r.listAnimations().forEach(a => { const nn = RENAME[a.getName()]; if (nn) a.setName(nn); else { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); } });
  if (kind === 'kk') r.listNodes().forEach(n => { if (n.getMesh() && !n.getSkin() && DROP_NODE.test(n.getName())) n.dispose(); });
  if (kind === 'kk') r.listNodes().forEach(n => { if (n.getSkin() && /Cape|Hat|Hood|Staff|Helmet/i.test(n.getName())) { /* keep skinned parts that belong to the body */ } });
  r.listAccessors().forEach(a => { if (a.listParents().every(p => p.propertyType === 'Root')) a.dispose(); });
  await doc.transform(resample({ tolerance: 0.002 }), prune(), dedup(), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|TEXCOORD_\d+|WEIGHTS_\d+)$/, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const f = path.join(out, name + '.glb'); await io.write(f, doc); total += fs.statSync(f).size;
  console.log(f, (fs.statSync(f).size / 1024).toFixed(0) + ' KB', r.listAnimations().map(a => a.getName()).join('/'));
}
for (const s of ['female', 'male']) for (const k of 'abcdef') {
  // Kenney's colormap texture sits in a sibling folder; read it in place so the URI resolves, then it is embedded on write.
  await slim(path.join(kn, `character-${s}-${k}.glb`), `kn_${s[0]}${k}`, 'kn');
}
for (const n of ['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hooded']) await slim(path.join(kk, n + '.glb'), 'kk_' + n, 'kk');
console.log('total', (total / 1024 / 1024).toFixed(2), 'MB');
