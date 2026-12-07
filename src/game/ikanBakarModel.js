import * as THREE from 'three';

// Ikan Bakar Pok Su: a riverside warung on a timber deck. Local +X faces the street (the counter and the main sign),
// +Z is the south end. The deck is 10 x 16 m; the west edge overhangs the river bank on stilts.
// Everything lives in one group so map v2 moves it as a single piece.
export function buildIkanBakar(city, x, z, signTex) {
  const g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
  const mats = new Map();
  const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .85, flatShading: true }, o))); return mats.get(k); };
  const add = (geo, mat, px, py, pz, o = {}) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; m.castShadow = o.cast !== false; m.receiveShadow = true; g.add(m); return m; };
  const B = (w, h, d, c, px, py, pz, o) => add(new THREE.BoxGeometry(w, h, d), M(c, o && o.m), px, py, pz, o);
  const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };

  // ---- deck: stilts, frame and plank top
  for (const px of [-4.6, 4.6]) for (const pz of [-7, -2.5, 2.5, 7]) B(.45, 2.9, .45, '#5A3A22', px, -1.05, pz);
  B(10, .35, 16, '#6E4A2A', 0, .2, 0); // frame
  const plank = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#B57F4A'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#A8723F' : '#BE8A55'; c.fillRect(0, i * 32, w, 30); c.fillStyle = 'rgba(60,34,16,.45)'; c.fillRect(0, i * 32 + 30, w, 2); } for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(70,40,20,.18)'; c.fillRect(Math.random() * w, Math.random() * h, 20 + Math.random() * 40, 1.5); } }, [2, 4]);
  add(new THREE.BoxGeometry(10, .22, 16), new THREE.MeshStandardMaterial({ map: plank, roughness: .9 }), 0, .46, 0, { cast: false });
  B(10.3, .14, .22, '#5A3A22', 0, .62, -8.06); B(10.3, .14, .22, '#5A3A22', 0, .62, 8.06); // kerb boards
  B(.22, .14, 16.2, '#5A3A22', -5.06, .62, 0); B(.22, .14, 16.2, '#5A3A22', 5.06, .62, 0);

  // ---- roof: timber posts, rafters and a gabled atap/zinc roof running along the deck
  const RY = 4.1;
  for (const px of [-4.6, 4.6]) for (const pz of [-7.4, -2.5, 2.5, 7.4]) B(.3, RY - .5, .3, '#7A4F2E', px, (RY + .5) / 2, pz);
  B(10.2, .22, .3, '#5A3A22', 0, RY, -7.4); B(10.2, .22, .3, '#5A3A22', 0, RY, 7.4); B(.3, .22, 15, '#5A3A22', -4.6, RY, 0); B(.3, .22, 15, '#5A3A22', 4.6, RY, 0);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-5.8, 0); roofShape.lineTo(0, 2.1); roofShape.lineTo(5.8, 0); roofShape.lineTo(5.8, -.28); roofShape.lineTo(0, 1.8); roofShape.lineTo(-5.8, -.28); roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 16.6, bevelEnabled: false });
  const roofTex = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#B88B4B'; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#A97B3E' : '#C79A58'; c.fillRect(0, i * 8, w, 6); c.fillStyle = 'rgba(70,45,20,.5)'; c.fillRect(0, i * 8 + 6, w, 2); } }, [3, 3]);
  const roofMats = [], RM = (o) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .9, flatShading: true, transparent: true }, o)); roofMats.push(m); return m; }; // own materials so the roof can fade
  add(roofGeo, RM({ map: roofTex, roughness: .95 }), 0, RY + .1, -8.3); // extrudes along +Z
  add(new THREE.BoxGeometry(.3, .26, 16.8), RM({ color: '#7A4F2E' }), 0, RY + 2.2, 0); // ridge
  add(new THREE.BoxGeometry(11.8, .16, .24), RM({ color: '#5A3A22' }), 0, RY + .05, -8.3); add(new THREE.BoxGeometry(11.8, .16, .24), RM({ color: '#5A3A22' }), 0, RY + .05, 8.3); // eave boards
  g.userData.fade = (near, dt) => roofMats.forEach(m => { m.opacity += ((near ? .1 : 1) - m.opacity) * Math.min(1, dt * 5); m.depthWrite = m.opacity > .6; });

  // ---- counter on the street side (+X), with a painted front
  const front = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#7A1F2B'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = '#F4E3C1'; c.beginPath(); c.moveTo(i * 32 + 4, h); c.lineTo(i * 32 + 16, 8); c.lineTo(i * 32 + 28, h); c.closePath(); c.fill(); } c.fillStyle = '#E0A93C'; c.fillRect(0, 0, w, 6); });
  add(new THREE.BoxGeometry(1.5, 1.15, 12.6), [M('#6E3A22'), new THREE.MeshStandardMaterial({ map: front, roughness: .8 }), M('#6E3A22'), M('#6E3A22'), M('#6E3A22'), M('#6E3A22')], 3.1, 1.2, 0);
  B(1.9, .16, 13, '#D9A55A', 3.15, 1.86, 0); // counter top with overhang
  B(.08, .12, 13, '#8A5A2E', 4.12, 1.92, 0);

  // ---- grill behind the counter: charcoal trough, glowing coals, fish skewers, smoke
  B(1.3, .9, 6.2, '#2E2E38', 1.7, 1.1, 0); B(1.0, .1, 5.8, '#1A1A20', 1.7, 1.6, 0);
  add(new THREE.BoxGeometry(.9, .05, 5.5), new THREE.MeshStandardMaterial({ color: '#FF6A1A', emissive: '#FF5A0A', emissiveIntensity: 1.4, roughness: 1 }), 1.7, 1.66, 0, { cast: false });
  for (let i = 0; i < 9; i++) { // grill bars
    B(1.3, .04, .05, '#6A6A76', 1.7, 1.74, -2.5 + i * .62);
  }
  const fishGeo = new THREE.SphereGeometry(.3, 10, 8), fishTail = new THREE.ConeGeometry(.17, .3, 4);
  for (let i = 0; i < 7; i++) { const fz = -2.4 + i * .8, fh = i % 2 ? '#C8CCD2' : '#D9A96B';
    const f = add(fishGeo, M(fh), 1.7, 1.96, fz); f.scale.set(.55, .32, 1.1);
    add(fishTail, M(fh), 1.7, 1.96, fz + .42, { rx: Math.PI / 2 });
    B(.04, .04, .9, '#B8934E', 1.7, 1.93, fz, { cast: false }); }
  for (let i = 0; i < 4; i++) { const s = add(new THREE.IcosahedronGeometry(.28 + i * .06, 0), new THREE.MeshBasicMaterial({ color: '#E8E8EC', transparent: true, opacity: .32 - i * .05 }), 1.7 + i * .15, 2.6 + i * .6, -.6 + i * .5, { cast: false }); s.userData.smoke = i; }
  // fish on ice and spice jars on the counter
  B(1.0, .45, 1.6, '#F4F7F8', 3.1, 2.1, -4.6); B(.9, .04, 1.4, '#DCEFF5', 3.1, 2.34, -4.6);
  for (let i = 0; i < 4; i++) { const f = add(fishGeo, M('#B9C4CC'), 3.1 + (i % 2 - .5) * .35, 2.42, -4.9 + i * .33); f.scale.set(.5, .22, .9); }
  for (let i = 0; i < 4; i++) { add(new THREE.CylinderGeometry(.16, .16, .34, 8), M(['#E03E36', '#FFC93C', '#3E8E4A', '#F4F1E6'][i]), 3.15, 2.1, 3.6 + i * .5); }
  B(.9, .14, .9, '#2F6F5E', 3.1, 1.97, 5.6); add(new THREE.SphereGeometry(.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M('#F4F1E6'), 3.1, 2.04, 5.6); // sambal bowl + cover

  // ---- seating under the roof: low tables with checkered cloth and stools
  const cloth = canvasTex(64, 64, (c, w, h) => { c.fillStyle = '#F4F1E6'; c.fillRect(0, 0, w, h); c.fillStyle = '#D6453D'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0) c.fillRect(i * 16, j * 16, 16, 16); });
  [[-2.7, -4.8, '#E03E36'], [-2.7, 0, '#FFC93C'], [-2.7, 4.8, '#2F9E8F']].forEach(([tx, tz, sc]) => {
    add(new THREE.CylinderGeometry(.15, .2, 1.0, 8), M('#6E4A2A'), tx, 1.06, tz);
    add(new THREE.CylinderGeometry(.95, .95, .12, 16), new THREE.MeshStandardMaterial({ map: cloth, roughness: .9 }), tx, 1.6, tz);
    for (let k = 0; k < 3; k++) { const a = k * 2.094 + .5; add(new THREE.CylinderGeometry(.3, .26, .5, 10), M(sc), tx + Math.cos(a) * 1.35, .85, tz + Math.sin(a) * 1.35); }
    add(new THREE.CylinderGeometry(.1, .1, .3, 8), M('#B8582F'), tx + .25, 1.78, tz + .1); // small pot
  });

  // ---- lanterns, bunting and a hanging 'ikan' fish pennant string
  const warm = new THREE.MeshStandardMaterial({ color: '#FFD27A', emissive: '#FFB347', emissiveIntensity: .9, roughness: .6 });
  for (let i = 0; i < 6; i++) { const lz = -6.4 + i * 2.56; add(new THREE.SphereGeometry(.26, 10, 8), warm, 4.5, RY - .45, lz, { cast: false }); B(.03, .3, .03, '#3A2A1A', 4.5, RY - .2, lz, { cast: false }); }
  const flagCols = ['#E03E36', '#FFC93C', '#2F9E8F', '#F4F1E6'];
  for (let i = 0; i < 14; i++) { const fz = -7 + i * 1.08, tri = new THREE.Mesh(new THREE.ConeGeometry(.24, .45, 3), M(flagCols[i % 4], { side: THREE.DoubleSide })); tri.position.set(-4.7, RY - .3 - Math.sin(i / 13 * Math.PI) * -.0, fz); tri.rotation.x = Math.PI; tri.castShadow = false; g.add(tri); }

  // ---- signs: street side (+X) on the roof front and the south gable
  const mk = (w, h, text, px, py, pz, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTex(text, '#E03E36', '#FFF7E6', 1024, 256), transparent: true })); m.position.set(px, py, pz); m.rotation.y = ry; g.add(m); return m; };
  B(.18, 1.4, 6.4, '#5A3A22', 5.28, RY + 1.7, 0); // board backing
  mk(6.0, 1.5, 'IKAN BAKAR POK SU', 5.4, RY + 1.7, 0, Math.PI / 2);
  mk(5.4, 1.35, 'IKAN BAKAR POK SU', 0, RY + 1.0, 8.42, 0);
  // small menu board leaning at the counter
  B(.1, 1.3, .9, '#2E3A2E', 4.45, 1.5, -6.2); { const t = canvasTex(128, 160, (c, w, h) => { c.fillStyle = '#2E3A2E'; c.fillRect(0, 0, w, h); c.fillStyle = '#F4F1E6'; c.font = '700 20px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.fillText('MENU', w / 2, 28); c.font = '600 14px "Baloo 2", sans-serif'; ['Ikan bakar', 'Keli golek', 'Sotong', 'Air batu'].forEach((s, i) => c.fillText(s, w / 2, 62 + i * 26)); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, 1.15), new THREE.MeshBasicMaterial({ map: t })); m.position.set(4.52, 1.5, -6.2); m.rotation.y = Math.PI / 2; g.add(m); }

  // gentle smoke drift (cheap: only moves the few puffs)
  const puffs = g.children.filter(o => o.userData.smoke !== undefined);
  g.userData.update = t => { puffs.forEach(p => { const k = p.userData.smoke; p.position.y = 2.6 + k * .6 + ((t * .35 + k * .25) % 1) * .8; p.material.opacity = (.3 - k * .05) * (1 - ((t * .35 + k * .25) % 1)); }); };
  return g;
}
