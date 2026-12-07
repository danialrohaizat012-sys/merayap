// Builds public/models/props/atv.glb from an ATV FBX (4.9k tris, one 1024x512 colour atlas JPG): the FBXLoader needs a DOM, so this drives headless Chromium
// against the running dev server (npm run dev, default port 5199).
// Output: ~2.4 m long, faces -z, wheels on y = 0, texture downscaled to 512x256. Meshes: body, rack, and four wheels each in its own pivot group
// (wheel_fl, wheel_fr, wheel_rl, wheel_rr, pivot at the axle centre, tyre made round) so the game can spin and steer them. Tint-free: the atlas carries the red paint.
// Usage: node scripts/build-atv.cjs <ATV.FBX> <atlas.jpg> [out.glb]
const { chromium } = require('playwright'); const fs = require('fs');
const [fbx, jpg, out = 'public/models/props/atv.glb'] = process.argv.slice(2), PORT = process.env.PORT || 5199;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  await p.goto(`http://127.0.0.1:${PORT}/kb/?dev&nomerge`); await p.waitForTimeout(1500);
  const res = await p.evaluate(async ([fb, jp]) => {
    const T = await import('/node_modules/three/build/three.module.js'), { FBXLoader } = await import('/node_modules/three/examples/jsm/loaders/FBXLoader.js'), { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js'), { mergeVertices } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js');
    const o = new FBXLoader().parse(Uint8Array.from(atob(fb), c => c.charCodeAt(0)).buffer, ''); o.updateMatrixWorld(true);
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/jpeg;base64,' + jp; }), cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; cv.getContext('2d').drawImage(img, 0, 0, 512, 256);
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.flipY = false; // the FBX loader flips v; keep as sampled in the preview
    const texF = new T.CanvasTexture(cv); texF.colorSpace = T.SRGBColorSpace; texF.userData.mimeType = 'image/jpeg';
    const mat = new T.MeshStandardMaterial({ map: texF, roughness: .7, metalness: .1, side: T.DoubleSide }); void tex;
    const meshes = []; o.traverse(n => { if (n.isMesh) { n.geometry = n.geometry.clone(); n.geometry.applyMatrix4(n.matrixWorld); n.geometry.computeBoundingBox(); meshes.push(n); } });
    const K = 2.4 / 105, wheelsSrc = meshes.filter(m => !['Object009', 'Object005'].includes(m.name)), root = new T.Group(); root.name = 'Quad';
    // wheel centres from the outer 35% of each tyre (the inner part carries the suspension arm)
    const info = wheelsSrc.map(m => { const pa = m.geometry.attributes.position, v = new T.Vector3(), xs = []; for (let i = 0; i < pa.count; i++) xs.push(pa.getX(i)); const mx = Math.max(...xs), mn = Math.min(...xs), side = Math.sign((mx + mn) / 2), bb = new T.Box3(); for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); if (side > 0 ? v.x > mx - (mx - mn) * .35 : v.x < mn + (mx - mn) * .35) bb.expandByPoint(v); } const c = bb.getCenter(new T.Vector3()); return { m, c, side, front: c.z < 0 }; });
    const R = 14.8, ground = Math.min(...info.map(i => i.c.y - R)); // shift so tyre bottoms sit on y = 0
    const place = (g) => { g.translate(0, -ground, 0); g.scale(K, K, K); return g; };
    for (const m of meshes.filter(m => ['Object009', 'Object005'].includes(m.name))) { const g = place(m.geometry.clone()), mm = new T.Mesh(g, mat); mm.name = m.name === 'Object009' ? 'body' : 'rack'; root.add(mm); }
    const names = {};
    for (const i of info) {
      const g = i.m.geometry.clone(); g.translate(-i.c.x, -i.c.y, -i.c.z); g.scale(1, R / 13.345, R / 16.29); // make the tyre round (source is 26.7 high, 32.6 long)
      const pivot = new T.Group(), n = 'wheel_' + (i.front ? 'f' : 'r') + (i.side < 0 ? 'l' : 'r'); pivot.name = n; names[n] = 1;
      pivot.position.set(i.c.x * K, (i.c.y - ground) * K, i.c.z * K); const mm = new T.Mesh(mergeVertices(g.scale(K, K, K), .0005), mat); mm.name = n + '_mesh'; pivot.add(mm); root.add(pivot);
    }
    const sc = new T.Scene(); sc.add(root); const bb = new T.Box3().setFromObject(root);
    const glb = await new Promise((ok, no) => new GLTFExporter().parse(sc, ok, no, { binary: true })), u = new Uint8Array(glb); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
    return { b64: btoa(s), names: Object.keys(names), size: bb.getSize(new T.Vector3()).toArray(), min: bb.min.toArray() };
  }, [fs.readFileSync(fbx).toString('base64'), fs.readFileSync(jpg).toString('base64')]);
  fs.mkdirSync(out.replace(/[^/]+$/, '') || '.', { recursive: true }); fs.writeFileSync(out, Buffer.from(res.b64, 'base64')); console.log('wrote', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB', res.names, res.size.map(x => +x.toFixed(2)), res.min.map(x => +x.toFixed(2))); await b.close();
})();
