// 3D fish for the fishing game. Siakap uses a real CC0 model (Khronos "BarramundiFish", textures shrunk). Every other
// species is built from a lofted body (cross-section rings along a profile), textured per species on a canvas
// (countershading, scales, stripes, spots), with proper fins, tail, barbels and eyes. A small vertex shader makes the
// body swim (tail wag) and the ray flap its wings, so one geometry per species is shared by every fish on screen.
// Fish are built nose toward +x, length 1 (scaled by the caller), centre at the origin.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const base = (import.meta.env && import.meta.env.BASE_URL) || '/';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function interp(pts, u) { // piecewise smooth interpolation through [u, value] control points
  if (u <= pts[0][0]) return pts[0][1]; for (let i = 0; i + 1 < pts.length; i++) { const [u0, v0] = pts[i], [u1, v1] = pts[i + 1]; if (u <= u1) { const t = (u - u0) / (u1 - u0 || 1), s = t * t * (3 - 2 * t); return lerp(v0, v1, s); } }
  return pts[pts.length - 1][1];
}

// ---------- species look-up. Lengths are fractions of the body length. Profile points are [u from nose, value].
// ht / hb = body height above / below the axis, w = half width. col: dorsal, flank, belly, accent colours.
const SP = {
  'Puyu': { ht: [[0, .005], [.08, .06], [.3, .13], [.55, .13], [.85, .07], [1, .035]], hb: [[0, .004], [.08, .05], [.3, .1], [.55, .1], [.85, .055], [1, .03]], w: [[0, .004], [.1, .05], [.4, .065], [.8, .04], [1, .015]],
    col: ['#4A4A22', '#8C7A3A', '#CDB979', '#2E2A14'], pat: 'blotch', scale: 1, tail: 'round', tailH: .17, dorsal: [.28, .82, .08, 'spiny'], anal: [.55, .88, .06, 'spiny'], pelvic: .2, pec: .1, eye: .028 },
  'Sepat Siam': { ht: [[0, .005], [.08, .08], [.35, .2], [.6, .18], [.9, .08], [1, .035]], hb: [[0, .004], [.08, .07], [.35, .17], [.6, .15], [.9, .07], [1, .03]], w: [[0, .004], [.1, .04], [.4, .06], [.8, .035], [1, .012]],
    col: ['#6D6A3A', '#C8B866', '#F0E5B2', '#8A5A1A'], pat: 'stripes2', scale: 1, tail: 'round', tailH: .18, dorsal: [.38, .92, .08, 'long'], anal: [.3, .94, .09, 'long'], pelvic: .18, pec: .08, filament: true, eye: .03 },
  'Keli': { ht: [[0, .006], [.1, .05], [.3, .075], [.6, .07], [.85, .05], [1, .035]], hb: [[0, .004], [.1, .04], [.3, .06], [.6, .05], [.85, .04], [1, .03]], w: [[0, .01], [.1, .07], [.25, .075], [.6, .05], [.9, .02], [1, .01]],
    col: ['#2E3430', '#5C645A', '#B5B9AA', '#2A2E2B'], pat: 'mottle', scale: 0, tail: 'round', tailH: .1, dorsal: [.3, .38, .06, 'small'], anal: [.38, .95, .06, 'long'], adipose: [.72, .92], pelvic: .06, pec: .07, barbels: 4, flat: true, eye: .018 },
  'Haruan': { ht: [[0, .005], [.08, .045], [.3, .075], [.65, .075], [.9, .06], [1, .045]], hb: [[0, .004], [.08, .035], [.3, .06], [.65, .06], [.9, .05], [1, .04]], w: [[0, .01], [.08, .05], [.3, .065], [.7, .055], [1, .02]],
    col: ['#27331F', '#4B5B33', '#C9C3A0', '#1A2214'], pat: 'bands', scale: 1, tail: 'round', tailH: .12, dorsal: [.2, .96, .06, 'long'], anal: [.45, .96, .05, 'long'], pelvic: .06, pec: .07, eye: .018, flatHead: true },
  'Belut': { ht: [[0, .004], [.05, .02], [.3, .028], [.8, .026], [1, .012]], hb: [[0, .004], [.05, .02], [.3, .028], [.8, .026], [1, .012]], w: [[0, .004], [.05, .02], [.3, .028], [.8, .026], [1, .008]],
    col: ['#4A3A22', '#7B6238', '#C4A878', '#2A2012'], pat: 'mottle', scale: 0, tail: 'point', tailH: .02, dorsal: [.35, 1, .018, 'long'], anal: [.4, 1, .016, 'long'], pelvic: 0, pec: 0, eye: .01, eel: true },
  'Lampam': { ht: [[0, .006], [.08, .07], [.3, .17], [.55, .16], [.85, .07], [1, .035]], hb: [[0, .004], [.08, .06], [.3, .14], [.55, .12], [.85, .06], [1, .03]], w: [[0, .004], [.1, .04], [.4, .055], [.8, .03], [1, .012]],
    col: ['#6C7480', '#C4CAD2', '#F1F3F5', '#D2542A'], pat: 'scales', scale: 1, tail: 'fork', tailH: .22, tailCol: '#D2542A', dorsal: [.3, .55, .1, 'sail'], anal: [.65, .8, .06, 'small'], pelvic: .1, pec: .1, eye: .03, finCol: '#DE7B52' },
  'Baung': { ht: [[0, .006], [.1, .06], [.3, .09], [.6, .08], [.85, .05], [1, .035]], hb: [[0, .004], [.1, .045], [.3, .065], [.6, .05], [.85, .04], [1, .03]], w: [[0, .01], [.1, .07], [.3, .08], [.6, .05], [1, .014]],
    col: ['#5E4B33', '#9A8260', '#E3D7B4', '#4A3A28'], pat: 'mottle', scale: 0, tail: 'fork', tailH: .18, dorsal: [.3, .4, .09, 'spiny'], anal: [.55, .85, .06, 'small'], adipose: [.62, .85], pelvic: .07, pec: .09, barbels: 4, eye: .018 },
  'Patin': { ht: [[0, .006], [.1, .07], [.32, .115], [.6, .095], [.85, .055], [1, .035]], hb: [[0, .004], [.1, .06], [.32, .095], [.6, .075], [.85, .045], [1, .03]], w: [[0, .01], [.1, .06], [.35, .07], [.7, .04], [1, .012]],
    col: ['#6E7480', '#A4AAB4', '#E8EAEE', '#505660'], pat: 'plain', scale: 0, tail: 'fork', tailH: .2, dorsal: [.28, .38, .12, 'sail'], anal: [.5, .88, .06, 'long'], adipose: [.65, .8], pelvic: .07, pec: .1, barbels: 2, eye: .022 },
  'Toman': { ht: [[0, .005], [.08, .045], [.3, .08], [.65, .08], [.9, .06], [1, .045]], hb: [[0, .004], [.08, .035], [.3, .065], [.65, .065], [.9, .05], [1, .04]], w: [[0, .01], [.08, .05], [.3, .07], [.7, .06], [1, .02]],
    col: ['#1E3322', '#3F6040', '#D2D2B0', '#10200F'], pat: 'bands2', scale: 1, tail: 'round', tailH: .14, dorsal: [.22, .96, .065, 'long'], anal: [.46, .96, .05, 'long'], pelvic: .06, pec: .08, eye: .02, flatHead: true },
  'Kelah': { ht: [[0, .006], [.08, .08], [.3, .16], [.55, .15], [.85, .07], [1, .035]], hb: [[0, .004], [.08, .07], [.3, .13], [.55, .11], [.85, .06], [1, .03]], w: [[0, .004], [.1, .05], [.4, .07], [.8, .035], [1, .012]],
    col: ['#7A5A22', '#D6AE55', '#F4E4B0', '#C0402A'], pat: 'scales', scale: 1, tail: 'fork', tailH: .26, tailCol: '#C84A2A', dorsal: [.3, .55, .1, 'sail'], anal: [.66, .82, .06, 'small'], pelvic: .1, pec: .1, eye: .03, finCol: '#D8572E' },
  'Kelah Bulan': { ht: [[0, .006], [.08, .08], [.3, .16], [.55, .15], [.85, .07], [1, .035]], hb: [[0, .004], [.08, .07], [.3, .13], [.55, .11], [.85, .06], [1, .03]], w: [[0, .004], [.1, .05], [.4, .07], [.8, .035], [1, .012]],
    col: ['#3A4A7A', '#A9BCE6', '#F2F6FF', '#6A8AD8'], pat: 'scales', scale: 1, tail: 'fork', tailH: .26, tailCol: '#6A8AD8', dorsal: [.3, .55, .1, 'sail'], anal: [.66, .82, .06, 'small'], pelvic: .1, pec: .1, eye: .03, finCol: '#7FA0E8' },
  'Tapah': { ht: [[0, .005], [.1, .045], [.3, .065], [.6, .06], [.85, .045], [1, .03]], hb: [[0, .004], [.1, .035], [.3, .05], [.6, .045], [.85, .035], [1, .028]], w: [[0, .01], [.1, .06], [.3, .062], [.6, .04], [1, .012]],
    col: ['#3B4048', '#7A818A', '#D8DAD6', '#2A2E34'], pat: 'plain', scale: 0, tail: 'fork', tailH: .12, dorsal: [.26, .32, .05, 'small'], anal: [.34, .96, .07, 'long'], pelvic: .05, pec: .07, barbels: 4, flat: true, eye: .016 },
  'Kembung': { ht: [[0, .005], [.1, .045], [.32, .075], [.6, .07], [.88, .035], [1, .022]], hb: [[0, .004], [.1, .04], [.32, .065], [.6, .06], [.88, .03], [1, .02]], w: [[0, .004], [.1, .04], [.35, .055], [.8, .03], [1, .01]],
    col: ['#23546E', '#9CC0CC', '#F2F4F2', '#16394A'], pat: 'wavy', scale: 1, tail: 'fork', tailH: .2, dorsal: [.3, .5, .07, 'spiny'], dorsal2: [.58, .72, .05], anal: [.62, .78, .04, 'small'], finlets: [.78, .94], pelvic: .06, pec: .07, eye: .033 },
  'Selar': { ht: [[0, .005], [.1, .06], [.32, .105], [.6, .095], [.88, .045], [1, .028]], hb: [[0, .004], [.1, .055], [.32, .095], [.6, .08], [.88, .04], [1, .025]], w: [[0, .004], [.1, .04], [.35, .052], [.8, .03], [1, .01]],
    col: ['#587E8C', '#B8CBD3', '#F0F4F6', '#E8C437'], pat: 'plain', scale: 1, tail: 'fork', tailH: .22, tailCol: '#E8C437', dorsal: [.32, .5, .07, 'spiny'], dorsal2: [.58, .86, .06], anal: [.6, .86, .05, 'small'], pelvic: .06, pec: .08, eye: .04, finCol: '#E8C437', gillSpot: true },
  'Tongkol': { ht: [[0, .005], [.1, .06], [.3, .1], [.55, .1], [.85, .04], [1, .02]], hb: [[0, .004], [.1, .055], [.3, .09], [.55, .085], [.85, .035], [1, .018]], w: [[0, .004], [.1, .05], [.35, .075], [.75, .045], [1, .012]],
    col: ['#14284A', '#5C7AA0', '#E8ECF0', '#0C1830'], pat: 'wavy', scale: 1, tail: 'lunate', tailH: .3, dorsal: [.3, .5, .08, 'spiny'], dorsal2: [.55, .68, .05], anal: [.58, .72, .04, 'small'], finlets: [.72, .92], pelvic: .05, pec: .1, eye: .028 },
  'Siakap': { real: 'siakap' },
  'Tenggiri': { ht: [[0, .005], [.15, .04], [.32, .06], [.6, .055], [.88, .03], [1, .018]], hb: [[0, .004], [.15, .035], [.32, .052], [.6, .045], [.88, .026], [1, .016]], w: [[0, .004], [.15, .035], [.4, .045], [.8, .026], [1, .009]],
    col: ['#2E5476', '#B8C9D6', '#F2F5F7', '#1C3650'], pat: 'spots', scale: 1, tail: 'lunate', tailH: .24, dorsal: [.32, .55, .055, 'spiny'], dorsal2: [.62, .72, .035], anal: [.62, .74, .035, 'small'], finlets: [.76, .93], pelvic: .035, pec: .06, eye: .026 },
  'Todak': { ht: [[0, .002], [.28, .008], [.36, .032], [.6, .04], [.9, .028], [1, .018]], hb: [[0, .002], [.28, .008], [.36, .03], [.6, .036], [.9, .024], [1, .016]], w: [[0, .002], [.28, .008], [.36, .03], [.6, .036], [.9, .02], [1, .008]],
    col: ['#2A6C7E', '#BFD8DA', '#F6F8F6', '#1A4C5C'], pat: 'plain', scale: 1, tail: 'fork', tailH: .12, dorsal: [.74, .92, .05, 'small'], anal: [.7, .88, .045, 'small'], pelvic: .02, pec: .03, eye: .022, beak: true },
  'Sebarau': { ht: [[0, .005], [.1, .05], [.3, .09], [.6, .085], [.88, .045], [1, .03]], hb: [[0, .004], [.1, .045], [.3, .08], [.6, .07], [.88, .04], [1, .028]], w: [[0, .004], [.1, .04], [.35, .06], [.8, .035], [1, .012]],
    col: ['#4A5E48', '#A9B8A0', '#EFF2EA', '#1F2A1E'], pat: 'bands', scale: 1, tail: 'fork', tailH: .2, tailCol: '#B8543A', dorsal: [.32, .55, .08, 'spiny'], anal: [.62, .8, .05, 'small'], pelvic: .08, pec: .08, eye: .03 },
  'Lais': { ht: [[0, .005], [.12, .05], [.35, .07], [.65, .055], [.9, .035], [1, .025]], hb: [[0, .004], [.12, .04], [.35, .055], [.65, .045], [.9, .03], [1, .022]], w: [[0, .01], [.12, .075], [.35, .08], [.7, .045], [1, .012]],
    col: ['#4F5446', '#8C917A', '#D8D9C6', '#363A2E'], pat: 'mottle', scale: 0, tail: 'fork', tailH: .13, dorsal: [.3, .4, .06, 'small'], anal: [.38, .95, .07, 'long'], pelvic: .05, pec: .07, barbels: 4, flat: true, eye: .016 },
  'Sembilang': { ht: [[0, .005], [.1, .035], [.3, .05], [.7, .045], [1, .02]], hb: [[0, .004], [.1, .035], [.3, .05], [.7, .045], [1, .02]], w: [[0, .01], [.1, .045], [.3, .05], [.7, .035], [1, .01]],
    col: ['#2E2620', '#5C4A3C', '#C9B79A', '#E8D8B0'], pat: 'stripes2', scale: 0, tail: 'point', tailH: .03, dorsal: [.3, .45, .05, 'small'], anal: [.4, 1, .04, 'long'], pelvic: .04, pec: .06, barbels: 4, eye: .014 },
  'Bawal': { ht: [[0, .005], [.1, .1], [.35, .26], [.6, .22], [.88, .09], [1, .04]], hb: [[0, .004], [.1, .09], [.35, .24], [.6, .2], [.88, .08], [1, .035]], w: [[0, .004], [.1, .03], [.4, .045], [.8, .025], [1, .01]],
    col: ['#7A8A94', '#D6DEE2', '#F4F6F6', '#5A6A74'], pat: 'plain', scale: 1, tail: 'fork', tailH: .22, dorsal: [.35, .78, .1, 'sail'], anal: [.4, .8, .1, 'sail'], pelvic: .02, pec: .09, eye: .03 },
  'Kerapu': { ht: [[0, .01], [.1, .07], [.3, .13], [.6, .12], [.88, .07], [1, .05]], hb: [[0, .008], [.1, .065], [.3, .12], [.6, .1], [.88, .06], [1, .045]], w: [[0, .01], [.1, .06], [.35, .085], [.75, .055], [1, .02]],
    col: ['#5A3A24', '#9A6C48', '#D8BC96', '#2A1810'], pat: 'spots', scale: 1, tail: 'round', tailH: .16, dorsal: [.25, .88, .08, 'spiny'], anal: [.62, .88, .06, 'small'], pelvic: .1, pec: .1, eye: .026 },
  'Jenahak': { ht: [[0, .005], [.1, .07], [.3, .14], [.6, .13], [.88, .06], [1, .035]], hb: [[0, .004], [.1, .06], [.3, .12], [.6, .11], [.88, .05], [1, .03]], w: [[0, .004], [.1, .045], [.35, .065], [.8, .035], [1, .012]],
    col: ['#9A2A22', '#D4584A', '#F4D6CC', '#6A1814'], pat: 'plain', scale: 1, tail: 'fork', tailH: .24, tailCol: '#C23A2E', dorsal: [.28, .85, .09, 'spiny'], anal: [.62, .82, .06, 'small'], pelvic: .09, pec: .1, eye: .034 },
  // soft-bodied and shelled catches are built by buildCreature() below
  'Udang Galah': { creature: 'prawn', galah: true, col: '#C4BE98', col2: '#8E8458', claws: true, big: true },
  'Jenggo': { creature: 'prawn', galah: true, jenggo: true, col: '#BDB48A', col2: '#857A4E', claws: true, big: true },
  'Udang Harimau': { creature: 'prawn', col: '#B8895A', stripe: '#3A2A1A' },
  'Ketam Bakau': { creature: 'crab', col: '#5E4A2E', claw: '#B8572A' },
  'Sotong Katak': { creature: 'squid', col: '#C99A86', spot: '#7A3A2A' },
  'Sotong Kurita': { creature: 'octopus', col: '#A8584A', spot: '#5A2418' },
  // ---- more Malaysian species (freshwater, then sea)
  'Seluang': { ht: [[0, .005], [.08, .045], [.35, .085], [.6, .08], [.88, .04], [1, .03]], hb: [[0, .004], [.08, .04], [.35, .075], [.6, .065], [.88, .035], [1, .028]], w: [[0, .004], [.1, .03], [.4, .04], [.8, .022], [1, .01]],
    col: ['#7C8A8C', '#C9D2D4', '#F2F4F4', '#2A2E30'], pat: 'stripes2', scale: 1, tail: 'fork', tailH: .22, dorsal: [.4, .58, .07, 'small'], anal: [.62, .78, .05, 'small'], pelvic: .05, pec: .06, eye: .04 },
  'Tilapia': { ht: [[0, .006], [.08, .08], [.3, .16], [.6, .15], [.88, .07], [1, .04]], hb: [[0, .004], [.08, .07], [.3, .14], [.6, .12], [.88, .06], [1, .035]], w: [[0, .004], [.1, .045], [.4, .065], [.8, .035], [1, .012]],
    col: ['#4A5A46', '#8C9A78', '#E6DCC6', '#2E3A2A'], pat: 'bands', scale: 1, tail: 'round', tailH: .2, dorsal: [.25, .9, .09, 'spiny'], anal: [.6, .82, .06, 'spiny'], pelvic: .1, pec: .1, eye: .03 },
  'Betok': { ht: [[0, .006], [.1, .07], [.35, .12], [.6, .115], [.88, .07], [1, .04]], hb: [[0, .004], [.1, .06], [.35, .1], [.6, .095], [.88, .06], [1, .035]], w: [[0, .004], [.1, .04], [.4, .06], [.8, .035], [1, .012]],
    col: ['#6A5A2E', '#A08A4A', '#D8C898', '#2A2210'], pat: 'blotch', scale: 1, tail: 'round', tailH: .2, dorsal: [.3, .9, .07, 'spiny'], anal: [.55, .9, .06, 'spiny'], pelvic: .08, pec: .09, eye: .035 },
  'Kalui': { ht: [[0, .006], [.08, .09], [.3, .2], [.6, .19], [.88, .09], [1, .04]], hb: [[0, .004], [.08, .08], [.3, .17], [.6, .16], [.88, .08], [1, .035]], w: [[0, .004], [.1, .05], [.4, .07], [.8, .04], [1, .012]],
    col: ['#5E6048', '#9A9A72', '#D8D2B0', '#3A3A28'], pat: 'bands', scale: 1, tail: 'round', tailH: .2, dorsal: [.5, .92, .07, 'small'], anal: [.28, .92, .09, 'long'], pelvic: .22, filament: true, pec: .08, eye: .03 },
  'Pelaga': { ht: [[0, .005], [.08, .05], [.3, .09], [.6, .08], [.88, .045], [1, .03]], hb: [[0, .004], [.08, .045], [.3, .08], [.6, .07], [.88, .04], [1, .028]], w: [[0, .004], [.1, .03], [.4, .04], [.8, .025], [1, .01]],
    col: ['#8A2A4A', '#C8486A', '#E8A0B0', '#3A1020'], pat: 'plain', scale: 1, tail: 'round', tailH: .42, tailCol: '#C02050', dorsal: [.5, .9, .15, 'sail'], anal: [.3, .92, .14, 'sail'], pelvic: .22, filament: true, pec: .08, eye: .045, finCol: '#D8305A' },
  'Jelawat': { ht: [[0, .006], [.08, .07], [.3, .15], [.6, .14], [.88, .07], [1, .04]], hb: [[0, .004], [.08, .06], [.3, .12], [.6, .11], [.88, .06], [1, .035]], w: [[0, .004], [.1, .045], [.4, .065], [.8, .035], [1, .012]],
    col: ['#7A6A3A', '#D2BC78', '#F2E8C0', '#B04A2A'], pat: 'scales', scale: 1, tail: 'fork', tailH: .24, tailCol: '#C8502A', dorsal: [.32, .5, .1, 'sail'], anal: [.62, .78, .05, 'small'], pelvic: .1, pec: .1, eye: .03, finCol: '#D8683A' },
  'Siluk': { ht: [[0, .01], [.08, .06], [.3, .1], [.6, .1], [.88, .06], [1, .04]], hb: [[0, .008], [.08, .06], [.3, .11], [.6, .1], [.88, .06], [1, .04]], w: [[0, .006], [.1, .04], [.4, .05], [.8, .03], [1, .012]],
    col: ['#8A6A24', '#D6B25A', '#F2E2A8', '#4A3410'], pat: 'scales', scale: 1, tail: 'round', tailH: .12, dorsal: [.62, .95, .07, 'long'], anal: [.45, .95, .06, 'long'], pelvic: .08, pec: .14, barbels: 2, eye: .03, flatHead: true },
  'Selayang': { ht: [[0, .005], [.1, .05], [.32, .08], [.6, .075], [.88, .035], [1, .022]], hb: [[0, .004], [.1, .045], [.32, .07], [.6, .065], [.88, .03], [1, .02]], w: [[0, .004], [.1, .04], [.35, .055], [.8, .03], [1, .01]],
    col: ['#4A7A8C', '#A8C8D2', '#F2F6F6', '#1E3C4A'], pat: 'plain', scale: 1, tail: 'fork', tailH: .2, dorsal: [.3, .5, .06, 'spiny'], dorsal2: [.55, .7, .05], anal: [.6, .76, .04, 'small'], finlets: [.74, .9], pelvic: .05, pec: .07, eye: .045, gillSpot: true },
  'Cencaru': { ht: [[0, .005], [.1, .06], [.32, .1], [.6, .09], [.88, .042], [1, .026]], hb: [[0, .004], [.1, .055], [.32, .09], [.6, .078], [.88, .038], [1, .024]], w: [[0, .004], [.1, .04], [.35, .052], [.8, .03], [1, .01]],
    col: ['#4A6A7C', '#A8C2CC', '#F0F4F4', '#2A4658'], pat: 'plain', scale: 1, tail: 'fork', tailH: .2, dorsal: [.32, .5, .07, 'spiny'], dorsal2: [.55, .82, .05], anal: [.58, .84, .05, 'small'], pelvic: .05, pec: .08, eye: .035, gillSpot: true },
  'Parang': { ht: [[0, .004], [.1, .04], [.3, .06], [.6, .055], [.88, .03], [1, .02]], hb: [[0, .004], [.1, .035], [.3, .05], [.6, .045], [.88, .028], [1, .018]], w: [[0, .004], [.1, .03], [.4, .04], [.8, .022], [1, .008]],
    col: ['#6A7E8C', '#C2CED4', '#F4F6F6', '#2A3A46'], pat: 'plain', scale: 1, tail: 'fork', tailH: .2, dorsal: [.4, .55, .04, 'small'], anal: [.6, .78, .05, 'long'], pelvic: .02, pec: .05, eye: .03 },
  'Gelama': { ht: [[0, .005], [.1, .055], [.32, .1], [.6, .09], [.88, .045], [1, .03]], hb: [[0, .004], [.1, .05], [.32, .09], [.6, .075], [.88, .04], [1, .028]], w: [[0, .004], [.1, .04], [.4, .055], [.8, .03], [1, .01]],
    col: ['#8A7A52', '#CDB98A', '#F2E8CC', '#5A4A2A'], pat: 'plain', scale: 1, tail: 'round', tailH: .15, dorsal: [.28, .9, .065, 'long'], anal: [.66, .82, .04, 'small'], pelvic: .06, pec: .07, eye: .035 },
  'Sebelah': { ht: [[0, .006], [.08, .08], [.3, .17], [.6, .16], [.88, .09], [1, .04]], hb: [[0, .004], [.08, .07], [.3, .15], [.6, .14], [.88, .08], [1, .035]], w: [[0, .004], [.1, .02], [.4, .03], [.8, .02], [1, .008]],
    col: ['#7A6A48', '#A89A72', '#E8E0CC', '#4A3A22'], pat: 'mottle', scale: 0, tail: 'round', tailH: .14, dorsal: [.08, .95, .05, 'long'], anal: [.3, .95, .05, 'long'], pelvic: 0, pec: .05, eye: .04 },
  'Duri': { ht: [[0, .006], [.1, .055], [.3, .085], [.6, .075], [.85, .045], [1, .035]], hb: [[0, .004], [.1, .045], [.3, .065], [.6, .055], [.85, .04], [1, .03]], w: [[0, .01], [.1, .07], [.3, .075], [.6, .05], [1, .014]],
    col: ['#46525E', '#7C8896', '#D4D8DC', '#2A323A'], pat: 'plain', scale: 0, tail: 'fork', tailH: .2, dorsal: [.3, .4, .1, 'spiny'], anal: [.55, .85, .07, 'small'], pelvic: .06, pec: .12, barbels: 4, eye: .02 },
  'Kerisi': { ht: [[0, .005], [.1, .06], [.3, .1], [.6, .09], [.88, .04], [1, .025]], hb: [[0, .004], [.1, .055], [.3, .09], [.6, .075], [.88, .035], [1, .022]], w: [[0, .004], [.1, .04], [.35, .055], [.8, .03], [1, .01]],
    col: ['#C8708A', '#E8A4B4', '#F8E4E4', '#E8C437'], pat: 'stripes2', scale: 1, tail: 'fork', tailH: .24, tailCol: '#E8A0A0', dorsal: [.28, .8, .07, 'spiny'], anal: [.6, .78, .05, 'small'], pelvic: .07, pec: .08, eye: .04 },
  'Buntal': { ht: [[0, .01], [.06, .1], [.3, .2], [.6, .2], [.9, .1], [1, .04]], hb: [[0, .008], [.06, .09], [.3, .18], [.6, .18], [.9, .09], [1, .04]], w: [[0, .01], [.06, .09], [.3, .19], [.6, .18], [.9, .08], [1, .03]],
    col: ['#7A6A3A', '#B8A46A', '#F2EAD0', '#3A2E14'], pat: 'spots', scale: 0, tail: 'round', tailH: .12, dorsal: [.72, .82, .06, 'small'], anal: [.72, .82, .05, 'small'], pelvic: 0, pec: .08, eye: .05 },
  'Ikan Merah': { ht: [[0, .005], [.1, .07], [.3, .13], [.6, .12], [.88, .06], [1, .035]], hb: [[0, .004], [.1, .06], [.3, .11], [.6, .1], [.88, .05], [1, .03]], w: [[0, .004], [.1, .045], [.35, .065], [.8, .035], [1, .012]],
    col: ['#B03A30', '#D8584A', '#F4C8C0', '#6A1812'], pat: 'plain', scale: 1, tail: 'fork', tailH: .22, tailCol: '#C4483A', dorsal: [.28, .85, .09, 'spiny'], anal: [.62, .8, .06, 'small'], pelvic: .09, pec: .1, eye: .04 },
  'Tuna Sirip Kuning': { ht: [[0, .005], [.1, .07], [.3, .12], [.55, .12], [.85, .045], [1, .02]], hb: [[0, .004], [.1, .065], [.3, .11], [.55, .1], [.85, .04], [1, .018]], w: [[0, .004], [.1, .06], [.35, .09], [.75, .05], [1, .012]],
    col: ['#10203C', '#5878A0', '#F0F2F0', '#0A1428'], pat: 'plain', scale: 1, tail: 'lunate', tailH: .32, dorsal: [.3, .45, .1, 'sail'], dorsal2: [.52, .66, .1], anal: [.56, .7, .09, 'sail'], finlets: [.72, .92], pelvic: .05, pec: .14, eye: .03, finCol: '#E8C437' },
  'Layar': { ht: [[0, .003], [.22, .015], [.3, .045], [.55, .06], [.88, .035], [1, .02]], hb: [[0, .003], [.22, .015], [.3, .045], [.55, .06], [.88, .035], [1, .02]], w: [[0, .003], [.22, .012], [.3, .03], [.55, .04], [.88, .02], [1, .008]],
    col: ['#1C3A66', '#6A8AB0', '#E6ECF0', '#0C1C3A'], pat: 'bands', scale: 1, tail: 'lunate', tailH: .26, dorsal: [.3, .82, .2, 'sail'], anal: [.7, .82, .04, 'small'], pelvic: .12, pec: .08, eye: .02, beak: true, finCol: '#2A52A0' },
  'Yu Karang': { ht: [[0, .004], [.1, .04], [.3, .07], [.6, .06], [.88, .035], [1, .02]], hb: [[0, .004], [.1, .035], [.3, .06], [.6, .05], [.88, .03], [1, .02]], w: [[0, .006], [.1, .04], [.3, .07], [.65, .045], [1, .012]],
    col: ['#6A7078', '#A8B0B6', '#EEF0F0', '#10161A'], pat: 'plain', scale: 0, tail: 'fork', tailH: .3, tailCol: '#2A3036', dorsal: [.36, .5, .12, 'sail'], dorsal2: [.7, .78, .03], anal: [.72, .8, .04, 'small'], pelvic: .06, pec: .18, eye: .015, finCol: '#3A424A' },
  'Ketam Renjong': { creature: 'crab', col: '#4A7FA8', claw: '#3A6A98', spiky: true },
  'Udang Karang': { creature: 'prawn', col: '#3E7A5A', stripe: '#E8D8A8', lobster: true, big: true },
  'Pari': { ray: true, col: ['#6B5A44', '#8A7658', '#F0E8D8', '#4A3D2C'] },
};
const GENERIC = SP['Selar'];

// ---------- skin texture painted per species (cached)
const texCache = new Map();
function skinTexture(name, sp) {
  if (texCache.has(name)) return texCache.get(name);
  const W = 512, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const [dorsal, flank, belly, accent] = sp.col;
  // v: 0..1 around the body. top (dorsal) at v = .25, belly at v = .75, flanks at v = 0 / .5. Countershading depends on |sin|, so the seam is invisible.
  const grad = g.createLinearGradient(0, 0, 0, H); // vertical axis = around the body
  grad.addColorStop(0, flank); grad.addColorStop(.12, flank); grad.addColorStop(.25, dorsal); grad.addColorStop(.38, flank); grad.addColorStop(.5, flank);
  grad.addColorStop(.62, belly); grad.addColorStop(.75, belly); grad.addColorStop(.88, belly); grad.addColorStop(1, flank);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const rows = [[H * .5, 1], [0, 1], [H, 1]]; // flank centres (v = .5, 0 and 1)
  const flankBand = (y0, h, draw) => { for (const [cy] of rows) draw(cy + y0, h); };
  const rnd = (() => { let s = 13; for (const c of name) s = (s * 31 + c.charCodeAt(0)) | 0; return () => ((s = (s * 1664525 + 1013904223) | 0) >>> 0) / 4294967296; })();
  if (sp.scale) { // scale pattern
    g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1;
    for (let y = 0; y < H; y += 9) for (let x = (y / 9 % 2) * 7; x < W; x += 14) { g.beginPath(); g.arc(x, y, 8, .1, Math.PI - .1); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.08)'; for (let y = 4; y < H; y += 9) for (let x = (y / 9 % 2) * 7 + 7; x < W; x += 14) { g.beginPath(); g.arc(x, y, 8, .1, Math.PI - .1); g.stroke(); }
  }
  const on = fn => { fn(H * .5); fn(0); fn(H); };
  if (sp.pat === 'stripes2') on(cy => { g.fillStyle = accent; g.globalAlpha = .75; g.fillRect(W * .12, cy - 11, W * .8, 5); g.fillRect(W * .12, cy + 10, W * .8, 5); g.globalAlpha = 1; });
  if (sp.pat === 'bands') on(cy => { g.fillStyle = 'rgba(15,25,10,.5)'; for (let i = 0; i < 9; i++) { const x = W * (.12 + i * .095); g.save(); g.translate(x, cy); g.rotate(.5); g.fillRect(-4, -24, 9, 48); g.restore(); } });
  if (sp.pat === 'bands2') on(cy => { g.fillStyle = 'rgba(6,14,6,.6)'; for (let i = 0; i < 8; i++) { const x = W * (.14 + i * .1); g.beginPath(); g.moveTo(x - 6, cy - 28); g.lineTo(x + 18, cy + 28); g.lineTo(x + 28, cy + 28); g.lineTo(x + 6, cy - 28); g.fill(); } g.fillRect(W * .05, cy - 3, W * .85, 6); });
  if (sp.pat === 'blotch') on(cy => { g.fillStyle = accent; g.beginPath(); g.ellipse(W * .86, cy - 4, 14, 16, 0, 0, 7); g.fill(); g.globalAlpha = .35; for (let i = 0; i < 5; i++) g.fillRect(W * (.2 + i * .13), cy - 22, 24, 40); g.globalAlpha = 1; });
  if (sp.pat === 'mottle') { g.globalAlpha = .22; for (let i = 0; i < 140; i++) { g.fillStyle = rnd() < .5 ? accent : '#fff'; g.beginPath(); g.ellipse(rnd() * W, rnd() * H * .75, 6 + rnd() * 16, 4 + rnd() * 8, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  if (sp.pat === 'wavy') { g.strokeStyle = accent; g.globalAlpha = .7; g.lineWidth = 3; for (let k = 0; k < 7; k++) { const cy0 = H * .25 + (k - 3) * 6 - (k % 2) * 3; g.beginPath(); for (let x = W * .1; x < W * .95; x += 6) { const y = cy0 + Math.sin(x * .16 + k) * 3 + (x / W) * 12; x === W * .1 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }
  if (sp.pat === 'spots') on(cy => { g.fillStyle = accent; g.globalAlpha = .65; for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(W * (.22 + i * .056) + (r % 2) * 8, cy - 16 + r * 14, 4.5, 3.6, 0, 0, 7); g.fill(); } g.globalAlpha = 1; });
  if (sp.gillSpot) on(cy => { g.fillStyle = '#10161A'; g.beginPath(); g.ellipse(W * .2, cy - 14, 9, 9, 0, 0, 7); g.fill(); });
  // lateral line and a soft sheen
  on(cy => { g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * .17, cy - 26); g.bezierCurveTo(W * .4, cy - 34, W * .6, cy - 26, W * .95, cy - 14); g.stroke(); });
  const sheen = g.createLinearGradient(0, 0, 0, H); sheen.addColorStop(.2, 'rgba(255,255,255,0)'); sheen.addColorStop(.3, 'rgba(255,255,255,.13)'); sheen.addColorStop(.42, 'rgba(255,255,255,0)'); g.fillStyle = sheen; g.fillRect(0, 0, W, H);
  // gill cover and mouth line shading on the head
  g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(W * .19, 0, 2, H);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 2;
  texCache.set(name, t); return t;
}

// ---------- geometry
const NS = 34, NR = 18;
function bodyGeo(sp) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NS; i++) {
    const u = Math.pow(i / NS, 1.15), x = .5 - u, ht = interp(sp.ht, u), hb = interp(sp.hb, u), w = interp(sp.w, u);
    for (let j = 0; j <= NR; j++) {
      const th = j / NR * Math.PI * 2, s = Math.sin(th), c = Math.cos(th), flat = sp.flat || sp.flatHead ? (u < .3 ? 1.25 : 1) : 1;
      const sq = Math.sign(c) * Math.pow(Math.abs(c), .85); // slightly boxy cross-section
      pos.push(x, (s > 0 ? ht : hb) * s - (sp.flatHead && u < .22 ? .004 : 0), w * sq * flat); uv.push(u, j / NR);
    }
  }
  for (let i = 0; i < NS; i++) for (let j = 0; j < NR; j++) { const a = i * (NR + 1) + j, b = a + NR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function shapeGeo(points, color, z = 0, mirror = false) { // flat polygon in the xy plane (double sided), coloured base -> tip
  const sh = new THREE.Shape(); points.forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  const g = new THREE.ShapeGeometry(sh, 6); const p = g.attributes.position, col = new Float32Array(p.count * 3), c0 = new THREE.Color(color), c1 = c0.clone().lerp(new THREE.Color('#ffffff'), .25), dk = c0.clone().multiplyScalar(.7);
  let xmin = 1e9, xmax = -1e9; for (let i = 0; i < p.count; i++) { xmin = Math.min(xmin, p.getX(i)); xmax = Math.max(xmax, p.getX(i)); }
  for (let i = 0; i < p.count; i++) { const t = clamp((p.getX(i) - xmin) / (xmax - xmin || 1), 0, 1), c = dk.clone().lerp(c1, 1 - Math.abs(t - .5) * 1.2); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (z) g.translate(0, 0, z); void mirror; return g;
}
function finPoly(kind, x0, x1, h, base, top) { // dorsal (top=true) or anal fin along the body between u-fractions; returns points in xy
  const xs = .5 - x0, xe = .5 - x1, yb = s => (top ? 1 : -1) * base(s), n = 10, pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(xs, xe, t); pts.push([x, yb(.5 - x) ]); }
  const out = [...pts]; const sgn = top ? 1 : -1;
  for (let i = n; i >= 0; i--) { const t = i / n, x = lerp(xs, xe, t); let f = 1;
    if (kind === 'sail') f = Math.pow(1 - t, .6) * Math.sin(Math.PI * Math.min(1, t * 1.5 + .1)); else if (kind === 'spiny') f = 1 - .5 * t; else if (kind === 'long') f = .55 + .45 * Math.sin(t * Math.PI); else f = Math.sin(Math.PI * clamp(t * .9 + .05, 0, 1));
    out.push([x - (kind === 'sail' ? t * .04 : 0), yb(.5 - x) + sgn * h * Math.max(.12, f)]); }
  return out;
}
function tailPoly(type, h) {
  const x = -.5; const o = [];
  if (type === 'fork') { o.push([x + .005, .012], [x - .09, h * .62], [x - .16, h], [x - .115, h * .1], [x - .15, -h * .95], [x - .09, -h * .6], [x + .005, -.012]); }
  else if (type === 'lunate') { o.push([x + .005, .012], [x - .07, h * .5], [x - .15, h * 1.0], [x - .125, h * .1], [x - .15, -h * 1.0], [x - .07, -h * .5], [x + .005, -.012]); }
  else if (type === 'point') { o.push([x + .005, .006], [x - .06, .01], [x - .1, 0], [x - .06, -.01], [x + .005, -.006]); }
  else { o.push([x + .005, .012], [x - .05, h * .5], [x - .12, h * .48], [x - .15, h * .1], [x - .15, -h * .1], [x - .12, -h * .48], [x - .05, -h * .5], [x + .005, -.012]); }
  return o;
}
function rayGeos(sp) {
  const N = 26, top = [], bot = [], tc = new THREE.Color(sp.col[1]), tc2 = new THREE.Color(sp.col[3]), bc = new THREE.Color(sp.col[2]);
  const make = up => { const pos = [], col = [], idx = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const a = i / N * 2 - 1, b = j / N * 2 - 1; // a: along length, b: across wings
      const ex = Math.pow(Math.abs(b), 1.8), r = clamp(1 - (Math.pow(Math.abs(a), 1.9) + ex), 0, 1), edge = Math.pow(r, .55); // diamond-ish outline
      const x = a * .38 + .08 * (1 - Math.abs(b)), z = b * .5, y = (up ? 1 : -.4) * (.09 * Math.pow(Math.max(0, 1 - Math.abs(b) * 1.3), 1.5) * Math.pow(1 - Math.abs(a), .8) + .008) * (edge > .01 ? 1 : 0.2);
      pos.push(x * (edge > .001 ? 1 : 1) , y, z * Math.sqrt(Math.max(.0001, edge)) * (1.0));
      const c = (up ? tc : bc).clone(); if (up) c.lerp(tc2, (Math.sin(i * .9 + j * 1.3) * .5 + .5) * .35); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i * (N + 1) + j; if (up) idx.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); else idx.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  top.push(make(true)); bot.push(make(false));
  const tail = new THREE.CylinderGeometry(.006, .02, .55, 6); tail.rotateZ(Math.PI / 2); tail.translate(-.3 - .02, .0, 0);
  const tcol = new Float32Array(tail.attributes.position.count * 3); for (let i = 0; i < tcol.length; i += 3) { tcol[i] = tc.r * .8; tcol[i + 1] = tc.g * .8; tcol[i + 2] = tc.b * .8; } tail.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  return { top: top[0], bot: bot[0], tail };
}

// ---------- swim shader: bends the body sideways along its length (or flaps the ray's wings). Shared uniforms per fish instance.
function addSwim(mat, U, mode, lenAxis = 'x', sideAxis = 'z', nose = 1) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uT = U.t; sh.uniforms.uAmp = U.amp; sh.uniforms.uSpd = U.spd;
    sh.vertexShader = 'uniform float uT; uniform float uAmp; uniform float uSpd;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float _l = ${lenAxis === 'x' ? 'position.x' : 'position.z'} * ${nose.toFixed(1)};
      float _f = clamp((0.5 - _l) / 1.0, 0.0, 1.0);
      ${mode === 'ray' ? `transformed.y += sin(uT * uSpd - position.x * 7.0) * uAmp * 0.5 * abs(position.z) * 1.2;` : `float _w = sin(uT * uSpd - _f * 5.5) * uAmp * (0.15 + 1.2 * _f * _f);
      transformed.${sideAxis} += _w;`}`);
  };
  mat.customProgramCacheKey = () => 'swim' + mode + lenAxis + sideAxis + nose;
}
const mk = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .45, metalness: .05 }, o));

// geometry cache per species (shared), meshes per fish
const geoCache = new Map();
function partsFor(name) {
  if (geoCache.has(name)) return geoCache.get(name);
  const sp = SP[name] || GENERIC, P = { sp, body: null, fins: [], extra: [] };
  if (sp.ray) { Object.assign(P, rayGeos(sp)); geoCache.set(name, P); return P; }
  P.body = bodyGeo(sp);
  const topY = s => interp(sp.ht, s) * .92, botY = s => interp(sp.hb, s) * .92, finCol = sp.finCol || sp.col[1];
  const add = (geo, color, o = {}) => P.fins.push({ geo, color, ...o });
  add(shapeGeo(tailPoly(sp.tail, sp.tailH), sp.tailCol || finCol), sp.tailCol || finCol, { tail: true });
  const dor = (d, key) => { if (!d) return; add(shapeGeo(finPoly(d[3] || 'small', d[0], d[1], d[2], topY, true), finCol), finCol); void key; };
  dor(sp.dorsal, 'd'); if (sp.dorsal2) dor([sp.dorsal2[0], sp.dorsal2[1], sp.dorsal2[2], 'small'], 'd2');
  if (sp.anal) add(shapeGeo(finPoly(sp.anal[3] || 'small', sp.anal[0], sp.anal[1], sp.anal[2], botY, false), finCol), finCol);
  if (sp.adipose) add(shapeGeo(finPoly('small', sp.adipose[0], sp.adipose[1], .03, topY, true), sp.col[0]), sp.col[0]);
  if (sp.finlets) { const [a, b] = sp.finlets; for (let i = 0; i < 6; i++) { const u = lerp(a, b, i / 5), x = .5 - u, y = topY(u), y2 = -botY(u); add(shapeGeo([[x + .02, y], [x - .01, y + .028], [x - .02, y]], sp.col[0]), sp.col[0]); add(shapeGeo([[x + .02, y2], [x - .01, y2 - .028], [x - .02, y2]], sp.col[2]), sp.col[2]); } }
  if (sp.pelvic) { const u = .36, x = .5 - u, y = -botY(u); for (const s of [-1, 1]) add(shapeGeo([[x + .03, y], [x - sp.pelvic, y - sp.pelvic * .8], [x - .02, y + .005]], finCol), finCol, { z: s * .02, rotX: s * .55 }); }
  if (sp.pec) { const u = .24, x = .5 - u, s0 = sp.eel ? 0 : 1; if (s0) for (const s of [-1, 1]) add(shapeGeo([[x + .01, 0], [x - sp.pec * 1.2, -sp.pec * .5], [x - sp.pec * 1.1, sp.pec * .1], [x - .005, .015]], finCol), finCol, { z: s * (interp(sp.w, u) + .002), rotX: 0, rotY: s * .5 }); }
  if (sp.filament) for (const s of [-1, 1]) add(shapeGeo([[.14, -.12], [.02, -.34], [.13, -.1]], '#C98A3A'), '#C98A3A', { z: s * .02 });
  geoCache.set(name, P); return P;
}

// ---------- public API
let realFish = null;
function loadReal() { if (!realFish) realFish = new GLTFLoader().loadAsync(`${base}models/fish/siakap.glb`).catch(() => null); return realFish; }
let jenggoGlb = null;
function loadJenggo() { if (!jenggoGlb) jenggoGlb = new GLTFLoader().loadAsync(`${base}models/fish/jenggo.glb`).catch(() => null); return jenggoGlb; }
export const preloadFish = () => { loadJenggo(); return loadReal(); };

/** returns { root, U } : root is a Group with the fish (nose +x, length ~1). Call update(dt) each frame; U.amp/spd set swim intensity. */
export function buildFish(name) {
  if (SP[name] && SP[name].creature) return buildCreature(name, SP[name]);
  const sp = SP[name] || GENERIC, U = { t: { value: Math.random() * 9 }, amp: { value: .03 }, spd: { value: 7 } };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const api = { root, body, U, name, depthTint: [], update(dt, speed) { U.t.value += dt; U.spd.value = 5 + speed * 7; U.amp.value = .018 + Math.min(1, speed) * .05; }, tint(c) { api.depthTint.forEach(m => m.color.copy(m.userData.base).multiply(c)); } };
  const reg = m => { m.userData.base = m.color.clone(); api.depthTint.push(m); return m; };
  if (sp.real) { // Siakap: real model, rotated so the nose points +x and normalised to length 1
    const holder = new THREE.Group(); body.add(holder);
    loadReal().then(gltf => { if (!gltf) { fallback(holder, 'Selar'); return; } const m = gltf.scene.clone(true); const bb = new THREE.Box3().setFromObject(m), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
      m.position.sub(c); const w = new THREE.Group(); w.add(m); w.scale.setScalar(1 / sz.z); w.rotation.y = Math.PI / 2; holder.add(w);
      m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness = .08; o.material.metalnessMap = null; o.material.roughness = .5; o.material.envMapIntensity = 0; addSwim(o.material, U, 'fish', 'z', 'x', 1); reg(o.material); o.frustumCulled = false; } }); });
    api.real = true; return api;
  }
  function fallback(h, nm) { const f = buildFish(nm); h.add(f.root); api.update = (dt, s) => f.update(dt, s); }
  if (sp.ray) {
    const P = partsFor(name), tex = null; void tex;
    const mt = reg(mk('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: .6 })); addSwim(mt, U, 'ray');
    body.add(new THREE.Mesh(P.top, mt), new THREE.Mesh(P.bot, mt));
    const tl = reg(mk('#ffffff', { vertexColors: true })); body.add(new THREE.Mesh(P.tail, tl));
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.014, 8, 6), mk('#111')); e.position.set(.26, .08, s * .06); body.add(e); }
    return api;
  }
  const P = partsFor(name), tex = skinTexture(name, sp);
  const bm = reg(mk('#ffffff', { map: tex, roughness: .38, metalness: .08 })); addSwim(bm, U, 'fish');
  const bodyMesh = new THREE.Mesh(P.body, bm); body.add(bodyMesh);
  for (const f of P.fins) {
    const m = reg(mk('#ffffff', { vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: .92, roughness: .6 })); addSwim(m, U, 'fish');
    const me = new THREE.Mesh(f.geo, m); if (f.z) me.position.z = f.z; if (f.rotX) me.rotation.x = f.rotX; if (f.rotY) me.rotation.y = f.rotY; body.add(me);
  }
  // eyes
  const ey = sp.eye || .025, eu = .09, ex = .5 - eu, ez = interp(sp.w, eu) * .93, eyy = interp(sp.ht, eu) * .35;
  for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(ey, 12, 8), reg(mk('#E8D9A0', { roughness: .2 }))), pu = new THREE.Mesh(new THREE.SphereGeometry(ey * .62, 10, 8), mk('#0A0A0A', { roughness: .1 })); eye.position.set(ex, eyy, s * ez); pu.position.set(ex + ey * .35, eyy, s * (ez + ey * .45)); body.add(eye, pu); addSwim(eye.material, U, 'fish'); addSwim(pu.material, U, 'fish'); }
  // barbels (catfish)
  if (sp.barbels) { const n = sp.barbels, bmt = reg(mk(sp.col[1], { roughness: .7 })); addSwim(bmt, U, 'fish');
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, long = i < 2 ? 1 : .6, g = new THREE.CylinderGeometry(.002, .004, .13 * long * (sp.flat ? 1.3 : 1), 5); g.translate(0, -.065 * long, 0); const b = new THREE.Mesh(g, bmt); b.position.set(.5 - .015, -.01 - (i > 1 ? .012 : 0), s * (.03 + (i > 1 ? .004 : .015))); b.rotation.set(0, 0, 1.2 + (i > 1 ? .2 : 0)); b.rotation.x = s * .6; body.add(b); } }
  // mouth line
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(.03, .004, interp(sp.w, .02) * 1.6 + .01), mk('#2A1410')); mouth.position.set(.5 - .012, -.004, 0); body.add(mouth); addSwim(mouth.material, U, 'fish');
  if (sp.beak) { /* long slender beak comes from the profile; add a dark tip */ }
  return api;
}
export const FISH_NAMES = Object.keys(SP);

// ---------- prawns, crabs, squid and octopus: small articulated models built from primitives (nose +x, length ~1)
function buildCreature(name, sp) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const tints = []; let ph = Math.random() * 9;
  const reg = m => { m.userData.base = m.color.clone(); tints.push(m); return m; };
  const mt = (c, o = {}) => reg(mk(c, Object.assign({ roughness: .5, flatShading: true }, o)));
  const ell = (rx, ry, rz, m, x = 0, y = 0, z = 0, par = body, seg = 10) => { const e = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(6, seg - 2)), m); e.scale.set(rx, ry, rz); e.position.set(x, y, z); par.add(e); return e; };
  const cyl = (r0, r1, len, m, par = body) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 6), m); c.rotation.z = Math.PI / 2; c.position.x = len / 2; const g = new THREE.Group(); g.add(c); par.add(g); return g; }; // lies along +x from the group's origin
  const eyeM = () => reg(mk('#0E0E0E', { roughness: .15 }));
  const anim = [];
  if (sp.galah) { // Udang galah (Macrobrachium rosenbergii), from photos: translucent beige-amber carapace, blue-black banded tail, blue tail fan,
    // very long electric-blue spiny second legs with white joints, long pale antennae, long white walking legs. sp.jenggo = a huge old male.
    const J = sp.jenggo ? 1 : 0, BL = '#1745C8', BLD = '#0A1C5E', WH = '#D3E2F2', TAN = '#CDAE78';
    const shell = mt(sp.col, { transparent: true, opacity: .93, roughness: .35 }), shell2 = mt(sp.col2 || '#A99868', { roughness: .45 }), band = mt('#2A5E86', { roughness: .4 }), amber = mt('#CDB67C', { roughness: .4, transparent: true, opacity: .95 }), maroon = mt('#3A1612', { roughness: .15 }), tanM = mt(TAN, { roughness: .5 }), blue = mt(BL, { roughness: .32, metalness: .12 }), blueD = mt(BLD, { roughness: .4 }), white = mt(WH, { roughness: .4 }), pale = mt('#D9D2B8', { roughness: .5 });
    const S = 1 + J * .18; // bigger body for the jenggo
    // head and carapace: deep, rounded, translucent
    ell(.25 * S, .098 * S, .104 * S, shell, .25, .005, 0); ell(.13 * S, .078 * S, .088 * S, shell2, .12, .038, 0); // carapace + darker dorsal saddle
    const ros = new THREE.Mesh(new THREE.ConeGeometry(.022, .26, 6), shell2); ros.rotation.z = -Math.PI / 2 + .22; ros.position.set(.5, .105, 0); body.add(ros); // long upswept rostrum
    for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.007, .024, 4), blueD); t.position.set(.4 + i * .03, .125 + i * .0045, 0); body.add(t); } // rostral teeth
    // abdomen: six curved segments, each with a dark blue band, getting bluer toward the tail
    const ab = new THREE.Group(); ab.position.set(.08, .0, 0); body.add(ab); let x = 0, y = 0;
    for (let i = 0; i < 6; i++) { const r = (.092 - i * .0085) * S, seg = ell(.062, r, r * .98, i > 4 ? blueD : amber, x, y, 0, ab, 10); ell(i > 4 ? .02 : .032, r * 1.04, r * 1.02, i > 4 ? blueD : band, x - .03, y, 0, ab, 8); void seg; x -= .074; y -= i < 4 ? .012 : -.004; }
    const fan = new THREE.Group(); fan.position.set(x - .01, y, 0); ab.add(fan); ell(.075, .012, .03, blueD, -.05, 0, 0, fan, 6);
    for (const z of [-1, 1]) for (const k of [0, 1]) { const f = ell(.075, .01, .034, k ? blue : blueD, -.045, 0, z * (.04 + k * .03), fan, 6); f.rotation.y = z * (.2 + k * .25); ell(.012, .011, .035, mt('#E0902E'), -.075, 0, z * (.04 + k * .03), fan, 5).rotation.y = z * (.2 + k * .25); }
    // eyes on short stalks, dark red-black
    for (const z of [-1, 1]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.008, .01, .05, 6), tanM); st.position.set(.43, .07, z * .06); st.rotation.x = z * .6; body.add(st); ell(.022, .022, .022, maroon, .435, .1, z * .085, body, 8); }
    // antennae: two very long pale feelers that sway, and two short antennules
    for (const z of [-1, 1]) { const an = cyl(.005, .0015, 1.5 + J * .3, tanM); an.position.set(.45, .03, z * .035); an.rotation.y = -z * .28; an.rotation.z = .08; anim.push(t => { an.rotation.y = -z * (.28 + Math.sin(t * 1.6 + z) * .1); an.rotation.z = .08 + Math.sin(t * 1.1 + z * 2) * .05; });
      const a2 = cyl(.004, .0015, .32, tanM); a2.position.set(.46, .045, z * .02); a2.rotation.y = -z * .12; }
    // walking legs: four long thin pale pairs, with a tiny white joint
    const legs = []; for (let i = 0; i < 4; i++) for (const z of [-1, 1]) { const lg = cyl(.007, .004, .15, white); lg.position.set(.31 - i * .05, -.06, z * .05); lg.rotation.z = -.55 - i * .1; lg.rotation.y = z * -(.9 + i * .2); const lo = cyl(.004, .0022, .17, white, lg); lo.position.x = .15; lo.rotation.z = -.75; const kn = ell(.008, .008, .008, white, .15, 0, 0, lg, 5); void kn; legs.push([lg, i, z]); }
    anim.push(t => legs.forEach(([lg, i, z]) => { lg.rotation.x = Math.sin(t * 7 + i * 1.1) * .25 * z; }));
    // the signature feature: two very long second legs (chelipeds): merus, carpus, palm and fingers in electric blue, white at the joints, covered in spines
    const CL = 1 + J * .28;
    for (const z of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(.36, -.03, z * .075); arm.rotation.y = -z * .2; arm.rotation.z = -.05; body.add(arm);
      const seg = (len, r0, r1, par, mat = blue, spines = 0) => { const g = cyl(r0, r1, len, mat, par); for (let k = 0; k < spines; k++) { const s2 = new THREE.Mesh(new THREE.ConeGeometry(r0 * .45, r0 * 1.6, 4), blueD); s2.position.set(len * (.12 + .78 * k / Math.max(1, spines - 1)), r0 * 1.1, 0); s2.rotation.z = 0; g.add(s2); const s3 = s2.clone(); s3.position.y = -r0 * 1.1; s3.rotation.z = Math.PI; g.add(s3); for (const q of [-1, 1]) { const s4 = s2.clone(); s4.position.y = 0; s4.position.z = q * r0 * 1.1; s4.rotation.x = q * Math.PI / 2; g.add(s4); } } return g; };
      const joint = (par, px) => { const j = ell(.02, .02, .02, white, px, 0, 0, par, 6); return j; };
      const merus = seg(.4 * CL, .036, .03, arm, blue, 14); joint(merus, .4 * CL);
      const carp = seg(.16 * CL, .03, .026, merus, blue, 4); carp.position.x = .4 * CL; carp.rotation.y = z * .12; joint(carp, .16 * CL);
      const palm = seg(.34 * CL, .04, .032, carp, blue, 16); palm.position.x = .16 * CL; ell(.16 * CL, .05, .045, blue, .16 * CL, 0, 0, palm, 10); ell(.012, .05, .046, white, .005, 0, 0, palm, 6);
      for (const f of [-1, 1]) { const fg = new THREE.Mesh(new THREE.ConeGeometry(.02, .16 * CL, 6), blue); fg.rotation.z = -Math.PI / 2 - f * .08; fg.position.set(.34 * CL + .06, f * .016, 0); palm.add(fg); const tp = new THREE.Mesh(new THREE.ConeGeometry(.007, .04, 5), white); tp.rotation.z = -Math.PI / 2; tp.position.set(.34 * CL + .16 * CL, f * .006, 0); palm.add(tp); }
      anim.push(t => { arm.rotation.y = -z * (.2 + Math.sin(t * 1.4 + z) * .05); carp.rotation.z = Math.sin(t * 1.4 + z * 1.7) * .05; });
    }
    anim.push(t => { ab.rotation.z = Math.sin(t * 3.5) * .06; });
    body.position.x = -.12;
    if (sp.jenggo) { // the real model (scanned langoustine body, claws re-styled as the long blue prawn claws; scripts/build-jenggo.mjs) replaces the primitive one once loaded
      loadJenggo().then(gltf => { if (!gltf) return; const keep = [...body.children]; keep.forEach(c => { c.visible = false; });
        const m = gltf.scene.clone(true), holder = new THREE.Group(); holder.scale.setScalar(1.15); holder.add(m); body.add(holder);
        m.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); reg(o.material); } });
        const part = n => m.getObjectByName(n), ca = part('claw_a'), cb = part('claw_b'), aa = part('ant_a'), ab2 = part('ant_b');
        anim.push(t => { // gentle sway: claws held out, feelers drifting
          if (ca) { ca.rotation.y = Math.sin(t * 1.4) * .05; ca.rotation.z = Math.sin(t * 1.1) * .03; } if (cb) { cb.rotation.y = Math.sin(t * 1.4 + 1.7) * .05; cb.rotation.z = Math.sin(t * 1.1 + 1) * .03; }
          if (aa) aa.rotation.y = Math.sin(t * 1.6) * .1; if (ab2) ab2.rotation.y = Math.sin(t * 1.6 + 2) * .1; });
      });
    }
  } else
  if (sp.creature === 'prawn') {
    const bm = mt(sp.col), sm = sp.stripe ? mt(sp.stripe) : bm, cm = mt(sp.claw || sp.col);
    ell(.17, .075, .08, bm, .27, 0, 0); // carapace
    const ros = new THREE.Mesh(new THREE.ConeGeometry(.02, .15, 5), bm); ros.rotation.z = -Math.PI / 2; ros.position.set(.47, .05, 0); body.add(ros);
    const ab = new THREE.Group(); ab.position.set(.12, 0, 0); body.add(ab); let x = 0, y = 0;
    for (let i = 0; i < 6; i++) { const r = .075 - i * .0085, seg = ell(.07, r, r * .95, i % 2 && sp.stripe ? sm : bm, x, y, 0, ab, 8); x -= .085; y -= (i < 3 ? .006 : -.004) ; void seg; }
    const fan = new THREE.Group(); fan.position.set(x - .02, y, 0); ab.add(fan); for (const z of [-.04, 0, .04]) { const f = ell(.07, .008, .028, sp.stripe ? sm : bm, -.04, 0, z, fan, 6); f.rotation.y = z * 4; }
    for (const z of [-1, 1]) { ell(.02, .02, .02, eyeM(), .4, .06, z * .05, body, 6); const an = cyl(sp.lobster ? .012 : .004, .002, sp.lobster ? 1.05 : .6, bm); an.position.set(.42, .045, z * .03); an.rotation.y = -z * .35; an.rotation.z = .1; anim.push(t => { an.rotation.y = -z * (.35 + Math.sin(t * 3 + z) * .1); }); }
    const legs = []; for (let i = 0; i < 5; i++) for (const z of [-1, 1]) { const lg = cyl(.006, .003, .12, bm); lg.position.set(.34 - i * .045, -.05, z * .045); lg.rotation.z = -1.15; lg.rotation.y = z * -.5; legs.push([lg, i, z]); }
    anim.push(t => legs.forEach(([lg, i, z]) => { lg.rotation.x = Math.sin(t * 9 + i * .9) * .35 * z; }));
    if (sp.claws) for (const z of [-1, 1]) { const arm = cyl(.014, .01, .42, cm); arm.position.set(.4, -.01, z * .08); arm.rotation.y = -z * .18; const h = ell(.06, .028, .02, cm, .45, 0, 0, arm, 8); const f = new THREE.Mesh(new THREE.ConeGeometry(.012, .09, 5), cm); f.rotation.z = -Math.PI / 2; f.position.set(.52, 0, 0); arm.add(f); anim.push(t => { arm.rotation.y = -z * (.18 + Math.sin(t * 2 + z) * .06); }); void h; }
    anim.push(t => { ab.rotation.z = Math.sin(t * 5) * .08; });
    if (sp.lobster) body.scale.set(1, 1.8, 1.8);
    body.position.x = -.08;
  } else if (sp.creature === 'crab') {
    const bm = mt(sp.col), cm = mt(sp.claw), lm = mt(sp.col);
    const shell = ell(.26, .085, .34, bm, 0, 0, 0, body, 12); shell.rotation.y = Math.PI / 2; // wider than long
    ell(.2, .04, .26, mt('#7A6240'), 0, .06, 0, body, 10);
    if (sp.spiky) for (const z of [-1, 1]) { const sp2 = new THREE.Mesh(new THREE.ConeGeometry(.03, .14, 5), bm); sp2.rotation.x = z * Math.PI / 2; sp2.position.set(0, 0, z * .4); body.add(sp2); }
    for (const z of [-1, 1]) {
      ell(.018, .018, .018, eyeM(), .24, .12, z * .1, body, 6);
      const arm = new THREE.Group(); arm.position.set(.2, 0, z * .28); body.add(arm); const a1 = cyl(.035, .03, .2, cm, arm); a1.rotation.y = -z * .5 + .3; const hand = ell(.1, .06, .045, cm, .2, 0, 0, a1, 8); const f1 = new THREE.Mesh(new THREE.ConeGeometry(.03, .14, 5), cm); f1.rotation.z = -Math.PI / 2; f1.position.set(.32, .02, 0); a1.add(f1); const f2 = f1.clone(); f2.position.set(.32, -.02, 0); f2.scale.set(.8, 1, .8); a1.add(f2); anim.push(t => { a1.rotation.y = -z * .5 + .3 + Math.sin(t * 2.2 + z) * .15; f1.rotation.z = -Math.PI / 2 + Math.sin(t * 4 + z) * .1; }); void hand;
      for (let i = 0; i < 4; i++) { const lg = cyl(.018, .01, .24, lm); lg.position.set(.12 - i * .1, -.02, z * .3); lg.rotation.y = z * (Math.PI / 2 - .35 + i * .12); lg.rotation.z = -.35; anim.push(t => { lg.rotation.z = -.35 + Math.sin(t * 8 + i * 1.3 + z) * .2; }); }
    }
    body.position.set(.02, .02, 0);
  } else if (sp.creature === 'squid') {
    const bm = mt(sp.col), fm = mt(sp.col, { transparent: true, opacity: .9 }), dm = mt(sp.spot);
    const mantle = new THREE.Group(); mantle.position.x = -.06; body.add(mantle); ell(.34, .13, .15, bm, -.2, 0, 0, mantle, 12);
    for (let i = 0; i < 9; i++) ell(.02, .012, .012, dm, -.38 + (i % 3) * .1, .1 + (i % 2) * .01, (i % 3 - 1) * .06, mantle, 5);
    for (const z of [-1, 1]) { const fin = ell(.26, .012, .1, fm, -.22, 0, z * .15, mantle, 10); anim.push(t => { fin.rotation.x = z * Math.sin(t * 6) * .35; fin.position.y = Math.sin(t * 6 + 1) * .01; }); }
    ell(.09, .08, .09, bm, .18, 0, 0, body, 10);
    for (const z of [-1, 1]) { const e = ell(.045, .045, .03, mt('#E8E0C0', { roughness: .2 }), .2, .02, z * .085, body, 8); ell(.022, .022, .018, eyeM(), .22, .02, z * .105, e.parent, 6).position.set(.22, .02, z * .11); }
    const arms = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, g = cyl(.02, .004, .22, bm); g.position.set(.24, Math.sin(a) * .05, Math.cos(a) * .05); g.rotation.y = -Math.cos(a) * .3; g.rotation.z = Math.sin(a) * .3; arms.push([g, a]); }
    for (const z of [-1, 1]) { const g = cyl(.012, .008, .4, bm); g.position.set(.25, 0, z * .02); g.rotation.y = -z * .12; arms.push([g, z * 3]); }
    anim.push(t => { arms.forEach(([g, a]) => { g.rotation.y += (Math.sin(t * 3 + a) * .004); }); mantle.scale.set(1 + Math.sin(t * 4) * .03, 1 - Math.sin(t * 4) * .06, 1 - Math.sin(t * 4) * .06); });
  } else { // octopus: round mantle in front, eight arms trailing behind
    const bm = mt(sp.col), dm = mt(sp.spot);
    ell(.17, .2, .17, bm, .1, .03, 0, body, 12); ell(.11, .1, .12, bm, -.02, .0, 0, body, 10);
    for (let i = 0; i < 7; i++) ell(.015, .012, .012, dm, .06 + (i % 3) * .06, .2, (i % 3 - 1) * .07, body, 5);
    for (const z of [-1, 1]) { const e = ell(.045, .045, .03, mt('#E8E0C0', { roughness: .2 }), .06, .0, z * .1, body, 8); void e; ell(.02, .02, .016, eyeM(), .09, .0, z * .125, body, 6); }
    const chains = []; for (let i = 0; i < 8; i++) { const base = (i / 8 - .5) * Math.PI * .9, root2 = new THREE.Group(); root2.position.set(-.06, -.04, Math.sin(base) * .1); root2.rotation.y = Math.PI + base * .35; body.add(root2); let par = root2, r = .035; const links = [];
      for (let k = 0; k < 6; k++) { const g = new THREE.Group(); g.position.x = k ? .085 : 0; par.add(g); const sp2 = ell(.055, r, r, bm, .04, 0, 0, g, 6); void sp2; r *= .82; links.push(g); par = g; } chains.push({ links, i }); }
    anim.push(t => chains.forEach(({ links, i }) => links.forEach((g, k) => { g.rotation.z = Math.sin(t * 3.2 - k * .7 + i) * .28 - .06; g.rotation.y = Math.cos(t * 2.4 - k * .6 + i * 1.7) * .18; })));
    body.position.x = .1;
  }
  const api = { root, body, name, U: { t: { value: ph }, amp: { value: 0 }, spd: { value: 0 } }, depthTint: tints, update(dt, speed) { ph += dt * (1 + speed * 1.6); anim.forEach(f => f(ph)); },
    tint(c) { tints.forEach(m => m.color.copy(m.userData.base).multiply(c)); } };
  if (sp.jenggo) api.span = 1.55; // claws reach ~2x the body length
  return api;
}
