// Builds public/models/chibi/special_girl.glb from a static OBJ (T-pose, no rig): adds a skeleton, distance-based skin weights and
// Idle / Walk / Run clips, and shrinks the textures. Run with the dev server up and the OBJ + textures served from public/_girl (temporary):
//   PW=/path/to/node_modules/playwright node scripts/build-special-girl.cjs
// Licence of the source model: Free3D "Personal Use License" (author dudehtm). Remove from the game before any commercial release.
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 400, height: 400 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:5199/kb/?dev', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  const b64 = await p.evaluate(async () => {
    const T = window.__mk.THREE;
    const { OBJLoader } = await import('/node_modules/three/examples/jsm/loaders/OBJLoader.js');
    const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
    const { mergeVertices } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js');
    const txt = await (await fetch('/_girl/girl.obj')).text();
    const obj = new OBJLoader().parse(txt);
    // ---- textures, shrunk to 512 px
    const tex = async (file, opaque) => { const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/_girl/tex/' + file; });
      const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); if (opaque) { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); } g.drawImage(img, 0, 0, 512, 512);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.userData.mimeType = opaque ? 'image/jpeg' : 'image/png'; return t; };
    const tSkin = await tex('BOdy Skin Base Color.png', true), tFace = await tex('FACE Base Color apha.png', false), tTop = await tex('top color.png', true), tBot = await tex('bot color.jpg', true), tCol = await tex('COLORS.jpg', true);
    const mat = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .75, metalness: 0 }, o));
    const MATS = { Head: mat({ map: tSkin, color: '#FFC9B0' }), BOdy_Skin: mat({ map: tSkin, color: '#FFC9B0' }), FACE: mat({ map: tFace, alphaTest: .4 }), Hair: mat({ map: tCol, color: '#3A2620' }), Scarf: mat({ map: tCol, color: '#D6262E' }), Top: mat({ map: tTop, color: '#6A6A72' }), BOT: mat({ map: tBot, color: '#8A8A92' }) };
    // ---- skeleton (T-pose rest, y up, face +z); positions are world rest positions, converted to parent-relative below
    const J = { Hips: [0, .80, 0, null], Spine: [0, .98, 0, 'Hips'], Chest: [0, 1.15, 0, 'Spine'], Neck: [0, 1.28, 0, 'Chest'], Head: [0, 1.36, 0, 'Neck'],
      UpperArmL: [.11, 1.22, 0, 'Chest'], ForeArmL: [.40, 1.20, 0, 'UpperArmL'], HandL: [.62, 1.20, 0, 'ForeArmL'],
      UpperArmR: [-.11, 1.22, 0, 'Chest'], ForeArmR: [-.40, 1.20, 0, 'UpperArmR'], HandR: [-.62, 1.20, 0, 'ForeArmR'],
      UpperLegL: [.075, .80, 0, 'Hips'], LowerLegL: [.075, .41, 0, 'UpperLegL'], FootL: [.075, .08, 0, 'LowerLegL'],
      UpperLegR: [-.075, .80, 0, 'Hips'], LowerLegR: [-.075, .41, 0, 'UpperLegR'], FootR: [-.075, .08, 0, 'LowerLegR'] };
    const names = Object.keys(J), bones = names.map(n => { const b = new T.Bone(); b.name = n; return b; }), byName = Object.fromEntries(bones.map(b => [b.name, b]));
    names.forEach(n => { const [x, y, z, par] = J[n]; if (par) { const q = J[par]; byName[n].position.set(x - q[0], y - q[1], z - q[2]); byName[par].add(byName[n]); } else byName[n].position.set(x, y, z); });
    const rootBone = byName.Hips; rootBone.updateMatrixWorld(true);
    const skeleton = new T.Skeleton(bones);
    // segments used for the weights: [bone, from, to]
    const P = n => new T.Vector3(...J[n].slice(0, 3));
    const SEG = [['Hips', P('Hips'), P('Spine')], ['Spine', P('Spine'), P('Chest')], ['Chest', P('Chest'), P('Neck')], ['Neck', P('Neck'), P('Head')], ['Head', P('Head'), new T.Vector3(0, 1.62, 0)],
      ['UpperArmL', P('UpperArmL'), P('ForeArmL')], ['ForeArmL', P('ForeArmL'), P('HandL')], ['HandL', P('HandL'), new T.Vector3(.72, 1.2, 0)],
      ['UpperArmR', P('UpperArmR'), P('ForeArmR')], ['ForeArmR', P('ForeArmR'), P('HandR')], ['HandR', P('HandR'), new T.Vector3(-.72, 1.2, 0)],
      ['UpperLegL', P('UpperLegL'), P('LowerLegL')], ['LowerLegL', P('LowerLegL'), P('FootL')], ['FootL', P('FootL'), new T.Vector3(.075, .03, .12)],
      ['UpperLegR', P('UpperLegR'), P('LowerLegR')], ['LowerLegR', P('LowerLegR'), P('FootR')], ['FootR', P('FootR'), new T.Vector3(-.075, .03, .12)]];
    const idx = Object.fromEntries(names.map((n, i) => [n, i]));
    const distSeg = (pt, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, pt.clone().sub(a).dot(ab) / ab.lengthSq())); return pt.distanceTo(a.clone().addScaledVector(ab, t)); };
    const skinGeo = (geo, rigid, only) => {
      const pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = new T.Vector3();
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(pos, i); let list;
        if (rigid) list = [[idx[rigid], 1]];
        else { list = SEG.filter(s => !only || only.includes(s[0])).map(s => [idx[s[0]], 1 / Math.pow(distSeg(v, s[1], s[2]) + .02, 4)]); list.sort((a, b) => b[1] - a[1]); list = list.slice(0, 3); }
        const tot = list.reduce((a, q) => a + q[1], 0); list.forEach((q, k) => { si[i * 4 + k] = q[0]; sw[i * 4 + k] = q[1] / tot; });
      }
      geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    };
    const out = new T.Group(); out.name = 'SpecialGirl'; out.add(rootBone); const metas = [];
    obj.traverse(o => { if (o.isMesh) metas.push(o); });
    for (const o of metas) {
      const mname = Array.isArray(o.material) ? o.material[0].name : o.material.name; const nm = o.name;
      let geo = o.geometry.clone(); geo.deleteAttribute('normal'); geo = mergeVertices(geo, 1e-4); geo.computeVertexNormals(); // indexed: much smaller file
      const headLike = /head|hair|eyes|boca|ceja/i.test(nm), scarf = /scarf/i.test(nm);
      skinGeo(geo, headLike ? 'Head' : null, scarf ? ['Chest', 'Neck', 'Spine'] : null);
      const sm = new T.SkinnedMesh(geo, MATS[mname] || MATS.Top); sm.name = nm.replace(/[^A-Za-z0-9_]/g, '_'); sm.frustumCulled = false; out.add(sm); sm.bind(skeleton);
    }
    // ---- clips
    const Q = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z)), qm = (a, b) => a.clone().multiply(b);
    const clip = (name, dur, steps, fn) => { const times = [], tr = {}; for (let i = 0; i <= steps; i++) { const t = i / steps; times.push(t * dur); const pose = fn(t * Math.PI * 2, t); for (const [bn, q] of Object.entries(pose)) { (tr[bn] = tr[bn] || []).push(q.x, q.y, q.z, q.w); } }
      const tracks = Object.entries(tr).map(([bn, vals]) => new T.QuaternionKeyframeTrack(bn + '.quaternion', times, vals)); return new T.AnimationClip(name, dur, tracks); };
    const LOWER = 1.28; // arms from T-pose to hanging
    const arms = (w, swing, elbow) => ({
      UpperArmL: qm(Q(-swing, 0, 0), Q(0, 0, -LOWER)), UpperArmR: qm(Q(swing, 0, 0), Q(0, 0, LOWER)),
      ForeArmL: Q(0, -elbow, 0), ForeArmR: Q(0, elbow, 0) });
    const gait = (A, K, armA, elbow, bob, lean) => (w) => {
      const sL = Math.sin(w), sR = Math.sin(w + Math.PI), kL = Math.max(0, Math.cos(w)) * K, kR = Math.max(0, Math.cos(w + Math.PI)) * K;
      return Object.assign({
        Hips: Q(0, Math.sin(w) * .06, 0), Spine: Q(lean, -Math.sin(w) * .08, 0),
        UpperLegL: Q(-sL * A, 0, 0), LowerLegL: Q(kL, 0, 0), UpperLegR: Q(-sR * A, 0, 0), LowerLegR: Q(kR, 0, 0),
        FootL: Q(-kL * .3, 0, 0), FootR: Q(-kR * .3, 0, 0) }, arms(1, sR * armA, elbow));
    };
    const clips = [
      clip('Idle', 2.4, 12, (w) => Object.assign({ Spine: Q(Math.sin(w) * .012, 0, 0), Chest: Q(Math.sin(w) * .018, 0, 0), Head: Q(0, Math.sin(w * .5) * .05, 0) }, arms(1, 0, .12 + Math.sin(w) * .02))),
      clip('Walk', 1.0, 16, gait(.55, .8, .45, .25, .02, .03)),
      clip('Run', .62, 16, gait(.95, 1.5, .85, 1.0, .04, .14)),
    ];
    const ex = new GLTFExporter(); const buf = await new Promise((res, rej) => ex.parse(out, res, rej, { binary: true, animations: clips, onlyVisible: false }));
    let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s);
  });
  fs.writeFileSync('public/models/chibi/special_girl.glb', Buffer.from(b64, 'base64'));
  console.log('wrote', Buffer.from(b64, 'base64').length, 'bytes');
  await b.close();
})();
