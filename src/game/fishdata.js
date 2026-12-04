// Fishing data: three water zones, the fish that live in each, rods and baits, and how they change what bites.
// Progression: Joran Lama (free) works at the tali air; Joran Sungai (bought) adds the river; Joran Laut (bought) adds the sea (pantai).
// Everything is cosmetic game data: Pitis has no cash value.
export const ZONES = {
  'Tali Air': { id: 'tali', depth: 'cetek', note: 'Air cetek, dasar nampak. Ikan kecil dan santai.' },
  'Sungai Kelantan': { id: 'sungai', depth: 'sederhana', note: 'Tebing curam, air keruh dan dalam. Ikan lebih besar.' },
  'Pantai': { id: 'laut', depth: 'dalam', note: 'Ombak dan air dalam. Ikan laut yang besar dan jarang.' },
};
export const ZONE_ORDER = ['Tali Air', 'Sungai Kelantan', 'Pantai'];

// zone, name, weight, size cm [min,max], pull, colour, base value in Pitis, rare, predator (likes live bait), bottom feeder (likes prawn)
const S = (zone, n, w, min, max, pull, c, v, o = {}) => ({ zone, n, w, min, max, pull, c, v, rare: !!o.rare, pred: !!o.pred, prawn: !!o.prawn });
export const SPECIES = [
  S('Tali Air', 'Puyu', 30, 10, 16, .5, '#8A6B3A', 12), S('Tali Air', 'Sepat Siam', 28, 12, 22, .55, '#D2A94B', 16), S('Tali Air', 'Keli', 18, 20, 35, .8, '#5B5B63', 22, { prawn: true }),
  S('Tali Air', 'Haruan', 10, 28, 45, .9, '#43603C', 32, { pred: true }), S('Tali Air', 'Belut', 3, 30, 60, 1.15, '#6B5A3A', 70, { rare: true, pred: true }),
  S('Sungai Kelantan', 'Lampam', 26, 15, 28, .7, '#B9BEC9', 30), S('Sungai Kelantan', 'Baung', 24, 28, 50, 1.05, '#7A6A52', 46, { prawn: true }), S('Sungai Kelantan', 'Patin', 18, 30, 60, 1.05, '#9DA3AE', 58, { prawn: true }),
  S('Sungai Kelantan', 'Toman', 5, 50, 85, 1.4, '#2F4A33', 140, { rare: true, pred: true }), S('Sungai Kelantan', 'Kelah', 3, 25, 50, 1.25, '#C98A3A', 170, { rare: true }), S('Sungai Kelantan', 'Tapah', 2, 60, 110, 1.6, '#8E8F95', 230, { rare: true, pred: true }),
  S('Pantai', 'Kembung', 30, 15, 25, .65, '#6FA3C4', 40, { prawn: true }), S('Pantai', 'Selar', 24, 18, 32, .8, '#9BB8C9', 52, { prawn: true }), S('Pantai', 'Tongkol', 16, 30, 55, 1.15, '#3C5A86', 85, { pred: true }),
  S('Pantai', 'Pari', 12, 40, 90, 1.2, '#7D7466', 110), S('Pantai', 'Siakap', 10, 35, 80, 1.1, '#B7A77A', 120, { prawn: true }), S('Pantai', 'Tenggiri', 4, 60, 120, 1.55, '#4D6E8E', 260, { rare: true, pred: true }), S('Pantai', 'Todak', 2, 70, 130, 1.7, '#7FA7C9', 320, { rare: true, pred: true }),
];
export const speciesOf = zone => SPECIES.filter(s => s.zone === zone);

// Rods: which zones they reach and how forgiving the line is (tension gain multiplier; lower is easier)
export const RODS = {
  lama: { id: 'lama', n: 'Joran Lama', zones: ['Tali Air'], tension: 1, price: 0, note: 'Pemberian Pok Su. Sesuai di tali air.' },
  sungai: { id: 'sungai', n: 'Joran Sungai', zones: ['Tali Air', 'Sungai Kelantan'], tension: .85, price: 450, note: 'Lebih kuat. Boleh ke sungai.' },
  laut: { id: 'laut', n: 'Joran Laut', zones: ['Tali Air', 'Sungai Kelantan', 'Pantai'], tension: .7, price: 1800, note: 'Paling kuat. Boleh ke pantai.' },
};
export const ROD_ORDER = ['lama', 'sungai', 'laut'];
// Baits: cacing is free and never runs out; the others come in packs and are used up one per cast.
export const BAITS = {
  cacing: { id: 'cacing', n: 'Cacing', price: 0, pack: 0, note: 'Percuma, tak habis.' },
  udang: { id: 'udang', n: 'Udang', price: 60, pack: 10, note: 'Ikan dasar dan ikan laut kecil lebih suka.' },
  anak: { id: 'anak', n: 'Anak Ikan', price: 90, pack: 10, note: 'Pemangsa besar dan ikan jarang lebih suka.' },
};
export const BAIT_ORDER = ['cacing', 'udang', 'anak'];

export const canFish = (rodId, zone) => !!RODS[rodId] && RODS[rodId].zones.includes(zone);
export const bestRod = (owned) => ROD_ORDER.slice().reverse().find(r => owned.includes(r)) || null;
/** Picks a fish for a zone. power 0..1 is cast strength; bait boosts the species it favours. */
export function pickFish(zone, baitId, power) {
  const list = speciesOf(zone), ws = list.map(s => {
    let w = s.w * (1 + power * (s.pull - .9) * 1.2);
    if (baitId === 'udang' && s.prawn) w *= 2.2; if (baitId === 'anak' && s.pred) w *= 2.6; if (baitId === 'anak' && s.rare) w *= 1.6;
    return w;
  });
  let r = Math.random() * ws.reduce((a, b) => a + b, 0); const sp = list.find((s, i) => (r -= ws[i]) < 0) || list[0];
  const cm = Math.round(sp.min + Math.random() * (sp.max - sp.min)), f = (cm - sp.min) / Math.max(1, sp.max - sp.min);
  return { ...sp, cm, value: Math.round(sp.v * (.65 + .7 * f)) + (sp.rare ? 25 : 0) };
}
