// Kelantan-style fishing boat (bot nelayan): a lofted wooden hull in bright paint, open working deck, a small wheelhouse with a red roof,
// an outboard engine, crates, floats, rod holders and a lantern. Origin = waterline amidships, bow toward +z. Procedural, no downloads.
import * as THREE from 'three';

const L = 9.4, B = 2.7, ST = 13, PTS = 8; // length, beam, stations along the hull, points per half section
const halfBeam = u => (B / 2) * (u < .12 ? .78 + u / .12 * .22 : u < .6 ? 1 : Math.max(.04, 1 - Math.pow((u - .6) / .4, 1.7)));
const sheerY = u => .86 + .5 * Math.pow(u, 2.6) - .06 * Math.sin(u * Math.PI);
const keelY = u => -.46 + (u > .66 ? Math.pow((u - .66) / .34, 1.6) * .5 : 0);

function hullGeometry(cols) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  const sec = [];
  for (let i = 0; i < ST; i++) {
    const u = i / (ST - 1), z = -L / 2 + u * L, b = halfBeam(u), k = keelY(u), sh = sheerY(u), row = [];
    for (let j = 0; j < PTS; j++) { // from the keel line up to the gunwale, round bilge
      const s = j / (PTS - 1), x = b * Math.sin(s * Math.PI / 2), y = k + (sh - k) * (1 - Math.cos(s * Math.PI / 2) * .02 - (1 - s) * .02) * Math.pow(s, .82);
      row.push([x, y, z]);
    }
    sec.push(row);
  }
  const colorAt = y => y < -.05 ? cols.bottom : y < .12 ? cols.stripe : y > sheerY(.5) - .1 ? cols.rail : cols.hull;
  const push = (x, y, z) => { pos.push(x, y, z); c.set(colorAt(y)); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  const ids = [];
  for (let i = 0; i < ST; i++) { const r = []; for (let j = PTS - 1; j >= 0; j--) r.push(push(-sec[i][j][0], sec[i][j][1], sec[i][j][2])); for (let j = 0; j < PTS; j++) r.push(push(sec[i][j][0], sec[i][j][1], sec[i][j][2])); ids.push(r); }
  const n = PTS * 2;
  for (let i = 0; i < ST - 1; i++) for (let j = 0; j < n - 1; j++) { const a = ids[i][j], b = ids[i][j + 1], d = ids[i + 1][j], e = ids[i + 1][j + 1]; idx.push(a, b, d, b, e, d); }
  // transom (flat stern)
  const t0 = ids[0]; for (let j = 1; j < n - 1; j++) idx.push(t0[0], t0[j + 1], t0[j]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function deckGeometry() { // inside the hull at deck height, following the half beam
  const y = .36, sh = new THREE.Shape(), pts = []; for (let i = 0; i < ST; i++) { const u = i / (ST - 1); pts.push([-L / 2 + u * L, halfBeam(u) * .9]); }
  sh.moveTo(pts[0][0], -pts[0][1]); pts.forEach(p => sh.lineTo(p[0], -p[1])); for (let i = ST - 1; i >= 0; i--) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
  const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); g.translate(0, y, 0); return g;
}
function plankTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#A5784A'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(${i % 2 ? '60,36,16' : '255,230,190'},.16)`; g.fillRect(0, i * 16, 128, 16); g.fillStyle = 'rgba(40,24,10,.5)'; g.fillRect(0, i * 16, 128, 1.5); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t;
}
function nameTexture(name) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.clearRect(0, 0, 256, 64); g.fillStyle = '#FFF8E6'; g.font = '800 40px Arial Black,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 34);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** opts: { hull, stripe, rail, bottom, roof, cabin, name, lamp }. Returns a THREE.Group with .userData = { prop, lamp }. */
export function buildFishingBoat(o = {}) {
  const cols = { hull: o.hull || '#1F6FB5', stripe: o.stripe || '#F4F1E6', rail: o.rail || '#F4F1E6', bottom: o.bottom || '#8A2B25' };
  const g = new THREE.Group(), M = (c, r = .8, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, flatShading: true, ...extra });
  const hull = new THREE.Mesh(hullGeometry(cols), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, flatShading: true, side: THREE.DoubleSide })); g.add(hull);
  const dm = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: .9 }); const deck = new THREE.Mesh(deckGeometry(), dm); deck.material.map.repeat.set(5, 1); deck.material.map.needsUpdate = true; g.add(deck);
  const box = (w, h, d, m, x, y, z, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.x = rx; g.add(b); return b; };
  // wheelhouse + red roof + windows
  const cab = o.cabin || '#F4F1E6';
  box(1.7, 1.25, 1.9, M(cab, .7), 0, .98, 1.15); box(2.05, .12, 2.5, M(o.roof || '#C9352E', .6), 0, 1.66, 1.2);
  const glass = M('#1D2A38', .2, { metalness: .4 });
  box(1.5, .5, .05, glass, 0, 1.12, 2.12); box(.05, .46, 1.3, glass, .87, 1.12, 1.15); box(.05, .46, 1.3, glass, -.87, 1.12, 1.15);
  box(.5, .9, .05, M('#7A5232'), 0, .8, .18); // door at the back of the cabin
  // bow rail posts and gunwale rope
  const post = M('#E9E2CC', .8); for (const s of [-1, 1]) for (const u of [.2, .4, .6, .8]) { const z = -L / 2 + u * L, p = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .36, 5), post); p.position.set(s * halfBeam(u) * .98, sheerY(u) + .1, z); g.add(p); }
  // outboard engine on the transom
  const eng = new THREE.Group(); eng.position.set(0, .55, -L / 2 - .05); g.add(eng);
  const em = M('#2A2D33', .5, { metalness: .3 }); const cowl = new THREE.Mesh(new THREE.BoxGeometry(.55, .6, .7), em); cowl.position.set(0, .2, -.2); eng.add(cowl);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(.58, .12, .74), M('#D63A2F', .5)); cap.position.set(0, .52, -.2); eng.add(cap);
  const leg = new THREE.Mesh(new THREE.BoxGeometry(.22, 1.0, .34), em); leg.position.set(0, -.45, -.3); eng.add(leg);
  const prop = new THREE.Mesh(new THREE.BoxGeometry(.5, .06, .1), M('#B8BCC4', .4, { metalness: .6 })); prop.position.set(0, -.88, -.5); eng.add(prop);
  const tiller = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .9, 5), em); tiller.rotation.x = 1.35; tiller.position.set(0, .45, .45); eng.add(tiller);
  // crates, net, floats, rods, lantern pole
  box(.55, .32, .4, M('#2F8FC4'), .55, .55, -2.4); box(.55, .32, .4, M('#E8EEF2'), -.5, .55, -2.2); box(.5, .3, .4, M('#2F8FC4'), .55, .55, -1.8);
  const net = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), M('#4C7A52', 1)); net.scale.set(1.2, .7, 1); net.position.set(-.55, .38, -1.3); g.add(net);
  for (let i = 0; i < 6; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(.1, 7, 5), M(i % 2 ? '#FF8A1F' : '#F5F2E6', .5)); f.position.set(-.55 + (i % 3) * .2 - .1, .6 + (i % 2) * .08, -1.2 + ((i / 3) | 0) * .22); g.add(f); }
  for (const s of [-1, 1]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(.012, .02, 2.6, 5), M('#1C1C20', .5)); rod.position.set(s * (halfBeam(.3) - .05), 1.6, -2.4 + (s > 0 ? .3 : -.2)); rod.rotation.set(-.3, 0, -s * .65); g.add(rod); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.4, 5), post); pole.position.set(.7, 1.55, -.6); g.add(pole);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFE9A8' })); lamp.position.set(.7, 2.8, -.6); g.add(lamp);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(.7, .42), new THREE.MeshBasicMaterial({ color: '#E03E36', side: THREE.DoubleSide })); flag.position.set(.2, 2.15, 1.2); flag.rotation.y = Math.PI / 2; g.add(flag);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.1, 5), post); mast.position.set(0, 2.25, 1.2); g.add(mast); flag.position.set(.0, 2.65, 1.5); flag.rotation.y = Math.PI / 2;
  // bow name
  if (o.name) for (const s of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .38), new THREE.MeshBasicMaterial({ map: nameTexture(o.name), transparent: true, side: THREE.DoubleSide })); const u = .62, b = halfBeam(u); pl.position.set(s * (b * .94 + .02), .56, -L / 2 + u * L); pl.rotation.y = s * Math.PI / 2; g.add(pl); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; } });
  g.userData = { prop, lamp, length: L, beam: B };
  return g;
}
