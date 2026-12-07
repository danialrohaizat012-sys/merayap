// Builds public/models/kart/paddock_kart.glb from the CGTrader "3d Kart go" OBJ (Royalty Free licence, koushik-gallery): vertex-cluster decimation,
// parts grouped into a few materials (paint / paint2 are recoloured in the game). Needs the dev server up and the OBJ at public/_kart/kart.obj (temporary).
//   node scripts/build-paddock-kart.cjs
const { chromium } = require(process.env.PW || 'playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:5199/kb/?dev&nomerge'); await p.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  const b64 = await p.evaluate(async () => {
    const T = window.__mk.THREE;
    const { OBJLoader } = await import('/node_modules/three/examples/jsm/loaders/OBJLoader.js');
    const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js');
    const { mergeGeometries } = await import('/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js');
    const o = new OBJLoader().parse(await (await fetch('/_kart/kart.obj')).text());
    const bx = new T.Box3().setFromObject(o), L = Math.max(...bx.getSize(new T.Vector3()).toArray()), cell = L / 85, ctr = bx.getCenter(new T.Vector3()), K = 3 / L;
    const GROUP = { Object003: 'paint', Object016: 'paint', Object023: 'paint2', Object005: 'tyre', Object012: 'steel', Object020: 'steel', Object006: 'seat', Object004: 'white', Shape003: 'dark', Cylinder001: 'hub', Cylinder002: 'hub', Cylinder003: 'hub', Cylinder004: 'hub' };
    const COL = { paint: '#E03E36', paint2: '#9E1F1A', tyre: '#17171C', steel: '#8E939C', seat: '#1D1E26', white: '#F2EEE4', dark: '#2A2B33', hub: '#C9C2B6' };
    const by = {};
    o.traverse(m => {
      if (!m.isMesh) return; const pos = m.geometry.attributes.position, n = pos.count, map = new Map(), np = [], cnt = [], idx = new Uint32Array(n);
      for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) / cell) + ',' + Math.round(pos.getY(i) / cell) + ',' + Math.round(pos.getZ(i) / cell); let j = map.get(k); if (j === undefined) { j = np.length / 3; map.set(k, j); np.push(0, 0, 0); cnt.push(0); } np[j * 3] += pos.getX(i); np[j * 3 + 1] += pos.getY(i); np[j * 3 + 2] += pos.getZ(i); cnt[j]++; idx[i] = j; }
      for (let j = 0; j < cnt.length; j++) { np[j * 3] = (np[j * 3] / cnt[j] - ctr.x) * K; np[j * 3 + 1] = (np[j * 3 + 1] / cnt[j] - bx.min.y) * K; np[j * 3 + 2] = (np[j * 3 + 2] / cnt[j] - ctr.z) * K; }
      const seen = new Set(), ix = []; for (let i = 0; i < n; i += 3) { const a = idx[i], b2 = idx[i + 1], c = idx[i + 2]; if (a === b2 || b2 === c || a === c) continue; const key = [a, b2, c].sort((x, y) => x - y).join('_'); if (seen.has(key)) continue; seen.add(key); ix.push(a, b2, c); }
      if (!ix.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(np, 3)); g.setIndex(ix); g.computeVertexNormals();
      (by[GROUP[m.name] || 'dark'] = by[GROUP[m.name] || 'dark'] || []).push(g);
    });
    const out = new T.Group(); out.name = 'PaddockKart'; let tris = 0;
    for (const [k, list] of Object.entries(by)) { const g = mergeGeometries(list, false); tris += g.index.count / 3; const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: COL[k], roughness: k === 'tyre' ? .9 : .4, metalness: k === 'steel' || k === 'hub' ? .7 : .15, side: T.DoubleSide })); m.name = k; m.material.name = k; out.add(m); }
    console.log && 0; window.__tris = tris;
    const buf = await new Promise((res, rej) => new GLTFExporter().parse(out, res, rej, { binary: true }));
    let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s);
  });
  const buf = Buffer.from(b64, 'base64'); fs.writeFileSync('public/models/kart/paddock_kart.glb', buf);
  console.log('wrote', buf.length, 'bytes', await p.evaluate(() => window.__tris), 'tris');
  await b.close();
})();
