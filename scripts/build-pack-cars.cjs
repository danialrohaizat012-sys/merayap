// Builds public/models/cars/{traffic_cars,shop_cars}.glb from the CGTrader "low poly cars vol 01" OBJ pack (ilkhom23, Royalty Free licence).
// The OBJ is 212 loose parts; scripts/lowpoly-cars-clusters.json lists which parts form each vehicle (grouped by touching bounding boxes).
// Each car: parts merged into one mesh sharing the 512 px colour-palette texture, vertex-cluster decimated, turned to face +x (the game's convention),
// centred, standing on y = 0. Needs the dev server up and, temporarily, public/_cars/{cars.obj, tex.jpg (the 512 px colour jpg), clusters.json (copy of scripts/lowpoly-cars-clusters.json)}.
//   node scripts/build-pack-cars.cjs
const { chromium } = require(process.env.PW || 'playwright'); const fs = require('fs');
const SETS = { // cluster index (from the contact sheet) -> key
  traffic: { sedan_maroon: 18, sedan_navy: 19, sedan_black: 31, pickup_yellow: 20, pickup_green: 21 },
  shop: { klasik_hijau: 22, jip_lama_kelabu: 16, jip_lama_biru: 17, coupe_oren: 23, coupe_baji: 28, muscle_teal: 27, muscle_hijau: 32, muscle_biru: 35, muscle_merah: 38,
    jip4_merah: 25, jip4_putih: 26, pik4_biru: 29, pik4_oren: 30, pik4_kuning: 33, pik4_kelabu: 34, pik4_hijau: 36, pik4_teal: 37 },
};
const CELL = { traffic: 70, shop: 95 };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:5199/kb/?dev&nomerge'); await p.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  for (const [set, map] of Object.entries(SETS)) {
    const b64 = await p.evaluate(async ([map, CELLN]) => {
      const T = window.__mk.THREE;
      const { OBJLoader } = await import('/node_modules/three/examples/jsm/loaders/OBJLoader.js');
      const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
      const { mergeGeometries } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js');
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = '/_cars/tex.jpg'; });
      const tex = new T.Texture(img); tex.needsUpdate = true; tex.colorSpace = T.SRGBColorSpace; tex.flipY = false; tex.userData.mimeType = 'image/jpeg';
      const mat = new T.MeshStandardMaterial({ map: tex, roughness: .8, metalness: 0 });
      const obj = new OBJLoader().parse(await (await fetch('/_cars/cars.obj')).text()), cl = await (await fetch('/_cars/clusters.json')).json();
      const by = {}; obj.traverse(m => { if (m.isMesh) by[m.name] = m; });
      const out = new T.Group(); out.name = 'Cars'; const info = {};
      for (const [key, ci] of Object.entries(map)) {
        const parts = cl[ci].map(n => by[n]).filter(Boolean), geos = [];
        const bx0 = new T.Box3(); parts.forEach(m => bx0.expandByObject(m)); const L = Math.max(...bx0.getSize(new T.Vector3()).toArray()), cell = L / CELLN;
        for (const m of parts) {
          const g0 = m.geometry, pos = g0.attributes.position, uv = g0.attributes.uv, n = pos.count, map2 = new Map(), np = [], nu = [], cnt = [], idx = new Uint32Array(n);
          for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) / cell) + ',' + Math.round(pos.getY(i) / cell) + ',' + Math.round(pos.getZ(i) / cell) + (uv ? ',' + Math.round(uv.getX(i) * 64) + ',' + Math.round(uv.getY(i) * 64) : ''); let j = map2.get(k); if (j === undefined) { j = np.length / 3; map2.set(k, j); np.push(0, 0, 0); nu.push(uv ? uv.getX(i) : 0, uv ? 1 - uv.getY(i) : 0); cnt.push(0); } np[j * 3] += pos.getX(i); np[j * 3 + 1] += pos.getY(i); np[j * 3 + 2] += pos.getZ(i); cnt[j]++; idx[i] = j; }
          for (let j = 0; j < cnt.length; j++) { np[j * 3] /= cnt[j]; np[j * 3 + 1] /= cnt[j]; np[j * 3 + 2] /= cnt[j]; }
          const seen = new Set(), ix = []; for (let i = 0; i < n; i += 3) { const a = idx[i], b2 = idx[i + 1], c = idx[i + 2]; if (a === b2 || b2 === c || a === c) continue; const kk = [a, b2, c].sort((x, y) => x - y).join('_'); if (seen.has(kk)) continue; seen.add(kk); ix.push(a, b2, c); }
          if (!ix.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(np, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(nu, 2)); g.setIndex(ix); g.computeVertexNormals(); geos.push(g);
        }
        const g = mergeGeometries(geos, false); g.rotateY(Math.PI / 2); g.scale(.92, .92, .92); g.computeBoundingBox(); const bb = g.boundingBox, c = bb.getCenter(new T.Vector3()); g.translate(-c.x, -bb.min.y, -c.z); g.computeBoundingBox();
        const mesh = new T.Mesh(g, mat); mesh.name = key; const sz = g.boundingBox.getSize(new T.Vector3()); mesh.userData = { len: +sz.x.toFixed(2), wid: +sz.z.toFixed(2), h: +sz.y.toFixed(2) }; out.add(mesh); info[key] = [g.index.count / 3 | 0, mesh.userData.len];
      }
      window.__info = info;
      const buf = await new Promise((res, rej) => new GLTFExporter().parse(out, res, rej, { binary: true }));
      let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s);
    }, [map, CELL[set]]);
    const buf = Buffer.from(b64, 'base64'); fs.writeFileSync(`public/models/cars/${set}_cars.glb`, buf);
    console.log(set, buf.length, 'bytes', JSON.stringify(await p.evaluate(() => window.__info)));
  }
  await b.close();
})();
