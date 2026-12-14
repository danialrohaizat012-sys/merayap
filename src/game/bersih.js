// "Bersihkan KB": recurring open-world clean-up activity (Bab 2 / Bab 3).
// Tin and botol appear around the player in the city and are picked up by walking over them.
// Semak grow on the Pasir Tumboh tali air banks and are cut with a button.
// Everything here is client-side progress only: rewards are small Pitis (no cash value, no vouchers).
import * as THREE from 'three';

const TIN_NEAR = 12, TIN_FAR = 46, TIN_MAX = 12, TIN_EVERY = 5, PICK_R = 1.7;
const SEMAK_MAX = 6, SEMAK_EVERY = 9, SEMAK_RING = 55, CUT_R = 2.6;
const PITIS = { tin: 2, semak: 3 }, DAY_CAP = 150; // Pitis a player can earn from this per day

export function createBersih({ parent, mat, S, save, blocked, canalDist, canalHalf, onChange, sfx, toast, T_ }) {
  const group = new THREE.Group(); group.userData.dyn = true; parent.add(group);
  const tinGeo = new THREE.CylinderGeometry(.22, .22, .5, 8), botGeo = new THREE.CylinderGeometry(.16, .2, .62, 8);
  const tinM = [mat('#C9CFD6', { emissive: '#7A8087', emissiveIntensity: .35 }), mat('#E2553B', { emissive: '#8A2A1A', emissiveIntensity: .35 })];
  const botM = mat('#7CC8E8', { emissive: '#3C7F9C', emissiveIntensity: .4, transparent: true, opacity: .9 });
  const busGeo = new THREE.IcosahedronGeometry(.95, 0);
  const busM = [mat('#3F7D3C'), mat('#56994A'), mat('#2F6A38')];
  const ringGeo = new THREE.RingGeometry(.55, .75, 20).rotateX(-Math.PI / 2), ringM = new THREE.MeshBasicMaterial({ color: '#FFD84A', transparent: true, opacity: .75, depthWrite: false });
  const tins = [], bushes = [];
  let tTin = 2, tBush = 3, active = false;

  const st = () => { const f = S().flags; return f.bersih || (f.bersih = { tin: 0, semak: 0, day: '', earned: 0 }); };
  const day = () => new Date().toDateString();
  function earn(kind) {
    const b = st(), d = day(); if (b.day !== d) { b.day = d; b.earned = 0; }
    const gain = Math.max(0, Math.min(PITIS[kind], DAY_CAP - b.earned));
    b.earned += gain; if (gain) S().kupang += gain; return gain;
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  function spawnTin(p) {
    for (let k = 0; k < 14; k++) {
      const a = Math.random() * Math.PI * 2, r = rnd(TIN_NEAR, TIN_FAR), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (blocked(x, z, .7, .7)) continue;
      const bottle = Math.random() < .4, m = new THREE.Mesh(bottle ? botGeo : tinGeo, bottle ? botM : tinM[Math.random() < .5 ? 0 : 1]);
      m.position.set(x, bottle ? .31 : .25, z); m.rotation.z = Math.PI / 2 * (Math.random() < .5 ? 1 : 0) + rnd(-.3, .3); m.rotation.y = Math.random() * 6;
      m.castShadow = false; const ring = new THREE.Mesh(ringGeo, ringM); ring.position.set(x, .06, z);
      group.add(m, ring); tins.push({ m, ring, ph: Math.random() * 6 }); return true;
    }
    return false;
  }
  function spawnBush(p) {
    for (let k = 0; k < 200; k++) { // rejection sampling: the bank strip is a thin band, so most tries miss
      const a = Math.random() * Math.PI * 2, r = rnd(6, SEMAK_RING), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, cd = canalDist(x, z);
      if (cd < canalHalf + 1.6 || cd > canalHalf + 4.6 || blocked(x, z, 1, 1)) continue;
      if (bushes.some(b => Math.hypot(b.g.position.x - x, b.g.position.z - z) < 3)) continue;
      const g = new THREE.Group(); g.position.set(x, 0, z);
      for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(busGeo, busM[i]); s.position.set((i - 1) * .8, .7 + (i % 2) * .15, (i % 2) * .5 - .2); s.scale.setScalar(.75 + i * .12); s.castShadow = false; g.add(s); }
      g.rotation.y = Math.random() * 6; group.add(g); bushes.push({ g }); return true;
    }
    return false;
  }
  const drop = (arr, i, objs) => { const o = arr[i]; objs.forEach(k => group.remove(o[k])); arr.splice(i, 1); };

  function collectTin(i) {
    drop(tins, i, ['m', 'ring']); const b = st(); b.tin++; const gain = earn('tin');
    sfx.card && sfx.card(); if (b.tin % 5 === 0) toast(T_('Tin dan botol dikutip') + ': ' + b.tin + (gain ? ' · +' + gain + ' Pitis' : ''), 2.2);
    save(); onChange();
  }
  const nearBush = p => { let best = -1, bd = CUT_R; bushes.forEach((o, i) => { const d = Math.hypot(o.g.position.x - p.x, o.g.position.z - p.z); if (d < bd) { bd = d; best = i; } }); return best; };
  function cut(p) {
    const i = nearBush(p); if (i < 0) return false;
    drop(bushes, i, ['g']); const b = st(); b.semak++; const gain = earn('semak');
    sfx.snap && sfx.snap(); toast(T_('Semak ditebas') + ': ' + b.semak + (gain ? ' · +' + gain + ' Pitis' : ''), 2); save(); onChange(); return true;
  }
  function clear() { tins.splice(0).forEach(o => { group.remove(o.m); group.remove(o.ring); }); bushes.splice(0).forEach(o => group.remove(o.g)); }

  return {
    group,
    // enable only after Bab 1 and while walking in the city
    setActive(on) { if (active && !on) clear(); active = on; group.visible = on; },
    canCut(p) { return active && nearBush(p) >= 0; },
    cut,
    update(dt, p, walking, t) {
      if (!active) return;
      tTin -= dt; tBush -= dt;
      // refill quickly while the area is empty, then slowly (the world is never static, but never a pile either)
      if (tTin <= 0) { tTin = tins.length < 5 ? .8 : TIN_EVERY * rnd(.7, 1.3); if (tins.length < TIN_MAX) spawnTin(p); }
      if (tBush <= 0) { const near = canalDist(p.x, p.z) < SEMAK_RING + canalHalf; tBush = near && bushes.length < 3 ? 1 : SEMAK_EVERY; if (bushes.length < SEMAK_MAX && near) spawnBush(p); }
      for (let i = tins.length - 1; i >= 0; i--) {
        const o = tins[i], d = Math.hypot(o.m.position.x - p.x, o.m.position.z - p.z);
        if (d > TIN_FAR + 20) { drop(tins, i, ['m', 'ring']); continue; } // left behind: recycle slot
        if (walking && d < PICK_R) { collectTin(i); continue; }
        o.ring.scale.setScalar(1 + Math.sin(t * 3 + o.ph) * .12);
      }
      for (let i = bushes.length - 1; i >= 0; i--) { const g = bushes[i].g; if (Math.hypot(g.position.x - p.x, g.position.z - p.z) > SEMAK_RING + 25) drop(bushes, i, ['g']); }
    },
    counts: () => { const b = st(); return { tin: b.tin | 0, semak: b.semak | 0 }; },
  };
}
