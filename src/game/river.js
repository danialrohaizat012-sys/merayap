import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function flowingWater(color, strength) {
  const clock = { value: 0 };
  const material = new THREE.MeshPhongMaterial({ color, specular: 0xa6ced4, shininess: 45 });
  material.onBeforeCompile = shader => {
    shader.uniforms.flowTime = clock;
    shader.vertexShader = 'varying vec3 waterPos;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = 'uniform float flowTime; varying vec3 waterPos;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      vec2 p = waterPos.xz;
      float t = flowTime;
      float a = sin(dot(p,vec2(.61,.41))+t*1.2);
      float b = sin(dot(p,vec2(-.33,.84))+t*.93+a*.7);
      float c = sin(dot(p,vec2(1.4,.98))+t*1.6+b);
      vec3 wave = vec3(a*.09+c*.035,0.,b*.13+c*.045) * ${strength.toFixed(2)};
      // Fade the fine wave pattern at aerial distances to avoid high-frequency shimmer.
      float detail = 1.0 - smoothstep(140., 420., length(vViewPosition));
      normal = normalize(normal + mat3(viewMatrix)*wave*detail);
      float facing = clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      diffuseColor.rgb *= mix(.94,.88+.10*b+.025*c,detail);
      diffuseColor.rgb += vec3(.09,.14,.15)*pow(1.-facing,3.);
    `);
  };
  material.customProgramCacheKey = () => 'river-water-' + strength;
  return { material, clock };
}

export function dressBoats(boats) {
  new GLTFLoader().load('/models/river/boat.glb', ({ scene }) => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
    const scale = 6.2 / Math.max(size.x, size.z);
    scene.scale.setScalar(scale);
    scene.position.set(-center.x * scale, -box.min.y * scale - .32, -center.z * scale);
    scene.traverse(o => { if (o.isMesh) o.castShadow = true; });
    for (const boat of boats) { boat.clear(); boat.add(scene.clone()); }
  });
}

// Four equally spaced boats share an oval route, including the turns at both ends.
const straight = 172, radius = 3.7, bend = Math.PI * radius;
const circuit = 2 * (straight + bend);
export function positionBoat(boat, index, time, riverX, base = .2) {
  const distance = (time * 2.8 + index * circuit / 4) % circuit;
  let z, offset, dx = 0, dz;
  if (distance < straight) {
    z = -66 + distance; offset = radius; dz = 1;
  } else if (distance < straight + bend) {
    const angle = (distance - straight) / radius;
    z = 106 + radius * Math.sin(angle); offset = radius * Math.cos(angle);
    dx = -Math.sin(angle); dz = Math.cos(angle);
  } else if (distance < 2 * straight + bend) {
    z = 106 - (distance - straight - bend); offset = -radius; dz = -1;
  } else {
    const angle = (distance - 2 * straight - bend) / radius;
    z = -66 - radius * Math.sin(angle); offset = -radius * Math.cos(angle);
    dx = Math.sin(angle); dz = -Math.cos(angle);
  }
  const gradient = (riverX(z + .1) - riverX(z - .1)) * 5;
  boat.position.set(riverX(z) + offset, base + Math.sin(time * 1.5 + z) * .07, z);
  boat.rotation.y = Math.atan2(dx + gradient * dz, dz) + Math.PI;
  boat.rotation.z = .025 * Math.sin(time * 1.3 + z);
}
