// Small shared toolkit for the 3D mini games (UMK run, HRPZ ward): renderer setup, simple low-poly people, canvas labels. No assets to download.
import * as THREE from 'three';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rnd = (a, b) => a + Math.random() * (b - a);
export const pick = a => a[(Math.random() * a.length) | 0];
export const buzz = p => { try { navigator.vibrate?.(p); } catch (e) {} };
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .7, metalness: o.m ?? 0, ...(o.e ? { emissive: o.e, emissiveIntensity: o.ei ?? .6 } : {}), ...(o.t ? { transparent: true, opacity: o.o } : {}) });
export const box = (w, h, d, mat, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); p && p.add(m); return m; };
export const cyl = (rt, rb, h, mat, x, y, z, p, seg = 14) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); p && p.add(m); return m; };
export const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/** Renderer that fills `root`, kept in sync by a ResizeObserver. Returns { renderer, resize, dispose, onResize(fn) }. */
export function makeRenderer(root, exposure = 1.05) {
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none'; root.append(renderer.domElement);
  const subs = []; const resize = () => { const w = root.clientWidth || 390, h = root.clientHeight || 700; renderer.setSize(w, h, false); subs.forEach(f => f(w, h)); };
  const ro = new ResizeObserver(resize); ro.observe(root); resize();
  return { renderer, resize, onResize: f => { subs.push(f); f(root.clientWidth || 390, root.clientHeight || 700); }, dispose() { ro.disconnect(); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} } };
}

/** Low-poly person: legs and arms are pivots (rig.l1, l2, a1, a2) so a run or walk cycle is just rotation.x. */
export function person({ body = '#2E9D5B', skin = '#C99A6E', hair = '#2A1C14', tudung = null, bag = null, coat = null, scale = 1 } = {}) {
  const g = new THREE.Group(), s = M(skin, { r: .8 }), rig = {};
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.34, .5, 4, 10), M(coat || body)); torso.position.y = 1.15; g.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 14), s); head.position.y = 1.85; g.add(head);
  if (tudung) { const t = new THREE.Mesh(new THREE.SphereGeometry(.36, 16, 14), M(tudung)); t.scale.set(1, 1.08, 1.02); t.position.set(0, 1.86, -.03); g.add(t); const f = new THREE.Mesh(new THREE.SphereGeometry(.24, 14, 12), s); f.position.set(0, 1.84, .13); f.scale.set(1, 1.05, .8); g.add(f); const bib = new THREE.Mesh(new THREE.CapsuleGeometry(.4, .3, 4, 10), M(tudung)); bib.position.set(0, 1.42, -.02); bib.scale.set(1, 1, .75); g.add(bib); }
  else { const h2 = new THREE.Mesh(new THREE.SphereGeometry(.31, 16, 12, 0, Math.PI * 2, 0, Math.PI * .55), M(hair)); h2.position.set(0, 1.9, -.02); g.add(h2); }
  const mkLimb = (x, y, len, r, col) => { const p = new THREE.Group(); p.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), col); m.position.y = -len / 2 - r * .4; p.add(m); g.add(p); return p; };
  rig.l1 = mkLimb(-.17, .78, .5, .13, M('#2B3A55')); rig.l2 = mkLimb(.17, .78, .5, .13, M('#2B3A55'));
  rig.a1 = mkLimb(-.43, 1.5, .42, .1, M(coat || body)); rig.a2 = mkLimb(.43, 1.5, .42, .1, M(coat || body));
  if (bag) { const b = new THREE.Mesh(new THREE.BoxGeometry(.5, .6, .26), M(bag)); b.position.set(0, 1.2, -.34); g.add(b); }
  g.userData.rig = rig; g.scale.setScalar(scale); return g;
}
export const swing = (g, t, amp = .9) => { const r = g.userData.rig; if (!r) return; r.l1.rotation.x = Math.sin(t) * amp; r.l2.rotation.x = -Math.sin(t) * amp; r.a1.rotation.x = -Math.sin(t) * amp * .8; r.a2.rotation.x = Math.sin(t) * amp * .8; };

/** Sprite with a rounded label (and optional patience bar 0..1) drawn on a canvas. Call .userData.set(text, color, bar) to redraw. */
export function labelSprite(w = 256, h = 112, scale = 2.4) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })); sp.scale.set(scale, scale * h / w, 1); sp.renderOrder = 20;
  let last = '';
  sp.userData.set = (text, col = '#FFC93C', bar = -1, sub = '') => {
    const key = text + col + (bar < 0 ? 'x' : Math.round(bar * 24)) + sub; if (key === last) return; last = key; x.clearRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,247,230,.96)'; x.strokeStyle = col; x.lineWidth = 8; const r = 22; x.beginPath(); x.roundRect(6, 6, w - 12, h - (bar >= 0 ? 34 : 12), r); x.fill(); x.stroke();
    x.fillStyle = '#1A1B3A'; x.font = '800 40px "Baloo 2", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, (h - (bar >= 0 ? 34 : 12)) / 2 + 6);
    if (bar >= 0) { x.fillStyle = 'rgba(26,27,58,.8)'; x.beginPath(); x.roundRect(20, h - 26, w - 40, 16, 8); x.fill(); x.fillStyle = bar > .5 ? '#4ADE80' : bar > .25 ? '#FFC93C' : '#F0504A'; x.beginPath(); x.roundRect(20, h - 26, Math.max(8, (w - 40) * bar), 16, 8); x.fill(); }
    tex.needsUpdate = true;
  };
  return sp;
}
