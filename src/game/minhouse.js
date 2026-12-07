// Min House Camp (Kampung Pulau, Kubang Kerian): an eco kampung camp on the river bank with a deck, kampung house, tents, a kayak jetty,
// an ATV track gate and a guppy hut. Built from boxes/cones to stay cheap on phones. Layout is in camp-local metres around (CX, CZ);
// the entrance faces north (-z) toward the new access road and the river lies to the west (-x).
// The banner "Dianjurkan oleh Projek Paseto" is drawn here so the camp and the kayak scene share one look.
import * as THREE from 'three';

export const CAMP = { x: -16, z: 300 };

/** Draw the Projek Paseto wordmark (red plate, white frame, white text, registered mark). Used on banners. */
export function drawPaseto(g, cx, cy, w) {
  const h = w * .36;
  g.save(); g.fillStyle = '#D8352A'; g.strokeStyle = '#FFFFFF'; g.lineWidth = Math.max(2, w * .018);
  g.beginPath(); g.rect(cx - w / 2, cy - h / 2, w, h); g.fill();
  g.strokeRect(cx - w / 2 + w * .02, cy - h / 2 + w * .02, w - w * .04, h - w * .04);
  g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${Math.round(h * .38)}px "Baloo 2","Arial",sans-serif`; g.fillText('Projek Paseto', cx - w * .025, cy + h * .02);
  g.font = `700 ${Math.round(h * .16)}px Arial,sans-serif`; g.fillText('®', cx + w * .43, cy - h * .2);
  g.restore();
}

/** Canvas texture for a vinyl banner: "Dianjurkan oleh" + Projek Paseto plate + a line of text. */
export function pasetoBannerTex(opts = {}) {
  const { w = 1536, h = 480, line = 'MIN HOUSE CAMP · KUBANG KERIAN', dark = '#14253B' } = opts;
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1C7E8C'); gr.addColorStop(1, dark); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w * (i + .5) / 6, h * 1.02, w * .14, h * .22, 0, Math.PI, 0); g.fill(); } // soft hills
  g.strokeStyle = '#FFD34A'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + Math.round(h * .17) + 'px "Baloo 2",Arial,sans-serif'; g.fillText(line, w / 2, h * .2);
  g.fillStyle = '#FFE9A8'; g.font = '700 ' + Math.round(h * .1) + 'px "Baloo 2",Arial,sans-serif'; g.fillText('DIANJURKAN OLEH', w / 2, h * .46);
  drawPaseto(g, w / 2, h * .74, w * .42);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Build the camp. env = the map helpers from main.js. Returns the POI centre. */
export function buildMinHouse(env) {
  const { city, box, sign, addCol, ex, mat, road, palm } = env, { x: CX, z: CZ } = CAMP;
  const P = (dx, dz) => [CX + dx, CZ + dz];
  const WOOD = '#7A4A2E', WOOD2 = '#5A3622', THATCH = '#C9A24A', LEAF = '#4E8A3A';
  ex(CX - 40, CX + 30, CZ - 36, CZ + 36);
  road(-30, 250, -30, CZ - 26); // short access road from the southern lane
  // clearing: packed earth floor + grass edge
  const pad = (r, x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .08, 28), mat('#B59B6C')); m.position.set(x, .05, z); m.receiveShadow = true; city.add(m); };
  pad(10, CX + 2, CZ + 8); pad(8, CX + 18, CZ + 12); pad(6, CX + 18, CZ - 4); pad(9, CX + 10, CZ - 10);
  box(17, .08, 12, '#B59B6C', CX - 14, .05, CZ, { cast: false }); box(5, .08, 30, '#B59B6C', CX - 13, .05, CZ - 17, { cast: false }); box(24, .08, 4, '#B59B6C', CX - 2, .05, CZ - 3, { cast: false });
  for (let i = 0; i < 14; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .1, 8), mat('#9C9A92')); st.position.set(CX - 13 + Math.sin(i * .5) * .9, .07, CZ - 30 + i * 1.9); city.add(st); } // stepping stones
  // bunting between the gate and the deck
  for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(.28, .6, 3), new THREE.MeshBasicMaterial({ color: ['#E03E36', '#FFC93C', '#2F8FD8', '#2FBF7A'][i % 4] })); f.rotation.x = Math.PI; f.position.set(CX - 21 + i * 1.5 + r * .75, 4.2 - Math.sin((i / 15) * Math.PI) * .6, CZ - 9 + r * 14); city.add(f); }
  // picnic tables + lanterns + hedge along the back
  for (const [dx, dz] of [[-2, 20], [10, 20]]) { box(2.4, .12, .9, WOOD, CX + dx, .8, CZ + dz); box(2.4, .1, .35, WOOD2, CX + dx, .5, CZ + dz - .9); box(2.4, .1, .35, WOOD2, CX + dx, .5, CZ + dz + .9); }
  for (let i = 0; i < 10; i++) { box(.14, 1.6, .14, WOOD2, CX - 19 + i * 5.5, .8, CZ + 26); const l = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: '#FFD98A' })); l.position.set(CX - 19 + i * 5.5, 1.75, CZ + 26); city.add(l); box(5.4, .7, .6, LEAF, CX - 16.2 + i * 5.5, .35, CZ + 26.4); }
  // --- entrance gate, after the real camp: curved dark-timber arch with a shingled roof, carved fascia, brown name board, bamboo fence with chimes
  { const [gx, gz] = P(-13, -26);
    const DARK = '#5A3622';
    for (const s of [-1, 1]) { box(.7, 5, .7, DARK, gx + s * 4.2, 2.5, gz); const br = box(.35, 2.4, .35, DARK, gx + s * 3.3, 4.6, gz, {}); br.rotation.z = s * .7; }
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9.8, 20, 1, false, 0, Math.PI), mat('#8A4A30', { side: THREE.DoubleSide })); arch.rotation.z = Math.PI / 2; arch.scale.set(1.8, 1, 1.7); arch.position.set(gx, 5.0, gz); arch.castShadow = true; city.add(arch);
    
    box(8.8, .28, .5, DARK, gx, 5.0, gz - 1.5); for (let i = 0; i < 24; i++) box(.2, .22, .1, '#C9A24A', gx - 4.2 + i * .365, 4.78, gz - 1.78, { cast: false }); // carved fringe
    sign('MIN HOUSE CAMP', '#6B3E26', '#F7EFDC', gx, 3.9, gz - .45, 6.6, Math.PI);
    for (const s of [-1, 1]) { const bx = gx + s * 11, bw = 7.4, bh = 2.4; // large vinyl banner on two poles, facing the road
      box(.18, 4.6, .18, '#4A4A52', bx - bw / 2, 2.3, gz - 1); box(.18, 4.6, .18, '#4A4A52', bx + bw / 2, 2.3, gz - 1);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: pasetoBannerTex({ line: s < 0 ? 'KAYAK · ATV · IKAN GUPPY' : 'KAMPUNG PULAU, KUBANG KERIAN' }), side: THREE.DoubleSide }));
      m.position.set(bx, 3.2, gz - 1.05); m.rotation.y = Math.PI; city.add(m); }
    // bamboo fence on both sides of the gate
    const bam = mat('#B9A95A'); for (const s of [-1, 1]) for (let i = 0; i < 18; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.07, .08, 2.2, 5), bam); k.position.set(gx + s * (5 + i * .42), 1.1, gz + .1); city.add(k); }
    box(7.6, .1, .1, '#8F7F3C', gx - 8.6, 1.4, gz + .1); box(7.6, .1, .1, '#8F7F3C', gx + 8.6, 1.4, gz + .1);
    addCol(gx - 4.2, gz, .9, .9); addCol(gx + 4.2, gz, .9, .9); addCol(gx - 9, gz, 8, .5); addCol(gx + 9, gz, 8, .5); }
  // --- main deck (open-sided dining pavilion) on the river side, thatch roof
  { const [px, pz] = P(-14, 0);
    box(14, .5, 9, WOOD, px, .55, pz); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.4, 3.2, .4, WOOD2, px + sx * 6.5, 2.1, pz + sz * 4);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), mat(THATCH)); roof.scale.set(10.8, 2.6, 7.4); roof.position.set(px, 4.9, pz); roof.castShadow = true; city.add(roof);
    for (let i = 0; i < 4; i++) { box(2.2, .12, 1.0, '#D8352A', px - 4.5 + i * 3, 1.02, pz - 1.8, { cast: false }); box(1.4, .75, 1.4, '#B07A3A', px - 4.5 + i * 3, .85, pz + 1.2); }
    for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), new THREE.MeshBasicMaterial({ color: ['#FFE27A', '#FF9F4A', '#FFF3C4'][i % 3] })); b.position.set(px - 6 + i * 1.5, 3.1 + (i % 2) * .2, pz - 4.1); city.add(b); } // string lights
    addCol(px, pz, 14, 9); }
  // --- Min's kampung house: timber, on stilts, tiled hip roof
  { const [hx, hz] = P(10, -10);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.4, 1.5, .4, WOOD2, hx + sx * 4, .75, hz + sz * 2.6);
    box(9.4, .4, 6.4, WOOD, hx, 1.6, hz); box(8.6, 3, 5.6, '#7A4A2E', hx, 3.3, hz); for (let i = 0; i < 9; i++) box(8.7, .06, .1, '#5A3622', hx, 2.0 + i * .33, hz - 2.82, { cast: false }); box(9.2, .12, 2.4, '#6E7F88', hx, 2.9, hz - 3.9).rotation.x = .18; box(2.2, 1.7, .2, '#4A3A28', hx, 2.6, hz - 2.85, { cast: false });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), mat('#6E7F88')); roof.scale.set(9, 2.4, 6.4); roof.position.set(hx, 5.9, hz); roof.castShadow = true; city.add(roof);
    for (let i = 0; i < 5; i++) box(2.6, .14, .5, WOOD, hx, .2 + i * .28, hz - 3.9 + i * .5 - 0.0, { cast: false });
    box(2.4, 1.1, .1, '#BFE6F5', hx + 2.8, 3.4, hz - 2.85, { cast: false }); box(2.4, 1.1, .1, '#BFE6F5', hx - 2.8, 3.4, hz - 2.85, { cast: false });
    addCol(hx, hz, 9.4, 6.4); }
  // --- three dome tents + campfire
  const TENT = ['#E36A2E', '#2F8FD8', '#7A4FB8'];
  P(0, 0); [[-2, 12], [4, 14], [10, 12]].forEach(([dx, dz], i) => {
    const [tx, tz] = P(dx, dz), d = new THREE.Mesh(new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(TENT[i], { side: THREE.DoubleSide })); d.position.set(tx, 0, tz); d.scale.set(1.15, .85, 1); d.castShadow = true; city.add(d);
    box(1.0, 1.5, .08, '#1A1B3A', tx, .8, tz - 2.38, { cast: false }); addCol(tx, tz, 5, 5);
  });
  { const [fx, fz] = P(3, 3);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, st = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .5, 6), mat('#8E8A82')); st.position.set(fx + Math.cos(a) * 1.1, .25, fz + Math.sin(a) * 1.1); city.add(st); }
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, 1.1, 6), mat('#5A3A22')); l.rotation.z = Math.PI / 2; l.rotation.y = i * 1.05; l.position.set(fx, .22, fz); city.add(l); }
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.3, 8), new THREE.MeshBasicMaterial({ color: '#FFA63A' })); fl.position.set(fx, .9, fz); city.add(fl);
    const fl2 = new THREE.Mesh(new THREE.ConeGeometry(.26, .8, 8), new THREE.MeshBasicMaterial({ color: '#FFE27A' })); fl2.position.set(fx, .8, fz); city.add(fl2);
    for (const a of [0, 2.1, 4.2]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(2.2, .5, .5), mat(WOOD2)); lg.position.set(fx + Math.cos(a) * 3, .28, fz + Math.sin(a) * 3); lg.rotation.y = -a + Math.PI / 2; city.add(lg); } }
  // --- kayak jetty over the river and four kayaks on the bank rack
  { const [jx, jz] = P(-26, -2);
    box(14, .3, 3.2, WOOD, jx - 6, .15, jz); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(.25, 1.9, .25, WOOD2, jx - 9.5 + i * 3, -.7, jz + s * 1.0);
    { const pxx = jx - 6, pzz = jz; // floating-dock pavilion: black posts, grey gable roof, blue trusses, yellow lettering (as at the real camp)
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.25, 4.2, .25, '#1D1D22', pxx + sx * 4.2, 2.3, pzz + sz * 1.0);
      for (const sz of [-1, 1]) { const r = box(10, .12, 1.7, '#59636C', pxx, 4.7, pzz + sz * .75); r.rotation.x = sz * .28; box(10.2, .22, .18, '#CFC8A8', pxx, 4.35, pzz + sz * 1.5); }
      for (let i = 0; i < 5; i++) box(.12, .12, 2.1, '#3B8FD8', pxx - 4 + i * 2, 4.25, pzz, { cast: false });
      sign('MIN HOUSE CAMP', '#2A6FB5', '#FFD43B', pxx, 3.4, pzz + 1.15, 7.4);
      for (let i = 0; i < 4; i++) box(1.9, .3, 2.2, '#2F6FD0', jx - 15 + (i % 2) * 2, .0, jz + 3 + Math.floor(i / 2) * 2.3); } // blue plastic pontoon floats
    const K = ['#E83E9A', '#E83E9A', '#2FBF7A', '#F2B032'];
    K.forEach((c, i) => { const kz = jz + 3 + i * 1.15, ky = new THREE.Mesh(new THREE.CapsuleGeometry(.36, 2.4, 4, 10), mat(c)); ky.rotation.z = Math.PI / 2; ky.scale.set(1, 1, .6); ky.position.set(jx + 2, .5, kz); ky.castShadow = true; city.add(ky);
      const sd = new THREE.Mesh(new THREE.BoxGeometry(.5, .1, .5), mat('#1A1B3A')); sd.position.set(jx + 2, .72, kz); city.add(sd); });
    for (let i = 0; i < 3; i++) { const kb = new THREE.Mesh(new THREE.CapsuleGeometry(.34, 2.2, 4, 10), mat(K[i])); kb.rotation.z = Math.PI / 2; kb.scale.set(1, 1, .6); kb.position.set(jx - 6 + i * 3, .55, jz - 1.8); city.add(kb); } // kayaks floating by the jetty
    box(1.0, .4, 5.6, '#7A5A3A', jx + 2, .2, jz + 4.4, { cast: false }); }
  // --- ATV track gate: tyre wall + two parked quads
  { const [ax, az] = P(18, 12);
    sign('TREK ATV', '#E36A2E', '#FFFFFF', ax, 3.2, az - 5, 4.2);
    box(.2, 3.2, .2, '#4A4A52', ax - 2.1, 1.6, az - 5.1); box(.2, 3.2, .2, '#4A4A52', ax + 2.1, 1.6, az - 5.1);
    for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.5, .2, 6, 12), mat(i % 2 ? '#1D1D22' : '#E03E36')); t.rotation.x = Math.PI / 2; t.position.set(ax - 4 + i * 1.15, .22 + (i % 3) * .01, az + 4.5); city.add(t); }
    [-1.6, 1.6].forEach((o, k) => { const q = new THREE.Group(); const body = new THREE.Mesh(new THREE.BoxGeometry(1.0, .5, 2), mat(k ? '#F2B032' : '#E03E36')); body.position.y = .75; q.add(body);
      const seat = new THREE.Mesh(new THREE.BoxGeometry(.6, .18, 1), mat('#1D1D22')); seat.position.set(0, 1.1, .3); q.add(seat); const bar = new THREE.Mesh(new THREE.BoxGeometry(1.3, .1, .1), mat('#2B2B33')); bar.position.set(0, 1.3, -.7); q.add(bar);
      for (const sx of [-1, 1]) for (const sz of [-.7, .8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .4, 12), mat('#1D1D22')); w.rotation.z = Math.PI / 2; w.position.set(sx * .75, .38, sz); q.add(w); }
      q.position.set(ax + o, 0, az); q.rotation.y = k ? .25 : -.2; q.traverse(m => { m.castShadow = true; }); city.add(q); });
    addCol(ax, az, 9, 8); }
  // --- guppy hut: small cabin with glowing tanks seen through the open front
  { const [gx, gz] = P(18, -4);
    box(6.4, .3, 5, WOOD, gx, .35, gz); box(6, 2.8, .3, '#6FA89A', gx, 1.9, gz + 2.3); box(.3, 2.8, 4.6, '#6FA89A', gx - 3, 1.9, gz); box(.3, 2.8, 4.6, '#6FA89A', gx + 3, 1.9, gz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), mat('#3B6FA0')); roof.scale.set(7.4, 1.9, 6.2); roof.position.set(gx, 4.1, gz); city.add(roof);
    for (let i = 0; i < 3; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(1.6, .9, .9), new THREE.MeshBasicMaterial({ color: ['#6FD6F0', '#8EF0C8', '#9FC0FF'][i], transparent: true, opacity: .85 })); tk.position.set(gx - 1.9 + i * 1.9, 1.35, gz + 1.7); city.add(tk); box(1.8, .5, 1.1, WOOD2, gx - 1.9 + i * 1.9, .8, gz + 1.7); }
    sign('KOLAM GUPPY', '#2FA4B8', '#FFFFFF', gx, 3.4, gz - 2.6, 4.2, Math.PI); addCol(gx, gz, 6.4, 5); }
  // greenery around the camp
  for (const [dx, dz] of [[-34, -14], [-34, 14], [22, 26], [-8, 26], [24, -22], [-20, 24], [12, 26], [-30, 30]]) palm(CX + dx, CZ + dz);
  return { x: CX - 14, z: CZ + 5.5 };
}
