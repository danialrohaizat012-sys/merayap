# Merayap

**Main di bandar sebenar. Kenali Kota Bharu dengan merayap.**
Game merayap Kota Bharu dalam 3D, terus dari browser. Kedai sebenar di daerah yang betul (kedudukan dalam game anggaran), Pasport Merayap, baucar di kaunter, dan Cop Emas dengan Kad Edisi Merayap.

| Alamat | Isi |
|---|---|
| `merayap.my` | Website (`index.html`) |
| `merayap.my/kb` | Game Merayap KB (`kb/index.html`, `src/game/`) |

## Mula

```bash
npm install
cp .env.example .env.local   # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
npm run dev
```

Tanpa `.env.local`, game tetap boleh dimain secara luar talian, dan progres disimpan di telefon.

## Struktur

```
index.html            website merayap.my
kb/index.html         game Merayap KB (UI + gaya)
src/game/main.js      enjin game (three.js)
src/lib/supabase.ts   klien Supabase, login tetamu & Google
src/lib/sync.ts       simpan progres ke Supabase
src/site/main.ts      borang daftar penguji beta
src/data/kelantan.json  sempadan negeri Kelantan (Natural Earth, domain awam) dan sempadan 10 jajahan sebenar (geoBoundaries, CC BY 4.0)
supabase/migrations/  skema database + RLS
supabase/functions/   award-stamp (cop QR / Cop Emas kad), redeem-voucher
docs/                 strategi, seni bina, setup Supabase
```

## Prinsip
- Main terus sebagai tetamu. Simpan progres dengan Google bila pemain mahu.
- Apa-apa yang ada nilai dunia sebenar (Cop Emas, baucar, imbasan kad) hanya ditulis oleh Edge Functions, bukan oleh telefon pemain.
- Pitis ialah duit dalam game, tiada nilai tunai, dan tak boleh ditukar kepada baucar secara terus.
- Jangan letak `service_role` key atau kata laluan database dalam repo ini.

## Kredit
Sempadan negeri dari [Natural Earth](https://www.naturalearthdata.com/) (domain awam). Sempadan jajahan dari [geoBoundaries](https://www.geoboundaries.org/) (CC BY 4.0, William & Mary geoLab). Visual konsep dirender dengan model CC0 dari Kenney dan Quaternius. Watak dalam game: [Mini Characters](https://kenney.nl/) oleh Kenney (CC0) dan [Adventurers](https://kaylousberg.com/) oleh Kay Lousberg / KayKit (CC0), dilangsingkan dengan `scripts/build-chibi.mjs`; lesen di `public/models/chibi/`.

Arkib: gaya watak realistik (Quaternius Ultimate Modular Men / Women, CC0) dibuang dari game pada v0.25. Kod, model dan skrip masih ada di git pada cabang `archive/realistic-characters` (`git checkout origin/archive/realistic-characters -- public/models/chars scripts/build-chars.mjs src/game/chars.js`).
