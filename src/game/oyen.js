// Shared ginger cat asset. One cached download, independent skeletons in the city and market.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
let cached;
const load = () => cached ||= new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL || '/'}models/props/oyen.glb`).catch(e => { cached = null; throw e; });

export function createOyen(height) {
  const root = new THREE.Group(), fallback = new THREE.Group(), fur = new THREE.MeshStandardMaterial({ color: '#E8872B' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(.23, .3, .5), fur);
  body.position.y = .22; fallback.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.17, 8, 6), fur);
  head.position.set(0, .35, .30); fallback.add(head);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .4), fur);
  tail.position.set(0, .3, -.4); fallback.add(tail);
  fallback.scale.setScalar(height / .52); root.add(fallback);
  let mixer, actions, current = '', stopped = false;
  const ready = load().then(gltf => {
    if (stopped) return false;
    const model = SkeletonUtils.clone(gltf.scene);
    model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model), h = bounds.max.y - bounds.min.y;
    if (!(h > 0)) throw new Error('Invalid cat bounds');
    model.position.y -= bounds.min.y;
    const visual = new THREE.Group(); visual.scale.setScalar(height / h); visual.add(model);
    root.remove(fallback); root.add(visual);
    mixer = new THREE.AnimationMixer(model);
    actions = Object.fromEntries(gltf.animations.map(a => [a.name, mixer.clipAction(a)]));
    return true;
  }).catch(e => { console.warn('[merayap] Oyen model failed, using fallback', e); return false; });
  return {
    root, ready,
    update(dt, walking) {
      if (!mixer) return;
      const name = walking ? 'Walk' : 'Idle';
      if (name !== current && actions[name]) {
        if (current) actions[current]?.fadeOut(.12);
        actions[name].reset().fadeIn(.12).play(); current = name;
      }
      mixer.update(dt);
    },
    stop() { stopped = true; mixer?.stopAllAction(); }
  };
}
