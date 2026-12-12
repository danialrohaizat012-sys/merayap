// Shared north-up geography baked from the original geoBoundaries data.
// Coordinates of all existing gameplay objects are deliberately unchanged.
import * as THREE from 'three';
import GEO from '../data/world-geography.json';

export const KB_OUTLINE = GEO.kbOutline;
export const TUMPAT_OUTLINE = GEO.tumpatOutline;
export const KB_GROUND = GEO.kbGround;
export const TUMPAT_GROUND = GEO.tumpatGround;
const boundsOf = (outline, margin = 12) => ({
  x0: Math.min(...outline.map(p => p[0])) - margin, x1: Math.max(...outline.map(p => p[0])) + margin,
  z0: Math.min(...outline.map(p => p[1])) - margin, z1: Math.max(...outline.map(p => p[1])) + margin,
});
export const KB_BOUNDS = boundsOf(KB_OUTLINE);
export const TUMPAT_BOUNDS = boundsOf(TUMPAT_OUTLINE);
export function districtShape({ outer, holes = [] }) {
  const loop = (path, points) => {
    points.forEach(([x,z], i) => i ? path.lineTo(x, -z) : path.moveTo(x, -z));
    path.closePath(); return path;
  };
  const sh = loop(new THREE.Shape(), outer);
  holes.forEach(p => sh.holes.push(loop(new THREE.Path(), p)));
  return sh;
}
function surface(poly, material, y = 0) {
  const geometry = new THREE.ShapeGeometry(districtShape(poly));
  geometry.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geometry, material); m.position.y = y; m.receiveShadow = true;
  return m;
}
export function buildDistrictContext(water) {
  const group = new THREE.Group(); group.name = 'Regional landscape'; group.userData.fin = true;
  const land = new THREE.MeshLambertMaterial({ color: '#A8C483' });
  GEO.contextGround.forEach(poly => group.add(surface(poly, land, -.15)));
  // Fill the camera horizon at regional zoom (visual only, never walkable).
  // Continue the existing context outside its baked boundary without covering channels.
  const rectangle=(x0,z0,x1,z1,material,y)=>surface({outer:[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]},material,y);
  group.add(rectangle(-1500,1250,1500,5000,land,-.15));
  group.add(rectangle(-5000,-76,-1500,5000,land,-.15));
  group.add(rectangle(1500,-76,5000,5000,land,-.15));
  // Open water beyond the coastal outline; no artificial sea around inland district borders.
  group.add(rectangle(-5000,-5000,5000,-76,water,-1.5));
  return group;
}
export function buildTumpatGround(grass) {
  const group = new THREE.Group(); group.name = 'Tumpat — terrain foundation'; group.userData.fin = true;
  TUMPAT_GROUND.forEach(poly => group.add(surface(poly, grass, .018)));
  // The outer northern segments correspond to the coast; other edges are inland.
  const coast = TUMPAT_OUTLINE.slice(0,5), sand = new THREE.MeshLambertMaterial({color:'#E4D3A3'});
  const center = [-380,-80];
  for (let i = 0; i < coast.length-1; i++) {
    const a = coast[i], b = coast[i+1];
    const towards = p => {
      const dx=center[0]-p[0], dz=center[1]-p[1], len=Math.hypot(dx,dz);
      return [p[0]+dx/len*3,p[1]+dz/len*3];
    };
    // Do not put a strip across the historic coastal inlet.
    if (Math.max(a[0], b[0]) > -210) continue;
    group.add(surface({outer:[a,b,towards(b),towards(a)]},sand,.035));
  }
  return group;
}
export function pointInRing(x,z,points) {
  let inside=false;
  for (let i=0,j=points.length-1;i<points.length;j=i++) {
    const [ax,az]=points[i], [bx,bz]=points[j];
    if ((az>z)!==(bz>z) && x < (bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}
export const inLand = (x,z,polys) => polys.some(p => pointInRing(x,z,p.outer) && !p.holes.some(h=>pointInRing(x,z,h)));
export function paintGeography(c,B,showTumpat) {
  const ring = points => {
    points.forEach(([x,z],i)=>i?c.lineTo(x,z):c.moveTo(x,z)); c.closePath();
  };
  const fill = (polys,color) => {
    c.fillStyle=color;
    polys.forEach(p=>{c.beginPath();ring(p.outer);p.holes.forEach(ring);c.fill('evenodd');});
  };
  c.fillStyle='#55ADC3'; c.fillRect(B.x0,B.z0,B.x1-B.x0,B.z1-B.z0);
  fill(GEO.contextGround,'#9DBB83');
  fill(KB_GROUND,'#A9CF86');
  fill(TUMPAT_GROUND,showTumpat?'#B5D58A':'#98B87C');
  // Soft administrative boundary; unlike a coast it does not become water.
  const border = (points,color) => {
    c.beginPath();ring(points);c.strokeStyle=color;c.lineWidth=1.1;c.setLineDash([5,4]);c.stroke();c.setLineDash([]);
  };
  border(KB_OUTLINE,'rgba(72,116,55,.65)');
  if (showTumpat) border(TUMPAT_OUTLINE,'rgba(72,116,55,.65)');
}
