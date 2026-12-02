// Slims the Quaternius "Ultimate Modular Men / Women" packs (CC0) for the game.
// Usage: npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//        node scripts/build-chars.mjs <dir containing Male/ and Female/ GLBs> [out dir]
// Output: <S>_<Outfit>.glb = rig + four body parts (Head, Body, Legs, Feet), no animation;
//         <S>_rig.glb      = three clips (Idle, Walk, Run), rotation-only and resampled, shared by every outfit of that sex.
// Weapons/backpack props, the other 20 clips and the military outfits are dropped.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, dedup, resample, reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'node:fs';
import path from 'node:path';

const src = process.argv[2], out = process.argv[3] || 'public/models/chars';
if (!src) { console.error('usage: node scripts/build-chars.mjs <models dir> [out dir]'); process.exit(1); }
const KEEP_ANIMS = new Set(['Idle', 'Walk', 'Run']);
const ROOT_MOVERS = new Set(['Root', 'Body', 'Hips']); // only these keep translation; every other joint is rotation-only
const SKIP_OUTFITS = new Set(['Soldier', 'Swat']); // military looks are left out on purpose
const PROPS = new Set(['Pistol', 'Sword', 'Backpack']);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(out, { recursive: true });
let total = 0;
for (const [sex, tag] of [['Female', 'F'], ['Male', 'M']]) {
  for (const f of fs.readdirSync(path.join(src, sex)).filter(x => x.endsWith('.glb'))) {
    const name = f.replace('.glb', ''); if (SKIP_OUTFITS.has(name)) continue;
    const doc = await io.read(path.join(src, sex, f)), root = doc.getRoot();
    if (name === 'Casual' || name === 'Casual_2') { // one rig/clips file per sex
      const rig = await io.read(path.join(src, sex, f)), rr = rig.getRoot();
      rr.listAnimations().forEach(a => { if (!KEEP_ANIMS.has(a.getName())) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(x => x.dispose()); a.dispose(); } });
      rr.listNodes().forEach(n => { if (n.getMesh()) n.setMesh(null); n.setSkin(null); });
      rr.listAnimations().forEach(a => a.listChannels().forEach(c => { const pth = c.getTargetPath(), nm = c.getTargetNode()?.getName(); if (pth === 'scale' || (pth === 'translation' && !ROOT_MOVERS.has(nm))) { const smp = c.getSampler(); c.dispose(); if (smp && smp.listParents().every(q => q.propertyType === 'Root')) smp.dispose(); } }));
      rr.listAnimations().forEach(a => a.listSamplers().forEach(smp => { if (!a.listChannels().some(c => c.getSampler() === smp)) { a.removeSampler(smp); smp.dispose(); } }));
      rr.listAccessors().forEach(a => { if (a.listParents().every(q => q.propertyType === 'Root')) a.dispose(); });
      await rig.transform(resample({ tolerance: 0.002 }), prune(), dedup());
      const rf = path.join(out, `${tag}_rig.glb`); await io.write(rf, rig); total += fs.statSync(rf).size; console.log(rf, (fs.statSync(rf).size / 1024).toFixed(0) + ' KB');
    }
    root.listAnimations().forEach(a => { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(x => x.dispose()); a.dispose(); });
    root.listAccessors().forEach(a => { if (a.listParents().every(p => p.propertyType === 'Root')) a.dispose(); });
    root.listNodes().forEach(n => { if (PROPS.has(n.getName())) n.dispose(); });
    // POSITION stays float: quantizing it needs a node scale, which skinned meshes ignore (the model would shrink).
    // meshopt() would force it, so reorder + a limited quantize + the extension are applied by hand.
    await doc.transform(prune(), dedup(), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ pattern: /^(NORMAL|TEXCOORD_\d+|WEIGHTS_\d+)$/, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }));
    doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    const file = path.join(out, `${tag}_${name}.glb`); await io.write(file, doc); total += fs.statSync(file).size;
    console.log(file, (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
  }
}
console.log('total', (total / 1024 / 1024).toFixed(2), 'MB');
