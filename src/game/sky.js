// Procedural sky dome for the city. Driven by the real Malaysia clock and date:
//  - Sun and Moon positions from simple celestial geometry (Kota Bharu latitude, seasonal declination, real lunar phase)
//  - Rayleigh-style gradient with golden hour / blue hour, sun disc and glow
//  - Two cloud layers (lit from the sun with a silver lining, tinted at dusk), thin cirrus
//  - Night: twinkling stars, a drifting Milky Way band, the Moon with its real phase, now and then a shooting star
// One fragment shader on a big sphere drawn after the opaque scene, so only visible sky pixels are shaded (cheap on phones).
// createSky({ scene, quality }) -> { update(dt, camera, hours, now), sunDir, moonDir, fog (Color), alt (sun altitude, radians), night (0..1) }
import * as THREE from 'three';

const LAT = 6.13 * Math.PI / 180, SOLAR_NOON = 12.95, SYNODIC = 29.530588853, NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14);
const VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w * .99999; }`;
const FRAG = `precision highp float; varying vec3 vDir;
uniform vec3 uSun, uMoon, uZen, uHor, uSunCol, uCloudLit, uCloudDark; uniform float uTime, uNight, uTw, uAltDay, uPhase, uQ, uCover, uMoonLight; uniform mat3 uStarRot;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(hash3(i), hash3(i+vec3(1,0,0)), f.x), mix(hash3(i+vec3(0,1,0)), hash3(i+vec3(1,1,0)), f.x), f.y), mix(mix(hash3(i+vec3(0,0,1)), hash3(i+vec3(1,0,1)), f.x), mix(hash3(i+vec3(0,1,1)), hash3(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 11.7; a *= .5; } return s; }
float fbm2(vec2 p){ return .6 * vn(p) + .4 * vn(p * 2.1 + 5.3); }
void main(){
  vec3 v = normalize(vDir); float h = max(v.y, 0.); float sd = max(dot(v, uSun), 0.);
  // base gradient: horizon to zenith
  vec3 col = mix(uHor, uZen, pow(h, .5));
  col = mix(col, uHor * .85, smoothstep(0., -.25, v.y));
  float day = 1. - uNight;
  // atmospheric scattering around the sun and the warm dusk band toward the sun's azimuth
  col += uSunCol * (pow(sd, 4.) * .4 + pow(sd, 24.) * .8) * (.25 + .75 * day) * smoothstep(-.1, .25, uAltDay + .12);
  float band = exp(-h * 4.5); vec2 hz = normalize(v.xz + 1e-4), sz = normalize(uSun.xz + 1e-4); col += uSunCol * band * pow(max(dot(hz, sz), 0.), 2.2) * .6 * uTw;
  col += vec3(.55, .3, .45) * band * pow(max(-dot(hz, sz), 0.), 2.) * .22 * uTw; // faint belt of Venus opposite the sun
  // stars + milky way (rotate with the real sky)
  vec3 sv = uStarRot * v;
  if (uNight > .02 && v.y > -.05) {
    vec3 g = sv * 120.; vec3 id = floor(g), f = fract(g) - .5; float r = hash3(id), d = length(f - (vec3(hash3(id + 1.7), hash3(id + 3.1), hash3(id + 5.9)) - .5) * .55);
    float st = smoothstep(.16, .0, d) * step(.962, r) * (.55 + .45 * sin(uTime * (2. + r * 4.) + r * 60.)); vec3 sc = mix(vec3(.75, .85, 1.), vec3(1., .86, .7), hash3(id + 9.1));
    float big = smoothstep(.12, .0, length(fract(sv * 40.) - .5 - (vec3(hash3(floor(sv*40.)+2.2), hash3(floor(sv*40.)+4.4), hash3(floor(sv*40.)+6.6)) - .5) * .5)) * step(.985, hash3(floor(sv * 40.)));
    col += sc * (st * 1.5 + big * 2.4) * uNight * smoothstep(-.02, .2, v.y);
    if (uQ > .5) { vec3 ax = normalize(vec3(.35, .8, .5)); float b = exp(-pow(dot(sv, ax) * 3.1, 2.)); float n = vn3(sv * 7.) * .6 + vn3(sv * 15.) * .4; float lane = smoothstep(.35, .75, vn3(sv * 11. + 3.));
      col += (vec3(.5, .55, .85) * (.3 + .7 * n) * (1. - .55 * lane) + vec3(.35, .18, .3) * n * .3) * b * .8 * uNight * smoothstep(0., .25, v.y); } }
  // shooting star
  if (uNight > .3 && uQ > .3) { float mt = uTime * .09, id = floor(mt), f = fract(mt); if (hash(vec2(id, 3.7)) > .45 && f < .09) { vec3 a0 = normalize(vec3(hash(vec2(id, 1.)) - .5, .35 + hash(vec2(id, 2.)) * .5, hash(vec2(id, 5.)) - .5)); vec3 dm = normalize(vec3(hash(vec2(id, 7.)) - .5, -.4, hash(vec2(id, 8.)) - .5)); float u = f / .09; vec3 B = normalize(a0 + dm * u * .55), A = normalize(a0 + dm * max(u - .35, 0.) * .55); vec3 ab = B - A; float t = clamp(dot(v - A, ab) / max(dot(ab, ab), 1e-5), 0., 1.); float dd = length(v - (A + ab * t)); col += vec3(1., .96, .9) * smoothstep(.0035, 0., dd) * t * t * (1. - u * u) * 1.6 * uNight; } }
  // moon with its real phase
  float md = dot(v, uMoon); float illum = .5 - .5 * cos(uPhase * 6.2831853);
  if (md > .9) {
    float R = .042; vec3 rt = normalize(cross(vec3(0., 1., 0.), uMoon)), up2 = cross(uMoon, rt); vec3 q = v - uMoon * md; float x = dot(q, rt) / R, y = dot(q, up2) / R, r2 = x * x + y * y;
    float e = uPhase * 6.2831853; vec2 sp = vec2(dot(uSun, rt), dot(uSun, up2)); sp = length(sp) > 1e-4 ? normalize(sp) : vec2(1., 0.);
    if (r2 < 1.3) { float z = sqrt(max(1. - r2, 0.)); vec3 n = vec3(x, y, z), L = vec3(sp * sin(e), -cos(e)); float lit = smoothstep(-.03, .12, dot(n, L)), maria = fbm2(vec2(x, y) * 2.4 + 3.1), crat = vn(vec2(x, y) * 9.);
      vec3 mc = mix(vec3(.62, .64, .7), vec3(.97, .96, .9), smoothstep(.3, .75, maria)) * (.88 + .12 * crat); float edge = smoothstep(1., .94, sqrt(r2));
      col = mix(col, mc * (lit * 1.05 + .035), edge * (.55 + .45 * uMoonLight)); }
    col += vec3(.7, .8, 1.) * pow(max(md, 0.), 120.) * .35 * (.25 + .75 * illum) * uMoonLight;
  }
  col += vec3(.7, .8, 1.) * pow(max(md, 0.), 14.) * .06 * illum * uMoonLight;
  // sun disc
  float disc = smoothstep(.99945, .9998, sd); col = mix(col, uSunCol * 1.6 + .25, disc * smoothstep(-.06, .04, uAltDay));
  // clouds: lit from the sun, silver lining, warm underside at dusk
  float amb = mix(.1 + .28 * uMoonLight, 1., day);
  vec2 cp = v.xz / (max(v.y, 0.) + .16);
  float fade = smoothstep(.0, .16, v.y) * (1. - smoothstep(.0, .5, uCover) * 0. );
  vec2 w = cp * .75 + vec2(uTime * .006, uTime * .0024);
  float c1 = uQ > .5 ? fbm(w) : fbm2(w * 1.6); float dens = smoothstep(.4 - uCover * .2, .72, c1) * fade;
  float c2 = uQ > .5 ? fbm(w + normalize(uSun.xz + 1e-4) * .09) : fbm2(w * 1.6 + normalize(uSun.xz + 1e-4) * .1);
  float shade = clamp(.62 + (c1 - c2) * 4.5, 0., 1.), lining = clamp(dens * (1. - dens) * 3.2, 0., 1.);
  vec3 cl = mix(uCloudDark, uCloudLit, shade) * amb; cl += uSunCol * lining * pow(sd, 3.) * .9 * day + uSunCol * uTw * .16 * (1. - shade) * day;
  col = mix(col, cl, dens * .96);
  if (uQ > .5) { vec2 w2 = vec2(cp.x * .12, cp.y * .5) + vec2(uTime * .003, 3.7); float ci = smoothstep(.55, .9, fbm2(w2 * 3.)) * fade * .5; col = mix(col, mix(uCloudLit, uSunCol, .3 * uTw) * amb, ci * (1. - dens)); }
  // haze at the horizon so the dome melts into the fog
  col = mix(col, uHor, exp(-h * 16.) * .65);
  col += (hash(gl_FragCoord.xy) - .5) / 220.; // dither against banding
  gl_FragColor = vec4(col, 1.);
}`;

// sun altitude (degrees) -> palette. [alt, zenith, horizon, sun colour, cloud lit, cloud dark]
const PAL = [
  [-18, '#04081C', '#0A1230', '#8FA4E0', '#3A4670', '#1A2040'],
  [-8, '#101C4A', '#3A3466', '#C08A9A', '#8A6A9A', '#2A3060'],
  [-2, '#3A4F9A', '#F08050', '#FF7A3A', '#FFB488', '#5A4A7A'],
  [4, '#3F6FB8', '#FFA868', '#FF9A4A', '#FFD3A0', '#7A6A92'],
  [12, '#4C90E0', '#FFD8A8', '#FFD9A0', '#FFF0DA', '#8FA0C4'],
  [25, '#3F8CE6', '#CFE8F8', '#FFF1D2', '#FFFFFF', '#98ACD0'],
  [60, '#2D78D8', '#B4DCF4', '#FFF6DE', '#FFFFFF', '#B4C6E4'],
];
const _a = new THREE.Color(), _b = new THREE.Color();
function palette(altDeg, out) {
  let i = 0; while (i < PAL.length - 2 && altDeg >= PAL[i + 1][0]) i++; const a = PAL[i], b = PAL[i + 1], t = Math.min(1, Math.max(0, (altDeg - a[0]) / (b[0] - a[0])));
  for (let k = 0; k < 5; k++) out[k].copy(_a.set(a[k + 1])).lerp(_b.set(b[k + 1]), t);
}
// horizontal direction (x east, y up, z south) of a body from its declination and hour angle
function bodyDir(decl, H, out) { const sp = Math.sin(LAT), cp = Math.cos(LAT), sd = Math.sin(decl), cd = Math.cos(decl); return out.set(-cd * Math.sin(H), sp * sd + cp * cd * Math.cos(H), sp * cd * Math.cos(H) - cp * sd); }

export function createSky({ scene, quality = 1 }) {
  const U = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uMoon: { value: new THREE.Vector3(0, -1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uCloudLit: { value: new THREE.Color() }, uCloudDark: { value: new THREE.Color() },
    uTime: { value: 0 }, uNight: { value: 0 }, uTw: { value: 0 }, uAltDay: { value: 1 }, uPhase: { value: .5 }, uQ: { value: quality }, uCover: { value: .5 }, uMoonLight: { value: 0 }, uStarRot: { value: new THREE.Matrix3() } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), mat); dome.frustumCulled = false; dome.renderOrder = 9999; scene.add(dome);
  const sunDir = new THREE.Vector3(0, 1, 0), moonDir = new THREE.Vector3(0, -1, 0), fog = new THREE.Color(), zen = new THREE.Color(), tmp = [U.uZen.value, U.uHor.value, U.uSunCol.value, U.uCloudLit.value, U.uCloudDark.value];
  const api = { dome, sunDir, moonDir, fog, zen, alt: 1, night: 0, moonLight: 0, uniforms: U, _acc: 99, _hours: -1 };
  /** hours: Malaysia local time (0..24). now: a Date for the season and the lunar phase. Call every frame; the heavy part runs about once a second. */
  api.update = (dt, camera, hours, now = new Date()) => {
    dome.position.copy(camera.position); dome.scale.setScalar(Math.min(camera.far * .8, 480)); U.uTime.value += dt; api._acc += dt;
    if (api._acc < 1 && Math.abs(hours - api._hours) < 1e-4) return; api._acc = 0; api._hours = hours;
    const doy = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5, decl = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (doy + 10) / 365);
    const H = (hours - SOLAR_NOON) * Math.PI / 12; bodyDir(decl, H, sunDir);
    const days = (now.getTime() - NEW_MOON_REF) / 864e5, phase = ((days % SYNODIC) + SYNODIC) % SYNODIC / SYNODIC; // 0 new, .5 full
    bodyDir(decl * .35 + .09 * Math.sin(phase * 6.283), H + phase * 2 * Math.PI, moonDir);
    const alt = Math.asin(Math.max(-1, Math.min(1, sunDir.y))), altDeg = alt * 180 / Math.PI; palette(altDeg, tmp);
    const night = Math.min(1, Math.max(0, (-altDeg - 3) / 11)), tw = Math.max(0, 1 - Math.abs(altDeg - 1) / 11), moonUp = Math.min(1, Math.max(0, (moonDir.y + .05) / .25));
    U.uSun.value.copy(sunDir); U.uMoon.value.copy(moonDir); U.uNight.value = night; U.uTw.value = tw; U.uAltDay.value = alt; U.uPhase.value = phase; U.uMoonLight.value = moonUp * (.25 + .75 * (.5 - .5 * Math.cos(phase * 6.283)));
    // sidereal rotation: the stars wheel around the celestial pole (north, lifted by the latitude)
    const pole = new THREE.Vector3(0, Math.sin(LAT), -Math.cos(LAT)), rot = new THREE.Matrix4().makeRotationAxis(pole, -(hours / 24 * 6.2832 * 1.0027 + doy * .0172)); const e = rot.elements; U.uStarRot.value.set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]);
    fog.copy(U.uHor.value); zen.copy(U.uZen.value); api.alt = alt; api.night = night; api.moonLight = U.uMoonLight.value;
  };
  api.update(0, { position: new THREE.Vector3(), far: 600 }, 12);
  return api;
}
