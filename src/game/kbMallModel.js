import * as THREE from 'three';

// Street elevation reference: https://kbmall.com.my/assets/img/portfolio/building255/1a.jpg
// Local +Z faces the street. The cylindrical entrance projects beyond both wings.
export function buildKbMall(city, x, z, sign) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = Math.PI / 2;
  city.add(group);
  const stone = '#DDC49F', trim = '#F2E2C7', glass = '#596E70';
  const materials = new Map();
  function part(geometry, color, px, py, pz) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .74 }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(px, py, pz); mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh); return mesh;
  }
  function block(w, h, d, color, px, py, pz) {
    return part(new THREE.BoxGeometry(w,h,d),color,px,py,pz);
  }
  function drum(r,h,color,px,py,pz) {
    return part(new THREE.CylinderGeometry(r,r,h,24),color,px,py,pz);
  }
  block(23,6.2,8.2,stone,0,3.1,-.5);
  drum(3.8,7.6,stone,-6.8,3.8,.55);
  drum(3.15,8.85,stone,-2.1,4.425,1.65);
  for (const [cx,cz,r] of [[-6.8,.55,3.8],[-2.1,1.65,3.15]]) {
    drum(r+.04,1.25,glass,cx,3.25,cz);
    for (const y of [2.56,3.94,5.8]) drum(r+.12,.16,trim,cx,y,cz);
  }
  block(8.2,1.5,.12,glass,6.9,1.35,3.65);
  for (const y of [2.5,4.45]) block(4.4,.68,.12,'#514D47',9.2,y,3.68);
  for (const px of [7.3,9.2,11.1]) block(.17,4.8,.18,trim,px,2.45,3.78);
  block(3.7,1.1,.16,'#5089A5',-2.1,5.05,4.8);
  block(4.4,.18,1.5,trim,-2.1,2.1,4.75);
  for (let i=-3;i<=3;i++) {
    const rib = block(.14,.88,.95,trim,-2.1+i*.67,9.18,2.8);
    rib.rotation.z = -i*.07;
  }
  const crown = drum(3.25,.23,trim,-2.1,9.68,1.65);
  crown.scale.z = .84;
  const emblem = part(new THREE.SphereGeometry(1,16,8),'#EBC333',-2.1,8.25,4.72);
  emblem.scale.set(.68,.38,.12); emblem.rotation.z=.28;
  sign('KB MALL',stone,'#15538B',x+4.91,7.05,z+2.1,4.8,Math.PI/2);
}
