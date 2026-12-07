// Cooked-fish sprites for Panggang Kilat, rendered once from the real barramundi (siakap) 3D model (glTF Sample Assets, CC0).
// 12 steps from raw to burnt: the model's own texture is multiplied by a cooking tint, then drawn flat into 2D canvases.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
export const STEPS = 12, MAXV = 1.6;
const TINT = [[0, [1, 1, 1]], [.5, [1, .86, .62]], [1, [.86, .56, .28]], [1.35, [.45, .27, .14]], [1.6, [.1, .07, .05]]];
export function tintAt(v) { for (let i = 0; i < TINT.length - 1; i++) { const [a, A] = TINT[i], [b, B] = TINT[i + 1]; if (v <= b) { const t = Math.max(0, (v - a) / (b - a)); return A.map((x, k) => x + (B[k] - x) * t); } } return TINT[TINT.length - 1][1]; }
export const stepOf = v => Math.round(Math.max(0, Math.min(MAXV, v)) / MAXV * (STEPS - 1));

let cache = null;
export function fishSprites() {
  if (cache) return cache;
  cache = new GLTFLoader().loadAsync(`${base}models/fish/siakap.glb`).then(gltf => {
    const W = 240, H = 130, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.setClearColor(0x000000, 0);
    const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#FFF4DC', '#8A7A66', 1.5)); const sun = new THREE.DirectionalLight('#FFFFFF', 1.4); sun.position.set(2, 3, 4); scene.add(sun);
    const m = gltf.scene.clone(true), bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); m.position.sub(c);
    const g = new THREE.Group(); g.add(m); scene.add(g);
    // length runs along z; look at the flank from +x with y up, so the fish lies left-right on screen
    const len = sz.z, hh = sz.y, cam = new THREE.OrthographicCamera(-len * .56, len * .56, len * .56 * H / W, -len * .56 * H / W, .01, 100); cam.position.set(len * 3, 0, 0); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0); void hh;
    const mats = []; m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness = .05; o.material.metalnessMap = null; o.material.roughness = .55; mats.push(o.material); } });
    const out = [];
    for (let i = 0; i < STEPS; i++) { const [rr, gg, bb2] = tintAt(i / (STEPS - 1) * MAXV); mats.forEach(mt => mt.color.setRGB(rr, gg, bb2)); r.render(scene, cam); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(r.domElement, 0, 0); out.push(cv); }
    r.dispose(); r.forceContextLoss(); return out;
  }).catch(() => null);
  return cache;
}
