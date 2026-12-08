// Reachability scan for the city map. Needs the dev server (npm run dev -- --port 5199) and Playwright.
// Flood-fills the walkable grid from the player's start with the same footprint the game uses (blockedFootprint, 1.1 radius)
// and reports every POI entrance (`at`) or position the player cannot reach. Usage: node scripts/check-reach.cjs [baseUrl]
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:5199';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage();
  await p.addInitScript(([s]) => { localStorage.setItem('merayapkb-v1', s); localStorage.setItem('merayap_seen_ver', '99'); }, [JSON.stringify({ kupang: 100, stamps: [], watak: 'perantau', arrival: 'bas', mission: 1, bag: true, items: [], flags: { introSeen: true, homeDone: true }, look: { style: 'kn', sex: 'l', skin: 3, hair: 'pendek', hc: 0 } })]);
  await p.goto(base + '/kb/?open=1&dev&nomerge', { waitUntil: 'load' }); await p.waitForTimeout(4500);
  await p.evaluate(() => document.getElementById('contBtn').click()); await p.waitForFunction(() => window.__mk, null, { timeout: 40000 }); await p.waitForTimeout(5000);
  const r = await p.evaluate(() => {
    const m = window.__mk, STEP = 1, X0 = -95, X1 = 312, Z0 = -83, Z1 = 345, nx = Math.ceil((X1 - X0) / STEP), nz = Math.ceil((Z1 - Z0) / STEP);
    const key = (i, j) => i * nz + j, seen = new Uint8Array(nx * nz), blocked = new Uint8Array(nx * nz);
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) blocked[key(i, j)] = m.bf(X0 + i * STEP, Z0 + j * STEP, 1.1, 1.1) ? 1 : 0;
    const sx = m.player.position.x, sz = m.player.position.z; let si = Math.round((sx - X0) / STEP), sj = Math.round((sz - Z0) / STEP);
    if (blocked[key(si, sj)]) { const w = m.nearestWalkable(sx, sz); si = Math.round((w[0] - X0) / STEP); sj = Math.round((w[1] - Z0) / STEP); }
    const q = [[si, sj]]; seen[key(si, sj)] = 1;
    while (q.length) { const [i, j] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= nx || c >= nz || seen[key(a, c)] || blocked[key(a, c)]) continue; seen[key(a, c)] = 1; q.push([a, c]); } }
    const ok = (x, z) => { const i = Math.round((x - X0) / STEP), j = Math.round((z - Z0) / STEP); return i >= 0 && j >= 0 && i < nx && j < nz && !!seen[key(i, j)]; };
    // a point counts as reachable when some cell within 2.5 units has been reached
    const near = (x, z) => { for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) if (ok(x + dx, z + dz)) return true; return false; };
    const bad = [], total = m.POIS.length;
    for (const poi of m.POIS) { const at = poi.at || [poi.pos.x, poi.pos.z]; if (!near(at[0], at[1])) bad.push({ name: poi.name, at: at.map(v => +v.toFixed(1)), game: poi.game }); }
    let walk = 0; for (let k = 0; k < seen.length; k++) walk += seen[k];
    return { start: [sx, sz].map(v => +v.toFixed(1)), walkableCells: walk, pois: total, unreachable: bad };
  });
  console.log(JSON.stringify(r, null, 1)); await b.close(); process.exit(r.unreachable.length ? 1 : 0);
})();
