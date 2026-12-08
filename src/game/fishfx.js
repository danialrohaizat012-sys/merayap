// 3D effects for the cast net (Jala) and the trap (Bubu): flying/spreading net, splash drops, ripples, haul-in, floating "+3 Udang" chips.
// Everything is driven by update(dt) from the city loop; each effect is a small timeline that calls back when it ends.
import * as THREE from 'three';

let netTex = null;
function netTexture() {
  if (netTex) return netTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(245,240,225,.95)'; g.lineWidth = 3;
  for (let r = 28; r < 128; r += 24) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.cos(a * Math.PI / 8) * 126, 128 + Math.sin(a * Math.PI / 8) * 126); g.stroke(); }
  g.fillStyle = 'rgba(60,70,80,.18)'; g.beginPath(); g.arc(128, 128, 126, 0, Math.PI * 2); g.fill();
  netTex = new THREE.CanvasTexture(c); netTex.colorSpace = THREE.SRGBColorSpace; return netTex;
}
function buildNet() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: netTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; g.add(disc);
  const lead = new THREE.MeshStandardMaterial({ color: '#7A7F86', roughness: .6, metalness: .4, flatShading: true });
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, w = new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 5), lead); w.position.set(Math.cos(a) * .98, .02, Math.sin(a) * .98); g.add(w); }
  return g;
}

export function createFx(parent, { onSplash } = {}) {
  const list = [];
  const add = fx => { list.push(fx); return fx; };
  const ripples = [], drops = [];
  const ringGeo = new THREE.RingGeometry(.82, 1, 32); ringGeo.rotateX(-Math.PI / 2);
  const dropGeo = new THREE.SphereGeometry(.07, 6, 5);

  function ripple(x, y, z, size = 2.2, delay = 0) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#E8F4FF', transparent: true, opacity: 0, depthWrite: false }));
    m.position.set(x, y + .04, z); m.scale.setScalar(.2); m.visible = false; parent.add(m);
    add({ t: -delay, dur: 1.3, tick(k) { m.visible = true; m.scale.setScalar(.2 + k * size); m.material.opacity = (1 - k) * .75; }, end() { parent.remove(m); m.material.dispose(); } });
  }
  function splash(x, y, z, n = 10, power = 1) {
    if (onSplash) onSplash(power > 1.2);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(dropGeo, new THREE.MeshBasicMaterial({ color: '#DDF0FF', transparent: true })); parent.add(m);
      const a = Math.random() * Math.PI * 2, sp = (.8 + Math.random() * 1.6) * power, vy = (2.4 + Math.random() * 2.2) * power;
      add({ t: 0, dur: .8, x: x, y: y + .1, z: z, tick(k, dt) { this.x += Math.cos(a) * sp * dt; this.z += Math.sin(a) * sp * dt; this.y += (vy - 9.5 * k * this.dur) * dt; m.position.set(this.x, Math.max(y, this.y), this.z); m.material.opacity = 1 - k; }, end() { parent.remove(m); m.material.dispose(); } });
    }
    ripple(x, y, z, 2.4 * power); ripple(x, y, z, 3.6 * power, .18);
  }
  // floating text chips ("+3 Udang") that rise from the middle of the screen
  let cssDone = false;
  function pop(text, i = 0) {
    if (!cssDone) { cssDone = true; const st = document.createElement('style'); st.textContent = '.fxpop{position:fixed;left:50%;top:46%;z-index:60;transform:translate(-50%,0);background:#FFF7E6;color:#1A1B3A;border:3px solid #1A1B3A;border-radius:14px;padding:6px 14px;font:800 18px "Baloo 2",system-ui,sans-serif;box-shadow:0 3px 0 #1A1B3A;pointer-events:none;opacity:0;animation:fxpop 1.9s ease-out forwards}@keyframes fxpop{0%{opacity:0;transform:translate(-50%,16px) scale(.7)}15%{opacity:1;transform:translate(-50%,0) scale(1.08)}30%{transform:translate(-50%,-6px) scale(1)}100%{opacity:0;transform:translate(-50%,-90px) scale(1)}}'; document.head.appendChild(st); }
    const d = document.createElement('div'); d.className = 'fxpop'; d.textContent = text; d.style.animationDelay = (i * .35) + 's'; d.style.marginTop = (i * 4) + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 2400 + i * 350);
  }

  /** Throw the cast net from `from` (hand) to `to` on the water at height wy. cb: { land(), done() } */
  function tossNet(from, to, wy, cb = {}) {
    const net = buildNet(); parent.add(net);
    const dist = Math.hypot(to.x - from.x, to.z - from.z), arc = 1.6 + dist * .16, T1 = .95 + dist * .03, T2 = .45, T3 = 1.0, T4 = .9 + dist * .04; // flight, sink, settle, haul
    let landed = false, sunk = false;
    add({ t: 0, dur: T1 + T2 + T3 + T4,
      tick(k, dt) {
        const t = k * this.dur;
        if (t < T1) { // arc: spins and opens as it flies
          const u = t / T1, e = 1 - (1 - u) * (1 - u);
          net.position.set(from.x + (to.x - from.x) * u, from.y + (to.y + .1 - from.y) * u + Math.sin(u * Math.PI) * arc, from.z + (to.z - from.z) * u);
          net.scale.setScalar(.3 + e * 2.9); net.rotation.set(Math.sin(u * 6) * .25 * (1 - u), u * 9 * (1 - u), Math.cos(u * 5) * .2 * (1 - u));
        } else if (t < T1 + T2) { // lands flat on the water and starts to sink
          if (!landed) { landed = true; net.rotation.set(0, net.rotation.y, 0); net.scale.setScalar(3.2); splash(to.x, wy, to.z, 22, 1.7); if (cb.land) cb.land(); }
          const u = (t - T1) / T2; net.position.set(to.x, wy + .08 - u * .25, to.z); net.scale.setScalar(3.2 - u * .5);
        } else if (t < T1 + T2 + T3) { // under water: dull, pulses
          const u = (t - T1 - T2) / T3; net.position.set(to.x, wy - .22 - Math.sin(u * Math.PI) * .05, to.z); net.scale.setScalar(2.7 - u * .6);
          if (!sunk && u > .5) { sunk = true; ripple(to.x, wy, to.z, 1.6); }
        } else { // hauled back, dripping, toward the thrower
          const u = (t - T1 - T2 - T3) / T4, e = u * u * (3 - 2 * u);
          net.position.set(to.x + (from.x - to.x) * e, wy - .2 + (from.y - wy + .2) * e + Math.sin(e * Math.PI) * .6, to.z + (from.z - to.z) * e); net.scale.setScalar(2.1 * (1 - e) + .15);
          if (Math.random() < dt * 14) splash(net.position.x, wy, net.position.z, 1, .5);
        }
      },
      end() { parent.remove(net); net.traverse(o => { if (o.material && o.material.map !== netTex) o.material.dispose(); if (o.geometry) o.geometry.dispose(); }); if (cb.done) cb.done(); } });
  }

  /** Drop the trap into the water in an arc (it stays at `to`; the caller keeps its own mesh and we move it). */
  function dropMesh(mesh, from, to, wy, cb = {}) {
    parent.add(mesh); const dist = Math.hypot(to.x - from.x, to.z - from.z), arc = 1.4 + dist * .14, T = .8 + dist * .03;
    add({ t: 0, dur: T + .5, tick(k) { const t = k * this.dur; if (t < T) { const u = t / T; mesh.position.set(from.x + (to.x - from.x) * u, from.y + (to.y - from.y) * u + Math.sin(u * Math.PI) * arc, from.z + (to.z - from.z) * u); mesh.rotation.z = u * 3; } else { const u = (t - T) / .5; mesh.rotation.z = 3; mesh.position.set(to.x, wy + .35 - Math.sin(u * Math.PI) * .25 - u * .3, to.z); if (!this.hit) { this.hit = true; splash(to.x, wy, to.z, 14, 1.3); } } }, end() { if (cb.done) cb.done(); } });
  }
  /** Lift the trap out of the water to the player, dripping. */
  function haulMesh(mesh, from, to, wy, cb = {}) {
    const T = 1.2 + Math.hypot(to.x - from.x, to.z - from.z) * .04; splash(from.x, wy, from.z, 12, 1.2);
    add({ t: 0, dur: T, tick(k, dt) { const e = k * k * (3 - 2 * k); mesh.position.set(from.x + (to.x - from.x) * e, wy + .3 + (to.y - wy - .3) * e + Math.sin(e * Math.PI) * 1.2, from.z + (to.z - from.z) * e); mesh.rotation.z = Math.sin(k * 12) * .25 * (1 - k); if (Math.random() < dt * 16) splash(mesh.position.x, wy, mesh.position.z, 1, .4); }, end() { parent.remove(mesh); if (cb.done) cb.done(); } });
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const f = list[i]; f.t += dt; if (f.t < 0) continue;
      const k = Math.min(1, f.t / f.dur); f.tick(k, dt);
      if (k >= 1) { list.splice(i, 1); f.end && f.end(); }
    }
  }
  return { update, tossNet, dropMesh, haulMesh, splash, ripple, pop, busy: () => list.length > 0 };
}
