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
  S([P, R], 'Jenggo', 2.2, 30, 42, 1.45, '#1F55D6', 420, { rare: true, kind: 'udang', hrs: NIGHT, likes: ['cacing', 'dedak'], desc: 'Udang galah jantan sebesar lengan, sepit biru panjang berduri. Raja udang sungai, hanya keluar waktu malam. Buruan para pemancing!' }),
  S([T, P], 'Belut', 3, 30, 60, 1.15, '#6B5A3A', 70, { rare: true, pred: true, hrs: NIGHT, desc: 'Licin dan bersembunyi dalam lumpur. Keluar pada waktu malam.' }),
  S(P, 'Sembilang', 9, 25, 45, .85, '#4A3F36', 38, { prawn: true, hrs: NIGHT, ssn: 'hujan', desc: 'Keli berjalur dengan sengat. Keluar waktu malam, lebih banyak di musim hujan.' }),
  S([T, P], 'Udang Galah', 7, 14, 28, .6, '#2E6FB5', 60, { kind: 'udang', hrs: NIGHT, likes: ['dedak', 'cacing'], desc: 'Udang air tawar bercapit biru panjang. Keluar waktu malam.' }),
  S([P, B], 'Ketam Bakau', 8, 10, 22, .7, '#5E4A2E', 48, { kind: 'ketam', likes: ['sotong', 'udang'], desc: 'Ketam hutan bakau dengan capit kuat. Jangan biar ia menyepit tali.' }),
  S([T, P, R], 'Seluang', 24, 6, 12, .4, '#B8C4C8', 8, { hrs: [[7, 18]], desc: 'Ikan kecil berkilat yang berenang berkawan dekat permukaan. Makanan ikan besar.' }),
  S([T, P, R], 'Tilapia', 20, 18, 40, .7, '#6A7A5A', 20, { likes: ['dedak'], desc: 'Ikan kolam yang mudah membiak. Makan apa-apa sahaja, bertompok gelap di sisi.' }),
  S([T, P], 'Betok', 14, 8, 15, .55, '#7A6A3A', 18, { desc: 'Ikan betok boleh memanjat tebing dan hidup di luar air seketika. Ada tompok gelap di pangkal ekor.' }),
  S([P, R], 'Kalui', 6, 25, 50, .95, '#7A7A5A', 60, { likes: ['dedak'], desc: 'Ikan gurami besar bermulut kecil. Suka makanan tumbuhan dan dedak.' }),
  S([T, P], 'Pelaga', 4, 5, 7, .4, '#B83A5A', 45, { rare: true, hrs: [[7, 11]], desc: 'Ikan laga yang cantik. Jantan berwarna terang dengan sirip berjuntai dan suka bergaduh.' }),
  S(R, 'Jelawat', 10, 30, 60, 1.0, '#C9B27A', 75, { ssn: 'hujan', likes: ['dedak'], desc: 'Ikan sungai bersisik keemasan yang suka buah jatuh. Naik bila air bertambah.' }),
  S([P, R], 'Siluk', 1.5, 45, 90, 1.5, '#C9A24A', 300, { rare: true, pred: true, hrs: NIGHT, desc: 'Arowana Asia yang sangat jarang dan dilindungi. Dalam permainan ia dilepaskan semula.' }),
  S(R, 'Lampam', 26, 15, 28, .7, '#B9BEC9', 30, { likes: ['dedak'], desc: 'Perak berkilau dengan sirip merah. Suka makanan lembut.' }),
  S(R, 'Baung', 24, 28, 50, 1.05, '#7A6A52', 46, { prawn: true, ssn: 'hujan', desc: 'Ikan sungai berkumis. Lebih banyak waktu air naik.' }),
  S(R, 'Patin', 18, 30, 60, 1.05, '#9DA3AE', 58, { prawn: true, desc: 'Ikan tempoyak yang digemari. Berenang berkawan di dasar.' }),
  S(R, 'Lais', 10, 28, 55, .95, '#6B6E5A', 52, { hrs: NIGHT, ssn: 'hujan', prawn: true, desc: 'Ikan sungai pipih bermulut lebar. Waktu malam di musim hujan.' }),
  S(R, 'Sebarau', 8, 30, 55, 1.2, '#6E8268', 78, { pred: true, hrs: DAWN, desc: 'Pemangsa sungai yang laju. Sambar anak ikan waktu subuh dan petang.' }),
  S(R, 'Toman', 5, 50, 85, 1.4, '#2F4A33', 140, { rare: true, pred: true, desc: 'Raja sungai berjalur. Besar dan garang.' }),
  S(R, 'Kelah', 3, 25, 50, 1.25, '#C98A3A', 170, { rare: true, ssn: 'kering', likes: ['dedak'], desc: 'Ikan emas sungai yang sangat dihargai. Jarang, lebih banyak waktu air jernih.' }),
  S(R, 'Kelah Bulan', 4, 50, 90, 1.5, '#9FB4D8', 650, { rare: true, hrs: [[0, 3]], likes: ['dedak'], desc: 'Kelah berkilau perak-biru, kata orang tua-tua hanya naik di bawah cahaya bulan. Hanya antara 12 tengah malam dan 3 pagi.' }),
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
  S(B, 'Selayang', 26, 14, 25, .6, '#6C93A8', 34, { prawn: true, hrs: DAWN, desc: 'Ikan bersisik halus yang berenang berkawan dekat pantai. Banyak waktu subuh dan petang.' }),
  S(B, 'Cencaru', 18, 25, 45, .9, '#7E9AAA', 55, { pred: true, desc: 'Bersisik keras di pangkal ekor. Pemangsa ikan kecil dekat pantai.' }),
  S(B, 'Parang', 8, 40, 80, 1.2, '#8FA7B5', 105, { pred: true, desc: 'Badan panjang dan nipis dengan gigi taring tajam. Menyambar umpan hidup.' }),
  S(B, 'Gelama', 14, 20, 45, .7, '#B8A47A', 46, { likes: ['udang'], hrs: NIGHT, desc: 'Ikan yang mengeluarkan bunyi dengkur dalam air. Suka dasar berlumpur waktu malam.' }),
  S(B, 'Sebelah', 10, 20, 40, .7, '#8A7A5A', 58, { likes: ['udang'], desc: 'Ikan pipih yang kedua-dua matanya di satu sisi. Berpura di atas pasir dasar.' }),
  S(B, 'Duri', 12, 25, 50, .8, '#6A7A86', 40, { prawn: true, desc: 'Ikan duri bersengat tajam di sirip. Hati-hati bila mengangkatnya.' }),
  S([B, D], 'Kerisi', 14, 18, 32, .7, '#D9899A', 50, { prawn: true, desc: 'Berwarna merah jambu dengan jalur kuning. Mencari makan di dasar berpasir.' }),
  S(B, 'Buntal', 7, 12, 30, .6, '#A8946A', 35, { likes: ['udang'], desc: 'Boleh kembung bila terancam. Dagingnya beracun, jangan dimakan.' }),
  S(B, 'Ketam Renjong', 8, 10, 18, .7, '#5A8FB5', 62, { kind: 'ketam', likes: ['sotong', 'udang'], desc: 'Ketam biru dengan kaki berkayuh. Perenang pantas dan capitnya tajam.' }),
  S(D, 'Ikan Merah', 9, 35, 80, 1.2, '#C4483A', 160, { likes: ['sotong', 'udang'], desc: 'Kakap merah penghuni karang dalam. Menyambar umpan dengan rakus.' }),
  S(D, 'Udang Karang', 4, 20, 40, .9, '#3E7A5A', 150, { kind: 'udang', rare: true, hrs: NIGHT, likes: ['sotong', 'anak'], desc: 'Bersungut panjang dan berkulit duri. Keluar waktu malam dari celah karang.' }),
  S(D, 'Tuna Sirip Kuning', 3, 80, 150, 1.7, '#3C5A86', 380, { rare: true, pred: true, desc: 'Pelayar laut terbuka dengan sirip kuning. Kuat dan laju, penyokong industri tuna.' }),
  S(D, 'Layar', 1.5, 100, 200, 1.8, '#2A4A78', 420, { rare: true, pred: true, hrs: [[6, 11]], ssn: 'kering', desc: 'Sirip belakang seperti layar kapal. Antara ikan paling laju di lautan.' }),
  S(D, 'Yu Karang', 2, 70, 150, 1.6, '#6E7680', 340, { rare: true, pred: true, hrs: NIGHT, desc: 'Yu bersirip hitam di tepi karang. Pemangsa senyap yang menjaga ekosistem.' }),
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
export function pickFish(zone, baitId, power, ctx, spot) {
  const list = speciesOf(zone), ws = list.map(s => {
    let w = s.w * (1 + power * (s.pull - .9) * 1.2) * availability(s, ctx);
    if (baitLikes(s, baitId)) w *= baitId === 'anak' ? 2.6 : baitId === 'sotong' ? 2.8 : baitId === 'dedak' ? 2.4 : 2.2;
    if (baitId === 'anak' && s.rare) w *= 1.6;
    if (baitId === 'cacing' && (s.kind === 'udang' || s.pull < .7)) w *= 1.35;
    if (spot && spot.w) w *= spot.w[s.n] ?? .15; // a fishing spot favours some species and almost never holds others
    return w;
  });
  let r = Math.random() * ws.reduce((a, b) => a + b, 0); const sp = list.find((s, i) => (r -= ws[i]) < 0) || list[0];
  const [lo, hi] = spot && spot.size ? spot.size : [0, 1], f = lo + Math.random() * (hi - lo), cm = Math.round(sp.min + f * (sp.max - sp.min));
  return { ...sp, cm, value: Math.round(sp.v * (.65 + .7 * f)) + (sp.rare ? 25 : 0) };
}

// ---- deep-sea fishing spots, reached by the fishing boat from Jeti Kuala Besar. Coordinates are in the sea scene (the jetty is at 0,0 and the
// open sea lies toward -z). Where you fish decides which species bite (w = weight per species) and how big they run (size = share of each
// species' size range). need = the rod that can reach it. Sea state and time of day still apply through availability().
export const SEA_SPOTS = [
  { id: 'muara', name: 'Muara Kuala Besar', kind: 'muara', x: -150, z: -130, r: 50, depth: 7, need: 'laut', size: [0, .55], note: 'Air keruh dari sungai. Siakap dan pari, saiz kecil hingga sederhana.',
    w: { Gelama: 3, Sebelah: 2, Duri: 2.5, Buntal: 1.5, 'Ketam Renjong': 3, Selayang: .8, Cencaru: .6, Kerisi: 1, 'Ikan Merah': .1, Parang: .5, Siakap: 5, Pari: 2.5, Jenahak: .6, Tongkol: .3, Kerapu: .05, Tenggiri: .15, Todak: .1, 'Sotong Kurita': .3 }, look: { tint: '#6E7A4A', clear: .75, depth: 5, chop: 2, label: 'Muara · air keruh' } },
  { id: 'unjam', name: 'Unjam Kuala', kind: 'unjam', x: 150, z: -250, r: 48, depth: 22, need: 'laut', size: [.15, .7], note: 'Rumpon (unjam) menarik ikan berkawan. Tongkol banyak, tenggiri sekali-sekala.',
    w: { Selayang: 3, Cencaru: 2.5, Parang: 1.5, Kerisi: .8, Layar: .15, 'Tuna Sirip Kuning': .4, 'Ikan Merah': .3, Tongkol: 5, Tenggiri: 1.6, Todak: .6, Siakap: 1, Pari: .5, Jenahak: .6, Kerapu: .3, 'Sotong Kurita': .2 }, look: { fishN: 11, label: 'Unjam · ikan berkawan' } },
  { id: 'tukun', name: 'Tukun Tiruan', kind: 'tukun', x: -290, z: -340, r: 48, depth: 26, need: 'laut', size: [.3, .9], note: 'Terumbu buatan. Jenahak dan sotong kurita bersembunyi di celahnya.',
    w: { Kerisi: 2, 'Ikan Merah': 3, 'Udang Karang': 2.2, Buntal: 1.2, 'Yu Karang': .3, 'Ketam Renjong': 1.5, Jenahak: 4.5, Kerapu: 3, 'Sotong Kurita': 3.2, Pari: 1.3, Siakap: .5, Tongkol: .2, Tenggiri: .2, Todak: .05 }, look: { depth: 9, label: 'Tukun · celah terumbu' } },
  { id: 'karang', name: 'Karang Kerapu', kind: 'karang', x: -60, z: -470, r: 58, depth: 34, need: 'dalam', size: [.3, .9], note: 'Karang dalam. Kerapu besar, jenahak dan sotong kurita.',
    w: { 'Ikan Merah': 3.5, 'Udang Karang': 1.8, 'Yu Karang': .8, Kerisi: .8, Kerapu: 5, Jenahak: 4, 'Sotong Kurita': 2.2, Pari: .6, Siakap: .3, Tongkol: .2, Tenggiri: .35, Todak: .1 }, look: { depth: 12, label: 'Karang dalam · tarikan kuat' } },
  { id: 'lubuk', name: 'Lubuk Tenggiri', kind: 'lubuk', x: 230, z: -610, r: 62, depth: 58, need: 'dalam', size: [.5, 1], note: 'Laut terbuka, jauh dari pantai. Tenggiri, todak dan tongkol besar. Ombak kuat.',
    w: { 'Tuna Sirip Kuning': 1.8, Layar: 1.1, 'Yu Karang': .7, Parang: 1, Cencaru: .6, Tenggiri: 4, Todak: 2.6, Tongkol: 3, Pari: 1, Kerapu: .3, Jenahak: .3, Siakap: .2, 'Sotong Kurita': .3 }, look: { depth: 14, chop: 5, windMax: 9.5, label: 'Laut terbuka · ombak besar' } },
];
/** What the fish finder tells you about a spot right now: how busy it is (0-3 bars), the likely species and the usual size. */
export function spotHint(spot, ctx) {
  const sp = speciesOf('Laut Dalam'), list = sp.map(s => ({ n: s.n, w: s.w * (spot.w[s.n] ?? .15) * availability(s, ctx) })).sort((a, b) => b.w - a.w);
  const tot = list.reduce((a, b) => a + b.w, 0), full = sp.reduce((a, s) => a + s.w * (spot.w[s.n] ?? .15), 0), busy = tot / full;
  const top = list.slice(0, 3).filter(s => s.w > tot * .1).map(s => s.n), mid = (spot.size[0] + spot.size[1]) / 2;
  return { bars: busy > .6 ? 3 : busy > .3 ? 2 : 1, top, size: mid > .58 ? 'Besar' : mid > .38 ? 'Sederhana' : 'Kecil' };
}
