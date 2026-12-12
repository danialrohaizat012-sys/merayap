// Terrain only. The shared projection keeps Tumpat and Kota Bharu borders aligned.
import * as THREE from 'three';
import { TUMPAT_OUTLINE, TUMPAT_BOUNDS, TUMPAT_GROUND, buildTumpatGround, inLand, districtShape } from './geography.js';
export { TUMPAT_OUTLINE, TUMPAT_BOUNDS };
export const TUMPAT_SPAWN = [-220, 1];
export const TUMPAT_CONNECTOR = { x0: -220, x1: -91.5, z: 1, half: 7 };

export function tumpatContains(x,z,rx=0,rz=0) {
  const c=TUMPAT_CONNECTOR;
  for(const dx of [-rx,rx]) for(const dz of [-rz,rz]) {
    const px=x+dx,pz=z+dz;
    if (!(px>=c.x0-1 && px<=c.x1 && Math.abs(pz-c.z)<=c.half) && !inLand(px,pz,TUMPAT_GROUND)) return false;
  }
  return true;
}
export function buildTumpatTerrain({grass,road}) {
  const group=buildTumpatGround(grass), c=TUMPAT_CONNECTOR;
  // A point just short of the original west ramp; no change to the damaged deck.
  const poly={outer:[[c.x0,c.z-c.half],[c.x1,c.z-c.half],[c.x1,c.z+c.half],[c.x0,c.z+c.half]]};
  const g=new THREE.ShapeGeometry(districtShape(poly));g.rotateX(-Math.PI/2);
  const m=new THREE.Mesh(g,road);m.position.y=.105;m.receiveShadow=true;group.add(m);
  return group;
}
export function paintTumpat(c,B) {
  const r=TUMPAT_CONNECTOR;
  c.save();c.fillStyle='#EDE8DB';c.fillRect(r.x0,r.z-r.half,r.x1-r.x0,r.half*2);
  c.font='bold 15px sans-serif';c.textAlign='center';c.fillStyle='#45643C';c.fillText('Tumpat',-375,-78);
  c.restore();
}
