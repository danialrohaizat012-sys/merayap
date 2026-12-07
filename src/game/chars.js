// Wardrobe catalogue shared by the wardrobe UI (main.js) and the chibi builder (chibi.js): cloth colours,
// traditional tops (tunics), kain, headwear and accessories. Rare items need a requirement set in main.js.
// The old realistic Quaternius builder was removed in v0.25; it is kept in git on the branch
// `archive/realistic-characters` (see docs/ARCHITECTURE.md to bring it back).
export const SKINS = ['#F2D0B0', '#E8B48A', '#C99A6E', '#A9744F', '#7A4A2E', '#4E2F1E'];
export const HAIRC = ['#1A1B3A', '#3B2417', '#6B4A2E', '#B5543A', '#C9B06B', '#8A8FA3', '#E03E36', '#1FA5A0', '#FFF3DC', '#8E5BD6'];
export const CLOTH = ['#E03E36', '#3A6FD8', '#2E9D5B', '#F3C24E', '#F4F1E8', '#26272E', '#1FA5A0', '#8E5BD6', '#FF7AD9', '#B5543A', '#1F6E8C', '#5A5F7A'];

// Traditional / special tops are drawn as a tunic shell over the chibi body. len = hem height (m), 0 = shirt only.
export const TUNICS = {
  melayu: { n: 'Baju Melayu', color: '#1FA5A0', trim: '#E8B13A', len: .96, collar: true },
  kurung: { n: 'Baju Kurung', color: '#8E5BD6', trim: '#FFE6A3', len: .55, collar: false },
  batik: { n: 'Kemeja batik', color: '#1F6E8C', trim: '#FFC93C', len: 1.1, collar: true },
  jersi: { n: 'Jersi bola', color: '#E03E36', trim: '#FFF7E6', len: 0, stripe: true },
  melayu_sutera: { n: 'Baju Melayu Sutera Emas', color: '#3B1F5C', trim: '#F3C24E', len: .96, collar: true, rare: true, price: 900, hint: 'Beli dengan Pitis', item: 'Baju Melayu Sutera Emas' },
  kurung_songket: { n: 'Baju Kurung Songket', color: '#7A1F4B', trim: '#F3C24E', len: .55, collar: false, rare: true, price: 900, hint: 'Beli dengan Pitis', item: 'Baju Kurung Songket' },
  melayu_kenduri: { n: 'Baju Melayu Kenduri', color: '#7A1F2B', trim: '#E8B13A', len: .96, collar: true, rare: true, hint: 'Hadiah Main quest 7 (Kenduri Besar)', item: 'Baju Melayu Kenduri' },
  kot_putih: { n: 'Kot sukarelawan', color: '#F4F1E8', trim: '#1FA5A0', len: .6, collar: true, rare: true, hint: 'Hadiah Main quest 6 (HRPZ)', item: 'Kot sukarelawan' },
  jaket_perintis: { n: 'Jaket Perintis', color: '#101711', trim: '#FFC93C', len: 0, collar: true, rare: true, hint: 'Untuk Perintis #001 hingga #100', perintis: true },
  jersi_stadium: { n: 'Jersi Emas Stadium', color: '#E8B13A', trim: '#7A1F2B', len: 0, stripe: true, rare: true, hint: 'Hadiah acara Stadium (akan datang)', item: 'Jersi Emas Stadium' },
  baju_wau: { n: 'Baju Wau Hologram', color: '#FF7AD9', trim: '#7AE2FF', len: 0, stripe: true, rare: true, hint: 'Hadiah Musim Wau (akan datang)', item: 'Baju Wau Hologram' },
};
export const KAIN = {
  pelikat: { n: 'Kain pelikat', color: '#1FA5A0', trim: '#1A1B3A' },
  batik_kain: { n: 'Kain batik', color: '#B5543A', trim: '#FFC93C' },
  skirt: { n: 'Skirt panjang', color: '#8E5BD6', trim: null },
  pelikat_bazar: { n: 'Kain pelikat Bazar', color: '#7A1F2B', trim: '#FFC93C', rare: true, hint: 'Hadiah Main quest 3 (Bazar Tok Guru)', item: 'Kain pelikat Bazar' },
  batik_sendiri: { n: 'Kain batik rekaan kau', color: '#27348B', trim: '#E3A82A', rare: true, hint: 'Buat di Bengkel Batik (Gelanggang Seni)', item: 'Kain batik rekaan kau' },
  songket: { n: 'Kain songket', color: '#E8B13A', trim: '#7A1F2B', rare: true, price: 1200, hint: 'Beli dengan Pitis', item: 'Kain songket' },
};
export const HEADWEAR = {
  none: { n: 'Tiada' }, tudung: { n: 'Tudung bawal' }, kopiah: { n: 'Kopiah putih' }, songkok: { n: 'Songkok hitam' }, topi: { n: 'Topi besbol' }, jerami: { n: 'Topi jerami' }, beanie: { n: 'Beanie' },
  songkok_wau: { n: 'Songkok corak wau', rare: true, hint: 'Hadiah Main quest 2 (Masjid Muhammadi)', item: 'Songkok corak wau' },
  graduasi: { n: 'Topi graduasi', rare: true, hint: 'Hadiah Main quest 5 (UMK Pengkalan Chepa)', item: 'Topi graduasi' },
  mahkota: { n: 'Mahkota Wau Emas', rare: true, hint: 'Hadiah Pesta Wau (akan datang)', item: 'Mahkota Wau Emas' },
};
export const ACCESSORIES = {
  none: { n: 'Tiada' }, cermin: { n: 'Cermin mata' }, beg: { n: 'Beg galas' }, kamera: { n: 'Kamera' }, selempang: { n: 'Selempang' },
  beg_merayap: { n: 'Beg Merayap', rare: true, hint: 'Hadiah Main quest 3 (Bazar Tok Guru)', bag: true },
  lencana_lesen: { n: 'Lencana Lesen', rare: true, hint: 'Lulus ujian lesen di JPJ', licence: true },
};

