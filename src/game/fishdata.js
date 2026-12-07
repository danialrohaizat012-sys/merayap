// Fishing data: five waters, what lives in each, rods and baits, and how time of day and season change what bites.
// Progression: Joran Lama (free) works at the tali air and the paya; Joran Sungai adds the river; Joran Laut adds the beach;
// Joran Dalam adds the deep sea (by fishing boat). Everything is cosmetic game data: Pitis has no cash value.
export const ZONES = {
  'Tali Air': { id: 'tali', depth: 'cetek', note: 'Air cetek, dasar nampak. Ikan kecil dan santai.' },
  'Paya': { id: 'paya', depth: 'cetek', note: 'Air tenang berlumpur, penuh rumpai. Haruan, belut dan udang galah.' },
  'Sungai Kelantan': { id: 'sungai', depth: 'sederhana', note: 'Tebing curam, air keruh dan dalam. Ikan lebih besar.' },
  'Pantai': { id: 'laut', depth: 'dalam', note: 'Ombak dan air dalam. Ikan laut, ketam, udang dan sotong.' },
  'Laut Dalam': { id: 'dalam', depth: 'sangat dalam', note: 'Naik bot nelayan. Ikan besar dan jarang, sotong kurita.' },
};
export const ZONE_ORDER = ['Tali Air', 'Paya', 'Sungai Kelantan', 'Pantai', 'Laut Dalam'];

// ---- time and season (Malaysia time). Kelantan has two seasons: Tengkujuh (north-east monsoon, Nov to Mar: rain, floods, rough sea)
// and the drier months (Apr to Oct). A species outside its window is still possible but rare, so the book can always be completed.
export const SEASONS = { hujan: { n: 'Tengkujuh', note: 'Hujan lebat, sungai dan paya penuh. Laut bergelora.' }, kering: { n: 'Musim kering', note: 'Cuaca baik, laut tenang.' } };
export const seasonOf = (month0) => (month0 >= 10 || month0 <= 2) ? 'hujan' : 'kering';
export const DAYPARTS = [['Subuh', 5, 7], ['Pagi', 7, 12], ['Tengah hari', 12, 15], ['Petang', 15, 19], ['Malam', 19, 29]];
export function daypart(hour) { const h = hour < 5 ? hour + 24 : hour; return (DAYPARTS.find(([, a, b]) => h >= a && h < b) || DAYPARTS[4])[0]; }
/** ctx = { hour (0-23.99), season ('hujan'|'kering') } */
export const inHours = (sp, hour) => !sp.hrs || sp.hrs.some(([a, b]) => a <= b ? hour >= a && hour < b : hour >= a || hour < b);
export const hoursText = sp => !sp.hrs ? 'Bila-bila masa' : sp.hrs.map(([a, b]) => `${String(a).padStart(2, '0')}:00–${String(b).padStart(2, '0')}:00`).join(' & ');
export const seasonText = sp => !sp.ssn ? 'Sepanjang tahun' : SEASONS[sp.ssn].n;
export function availability(sp, ctx) { // 1 = in its window; smaller = out of window (still possible, rare)
  if (!ctx) return 1; let a = 1; if (!inHours(sp, ctx.hour)) a *= .1; if (sp.ssn && sp.ssn !== ctx.season) a *= .25; return a;
}

// zones, name, weight, size cm [min,max], pull, colour, base value in Pitis, options:
// rare, pred (likes live fish), prawn (likes prawn), kind (fish|udang|ketam|sotong), hrs (hour windows), ssn (season), likes (extra baits), desc
const S = (zones, n, w, min, max, pull, c, v, o = {}) => { const zs = [].concat(zones); return { zone: zs[0], zones: zs, n, w, min, max, pull, c, v, rare: !!o.rare, pred: !!o.pred, prawn: !!o.prawn, kind: o.kind || 'fish', hrs: o.hrs || null, ssn: o.ssn || null, likes: o.likes || [], desc: o.desc || '' }; };
const T = 'Tali Air', P = 'Paya', R = 'Sungai Kelantan', B = 'Pantai', D = 'Laut Dalam';
const NIGHT = [[19, 5]], DAWN = [[5, 9], [16, 19]];
export const SPECIES = [
  S([T, P], 'Puyu', 30, 10, 16, .5, '#8A6B3A', 12, { desc: 'Ikan kecil yang boleh bernafas di udara. Sentiasa ada di parit sawah.' }),
  S([T, P], 'Sepat Siam', 28, 12, 22, .55, '#D2A94B', 16, { likes: ['dedak'], desc: 'Sirip panjang berjuntai. Suka dedak dan makanan lembut.' }),
  S([T, P], 'Keli', 18, 20, 35, .8, '#5B5B63', 22, { prawn: true, hrs: [[17, 7]], desc: 'Berkumis empat. Aktif waktu petang hingga pagi.' }),
  S([T, P], 'Haruan', 10, 28, 45, .9, '#43603C', 32, { pred: true, hrs: DAWN, desc: 'Pemangsa air tawar. Suka anak ikan, paling aktif subuh dan petang.' }),
  S([T, P], 'Belut', 3, 30, 60, 1.15, '#6B5A3A', 70, { rare: true, pred: true, hrs: NIGHT, desc: 'Licin dan bersembunyi dalam lumpur. Keluar pada waktu malam.' }),
  S(P, 'Sembilang', 9, 25, 45, .85, '#4A3F36', 38, { prawn: true, hrs: NIGHT, ssn: 'hujan', desc: 'Keli berjalur dengan sengat. Keluar waktu malam, lebih banyak di musim hujan.' }),
  S([T, P], 'Udang Galah', 7, 14, 28, .6, '#3E6E8E', 60, { kind: 'udang', hrs: NIGHT, likes: ['dedak', 'cacing'], desc: 'Udang air tawar bercapit biru panjang. Keluar waktu malam.' }),
  S([P, B], 'Ketam Bakau', 8, 10, 22, .7, '#5E4A2E', 48, { kind: 'ketam', likes: ['sotong', 'udang'], desc: 'Ketam hutan bakau dengan capit kuat. Jangan biar ia menyepit tali.' }),
  S(R, 'Lampam', 26, 15, 28, .7, '#B9BEC9', 30, { likes: ['dedak'], desc: 'Perak berkilau dengan sirip merah. Suka makanan lembut.' }),
  S(R, 'Baung', 24, 28, 50, 1.05, '#7A6A52', 46, { prawn: true, ssn: 'hujan', desc: 'Ikan sungai berkumis. Lebih banyak waktu air naik.' }),
  S(R, 'Patin', 18, 30, 60, 1.05, '#9DA3AE', 58, { prawn: true, desc: 'Ikan tempoyak yang digemari. Berenang berkawan di dasar.' }),
  S(R, 'Lais', 10, 28, 55, .95, '#6B6E5A', 52, { hrs: NIGHT, ssn: 'hujan', prawn: true, desc: 'Ikan sungai pipih bermulut lebar. Waktu malam di musim hujan.' }),
  S(R, 'Sebarau', 8, 30, 55, 1.2, '#6E8268', 78, { pred: true, hrs: DAWN, desc: 'Pemangsa sungai yang laju. Sambar anak ikan waktu subuh dan petang.' }),
  S(R, 'Toman', 5, 50, 85, 1.4, '#2F4A33', 140, { rare: true, pred: true, desc: 'Raja sungai berjalur. Besar dan garang.' }),
  S(R, 'Kelah', 3, 25, 50, 1.25, '#C98A3A', 170, { rare: true, ssn: 'kering', likes: ['dedak'], desc: 'Ikan emas sungai yang sangat dihargai. Jarang, lebih banyak waktu air jernih.' }),
  S(R, 'Tapah', 2, 60, 110, 1.6, '#8E8F95', 230, { rare: true, pred: true, hrs: NIGHT, desc: 'Gergasi sungai. Hanya naik waktu malam.' }),
  S(B, 'Kembung', 30, 15, 25, .65, '#6FA3C4', 40, { prawn: true, likes: ['dedak'], ssn: 'kering', desc: 'Ikan laut berkawan. Cepat gigit umpan kecil.' }),
  S(B, 'Selar', 24, 18, 32, .8, '#9BB8C9', 52, { prawn: true, desc: 'Berekor kuning, suka berenang dekat pantai.' }),
  S(B, 'Bawal', 12, 22, 40, .85, '#C9D3D8', 62, { hrs: [[6, 14]], ssn: 'kering', likes: ['dedak'], desc: 'Berbadan leper macam cakera. Pagi dan tengah hari di musim kering.' }),
  S(B, 'Udang Harimau', 9, 16, 30, .75, '#8A6A3A', 72, { kind: 'udang', hrs: NIGHT, ssn: 'kering', likes: ['cacing', 'dedak'], desc: 'Udang laut berjalur harimau. Keluar waktu malam.' }),
  S(B, 'Sotong Katak', 8, 14, 30, .7, '#B58A78', 66, { kind: 'sotong', hrs: NIGHT, ssn: 'kering', likes: ['udang'], desc: 'Sotong yang menyembur dakwat. Mudah ditarik cahaya malam.' }),
  S([B, D], 'Tongkol', 16, 30, 55, 1.15, '#3C5A86', 85, { pred: true, desc: 'Laju dan berotot. Pemangsa lautan.' }),
  S([B, D], 'Pari', 12, 40, 90, 1.2, '#7D7466', 110, { desc: 'Melayang di dasar laut berpasir.' }),
  S([B, D], 'Siakap', 10, 35, 80, 1.1, '#B7A77A', 120, { prawn: true, desc: 'Barramundi emas. Hidup antara muara dan laut.' }),
  S([B, D], 'Tenggiri', 4, 60, 120, 1.55, '#4D6E8E', 260, { rare: true, pred: true, desc: 'Ikan bintik tajam. Hidangan istimewa Pantai Timur.' }),
  S([B, D], 'Todak', 2, 70, 130, 1.7, '#7FA7C9', 320, { rare: true, pred: true, desc: 'Berparuh panjang macam lembing. Jarang sekali.' }),
  S(D, 'Kerapu', 9, 40, 90, 1.3, '#8A5A3A', 190, { hrs: [[5, 12]], likes: ['sotong', 'anak'], desc: 'Penghuni karang dalam. Mulut besar telan umpan sekali gus.' }),
  S(D, 'Jenahak', 8, 35, 75, 1.2, '#C0463A', 175, { likes: ['sotong', 'udang'], desc: 'Merah menyala. Sukar ditarik dari celah karang.' }),
  S(D, 'Sotong Kurita', 5, 30, 80, 1.1, '#9A6A5A', 210, { kind: 'sotong', rare: true, hrs: NIGHT, likes: ['sotong', 'anak'], desc: 'Gurita lapan lengan yang bijak. Hanya keluar waktu malam.' }),
];
export const speciesOf = zone => SPECIES.filter(s => s.zones.includes(zone));
export const KIND_NAME = { fish: 'Ikan', udang: 'Udang', ketam: 'Ketam', sotong: 'Sotong' };

// Rods: which zones they reach and how forgiving the line is (tension gain multiplier; lower is easier)
export const RODS = {
  lama: { id: 'lama', n: 'Joran Lama', zones: ['Tali Air', 'Paya'], tension: 1, price: 0, note: 'Pemberian Pok Su. Sesuai di tali air dan paya.' },
  sungai: { id: 'sungai', n: 'Joran Sungai', zones: ['Tali Air', 'Paya', 'Sungai Kelantan'], tension: .85, price: 450, note: 'Lebih kuat. Boleh ke sungai.' },
  laut: { id: 'laut', n: 'Joran Laut', zones: ['Tali Air', 'Paya', 'Sungai Kelantan', 'Pantai'], tension: .7, price: 1800, note: 'Paling kuat untuk pantai. Boleh ke pantai.' },
  dalam: { id: 'dalam', n: 'Joran Dalam', zones: ['Tali Air', 'Paya', 'Sungai Kelantan', 'Pantai', 'Laut Dalam'], tension: .55, price: 4500, note: 'Joran gentian karbon. Untuk laut dalam dengan bot nelayan.' },
};
export const ROD_ORDER = ['lama', 'sungai', 'laut', 'dalam'];
// Baits: cacing is free and never runs out; the others come in packs and are used up one per cast.
export const BAITS = {
  cacing: { id: 'cacing', n: 'Cacing', price: 0, pack: 0, note: 'Percuma, tak habis. Ikan kecil dan udang air tawar.' },
  dedak: { id: 'dedak', n: 'Dedak', price: 25, pack: 10, note: 'Dedak padi. Sepat, lampam, kelah, bawal dan udang.' },
  udang: { id: 'udang', n: 'Udang', price: 60, pack: 10, note: 'Ikan dasar, ketam dan ikan laut kecil lebih suka.' },
  anak: { id: 'anak', n: 'Anak Ikan', price: 90, pack: 10, note: 'Pemangsa besar dan ikan jarang lebih suka.' },
  sotong: { id: 'sotong', n: 'Sotong Umpan', price: 120, pack: 8, note: 'Pemangsa laut besar, kerapu dan jenahak sangat suka.' },
};
export const BAIT_ORDER = ['cacing', 'dedak', 'udang', 'anak', 'sotong'];
export const baitLikes = (sp, bait) => !!bait && bait !== 'cacing' && ((bait === 'udang' && sp.prawn) || (bait === 'anak' && sp.pred) || sp.likes.includes(bait) || (bait === 'sotong' && sp.pred));
export const bestBaitFor = sp => [...BAIT_ORDER].reverse().find(b => baitLikes(sp, b)) || 'cacing';

export const canFish = (rodId, zone) => !!RODS[rodId] && RODS[rodId].zones.includes(zone);
export const bestRod = (owned) => ROD_ORDER.slice().reverse().find(r => owned.includes(r)) || null;
/** Picks a catch for a zone. power 0..1 is cast strength; the bait boosts what it attracts; ctx = { hour, season } shapes what is active. */
export function pickFish(zone, baitId, power, ctx) {
  const list = speciesOf(zone), ws = list.map(s => {
    let w = s.w * (1 + power * (s.pull - .9) * 1.2) * availability(s, ctx);
    if (baitLikes(s, baitId)) w *= baitId === 'anak' ? 2.6 : baitId === 'sotong' ? 2.8 : baitId === 'dedak' ? 2.4 : 2.2;
    if (baitId === 'anak' && s.rare) w *= 1.6;
    if (baitId === 'cacing' && (s.kind === 'udang' || s.pull < .7)) w *= 1.35;
    return w;
  });
  let r = Math.random() * ws.reduce((a, b) => a + b, 0); const sp = list.find((s, i) => (r -= ws[i]) < 0) || list[0];
  const cm = Math.round(sp.min + Math.random() * (sp.max - sp.min)), f = (cm - sp.min) / Math.max(1, sp.max - sp.min);
  return { ...sp, cm, value: Math.round(sp.v * (.65 + .7 * f)) + (sp.rare ? 25 : 0) };
}
