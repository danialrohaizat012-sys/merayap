# Merayap: serahan projek kepada ChatGPT / Codex

Tarikh serahan: 10 Dis 2026. Pemilik: Danial (danialrohaizat012-sys). Bahasa pemilik: Bahasa Melayu. Balas dalam BM, ringkas, jujur tentang apa yang sudah diuji dan belum.
Baca fail ini dahulu, kemudian `AGENTS.md` dan `CLAUDE.md` dalam repo (peraturan penuh). Jangan tampal sebarang kunci atau kata laluan dalam chat.

## 1. Apa projek ini
**Merayap KB**: game 3D (three.js 0.160, Vite 5, TypeScript 5.6) di pelayar, dimainkan di Kota Bharu maya. Pemain merayap ke kedai sebenar (Rakan Vendor), kumpul Cop dalam Pasport (31 cop), main mini game, kumpul Pitis (duit dalam game, tiada nilai tunai). Backend: Supabase (Postgres + RLS + Edge Functions + Realtime). Hosting: Vercel (auto-deploy dari `main` ke merayap.my). Stripe untuk bayaran sebenar (hanya di server).

- Repo: https://github.com/danialrohaizat012-sys/merayap (awam)
- Website: `index.html` (merayap.my). Game: `kb/index.html` + `src/game/*` (merayap.my/kb)
- Beta Perintis bermula 7 Dis 2026. **Pelancaran umum 12 Dis 2026.**

## 2. Peraturan keras (jangan langgar)
1. UI Bahasa Melayu biasa; dialog NPC guna aku/kau (bukan loghat Kelantan). Kod dan komen dalam Bahasa Inggeris.
2. BM ialah teks sumber. English melalui suis BM|EN: `src/lib/i18n.ts` + kamus `src/lib/i18n-en-site.ts` dan `src/lib/i18n-en-game.ts` (kunci = teks BM tepat). Setiap teks baru yang pemain nampak: tambah entri English. Kekalkan dalam BM: Merayap, Kaki Rayap, Perintis, Pengasas, Pitis, Cop, Pasport, Rakan Vendor, nama tempat/NPC. Debug: `?lang=en&i18n=debug` lalu baca `window.__missed`. Elak kunci duplikat dalam kamus (semak dulu).
3. Jangan commit `.env*`, kata laluan DB, `service_role`, kunci Stripe. Kunci Stripe hanya dalam Supabase secrets.
4. Nilai dunia sebenar (Cop Emas, baucar, imbasan kad) hanya melalui `supabase/functions/*`. Jangan tambah polisi RLS yang benarkan klien tulis ke `stamps`, `cards`, `voucher_claims`.
5. Semua bayaran wang sebenar melalui Stripe Checkout + webhook bertandatangan, dicipta dan disahkan hanya di server.
6. Pitis tiada nilai tunai; jangan bina laluan Pitis -> baucar/duit. (Pitis ialah ejaan betul; lajur DB kekal `kupang`.)
7. Logo rasmi (PDRM, JPJ, kerajaan, vendor) hanya dengan izin bertulis. Logo Meney Gaming menunggu izin bertulis.
8. Sasar telefon murah. Uji pada 390x844.
9. `npm run build` (typecheck + build) mesti lulus sebelum commit.
10. Setiap kemas kini yang pemain nampak: `npm run log -- "Tajuk" "Perkara 1" "Perkara 2"` (BM, untuk pemain). Muncul dalam "Apa baru".
11. Tindakan luar (push, migrasi DB, deploy, hantar mesej) **tanya pemilik dahulu**.

## 3. Cara jalankan
```bash
npm install
cp .env.example .env.local     # isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (minta daripada pemilik)
npm run dev                    # atau: npx vite --port 5199
npm run build                  # tsc --noEmit && vite build
```
Tanpa `.env.local` game jalan luar talian (progres di telefon). Dalam mod dev, `window.__mk` mendedahkan keadaan untuk ujian (nav, setYaw, setWv, routeBetween, places, garaj, S, mini). Contoh: `__mk.mini('umk')` / `__mk.mini('hrpz')` buka mini game. Pintasan: `/kb/?ujian`, `/kb/?lumba`, `/kb/?memancing`, `/kb/?lokal`, `/kb/?open=1&dev&nomerge`.
Playwright ada dalam devDependencies (uji headless, swiftshader ~0.45x kelajuan sebenar).

## 4. Keadaan git (PENTING)
- Cabang kerja: `map-ext`. `main` ialah yang di-deploy Vercel.
- `main` berada di **14def3f** (Garaj Abe Din), sudah dipush.
- Pada `map-ext`, **belum dipush ke main**: `1644c1b` (UMK + HRPZ jadi mini game 3D) dan `401be39` (HUD mini game 3D dipadatkan supaya skrin atas telefon tak tertutup).
- Cara gabung: worktree `/tmp/mainwt` (mungkin sudah hilang), atau: `git checkout main && git merge map-ext && git push origin main`. Tanya pemilik dahulu sebelum push.
- Cabang lain: `map-osm`, `map-v2` (lama), `archive/realistic-characters` (watak realistik diarkib).

## 5. Peta kod (`src/game/`, kira-kira 14k baris)
- `main.js`: enjin utama kota (fail besar; guna carian, jangan tampal semua). Memuatkan peta/navigasi, garaj, mini game, HUD.
- `nav.js`: grid A* + string-pulling (`buildGrid`, `findPath`, `progress`, `sample`).
- `mapui.js`: peta penuh `#fmap` (cari, chip tapis, kad tempat), minimap heading-up (`createMap`).
- `garaj.js` + `drive.js`: Garaj Abe Din (gaya Car Town) dan model kereta; `packcars.js` kereta pek.
- `minigames.js`: kerangka mini game (`playMini`, kontrak `start(ctx) -> {loop(dt), stop()}`, `ctx.win(bonus, html)`, `ctx.lose(msg)`). Game bergelar `full:true` dapat bar tajuk overlay kecil.
- `mg3dkit.js`: perkakas 3D kongsi (renderer, `person`, `labelSprite`, `box`, `cyl`...).
- `umk3d.js`: Larian Daftar UMK (larian 3 lorong, kutip 4 dokumen, 62s). Hook dev `window.__umk`.
- `hrpz3d.js`: Wad Kecemasan HRPZ (triage 3D, 14 pesakit, 105s). Hook dev `window.__hrpz`.
- Lain-lain: `fishing.js`, `kart.js`/`kartnet.js` (lumba, Realtime), `kayak.js`, `atv.js`, `kopi.js`, `phonerepair3d.js`, `pasar3d.js`, `sky.js` (kubah langit), `sfx.js`/`audio.js`, `chibi.js`/`chars.js` (watak chibi CC0), `online.js` (pemain lain nampak di bandar).
- `src/lib/`: `supabase.ts`, `sync.ts`, `player.ts`, `i18n*.ts`.
- `supabase/migrations/*` (skema + RLS), `supabase/functions/` (`award-stamp`, `redeem-voucher`, `_shared.ts`).
- `docs/`: `ARCHITECTURE.md`, `SETUP-SUPABASE.md`, `strategi.md`.

Corak pelayan: RPC `SECURITY DEFINER` dengan jadual RLS dikunci (rujuk `mini_scores`, `kart_laps`, `garages`); ada `can_play` dan had kadar.

## 6. Kerja terkini (sesi ini)
1. **Langit & kawalan bandar** (1ccfd44): kubah langit realistik, putar kamera ikut arah jari, skema kawalan.
2. **Peta & navigasi** (76f0df7): laluan A*, peta penuh, minimap heading-up, garis laluan dan anak panah di tanah. ETA = panjang/16 s; jarak paparan = unit dunia x4.
3. **Garaj Abe Din** (14def3f): stok kereta terpakai harian (benih ikut tarikh Malaysia), armada, bengkel (baiki, naik taraf enjin), cat/jalur/neon, sewa dapat Pitis, lawat garaj pemain lain + suka. Migrasi `20261208030000_garages.sql` **sudah dijalankan pada DB live**. Ekonomi: harga terpakai = baru x (.4 + .35 x keadaan/100); nilai jual = 0.8 x harga terpakai; baiki = baru x .25 x (100-keadaan)/100; sewa = baru x .02 x keadaan/100 sejam (had 8 jam); bay 3/4/6/8 pada 500/1200/3000/6000.
4. **UMK dan HRPZ jadi mini game 3D** (1644c1b), kemudian **HUD dipadatkan** (401be39). Hanya diuji dalam pelayar headless 390x844.
5. Senarai semak interaktif keperluan aset/pelancaran: https://claude.ai/artifact/SrZ8siYyvRUzVAhC5PbHy6 (peribadi pemilik). Kandungan: model 3D .glb (watak, mercu tanda, kenderaan, prop, mini game; spesifikasi: glTF 2.0, watak <=5k poli, kenderaan <=6k, mercu tanda <=15k, prop <=1.5k, tekstur <=512px, <=~300KB/fail, 1 unit = 1 m, +Y atas, depan +Z), audio, seni 2D/logo, kandungan/data vendor, keperluan pelancaran.

## 7. Belum diuji / risiko diketahui
- Telefon sebenar: sentuhan sebenar (cubit, leret), keseimbangan kesukaran mini game, bunyi. Semua ujian setakat ini headless.
- Garaj: lawat/suka antara dua akaun sebenar belum diuji. Pratonton kereta pek mungkin kelabu sebentar sebelum model dimuat.
- HRPZ: teks gelembung pesakit kadang terpotong (contoh "halangan, berdar...").
- Ralat segerak `player_progress` (403/RLS) muncul dalam persekitaran ujian headless sahaja; dianggap tidak berkaitan, tapi sahkan pada pelayar biasa.
- Sahkan dengan pemilik migrasi mana sudah dijalankan pada DB live (`20261202030000_progress_extras.sql`, `20261204000000_perintis_100.sql` dan yang lebih baru). Jangan jalankan migrasi tanpa kebenaran.
- Bundle JS besar (amaran Vite); belum code-split. Kapasiti Realtime ~72 pemain serentak.

## 8. Senarai kerja seterusnya (ikut keutamaan sebelum 12 Dis)
1. Uji pada 2-3 telefon sebenar (sekurang-kurangnya satu murah) dan 3-5 pemain sebenar tanpa bantuan 10 minit. Betulkan apa yang tersangkut.
2. Pastikan migrasi/Edge Functions/Stripe webhook di production konsisten dengan repo; semakan PDPA dan syarat vendor (laman `privasi/`, `syarat-vendor/`).
3. Gabung `map-ext` ke `main` (selepas pemilik setuju) dan semak Vercel deploy.
4. Moderasi nama panggilan pemain (belum ada).
5. Code-splitting bundle JS (`manualChunks`), terutama mini game dan model.
6. Ringkaskan hari pertama (satu misi, satu anak panah), ganjaran/quest harian, kunci pendaftaran di server (kini klien sahaja: `SIGNUP_OPEN_AT` dalam `main.js`).
7. Analitik (belum diputuskan), balans ekonomi/kesukaran, puzzle Litar direka semula.
8. Tugas tertunda lama: bidaan nombor plat masa nyata di JPJ (Pitis); motor skuter (kedai, tunggang, Open Race).
9. Aset daripada pemilik (lihat senarai semak): muzik latar, model 3D (utamakan ambulans dan bas), fakta Kelantan, menu/harga vendor, logo dengan izin.

## 9. Cara kerja yang pemilik suka
- Terus buat (jangan banyak soal), tapi tanya sebelum push/migrasi/deploy.
- Laporan ringkas dalam BM; nyatakan dengan jujur apa yang diuji (dan bagaimana) serta apa yang tidak.
- Rujuk game popular untuk inspirasi (Car Town, dll.) tetapi buat versi asli; jangan salin aset atau jenama (jangan salin aset Geng Pekan).
- Gaya watak: chibi (Kenney/KayKit CC0). Kereta go-kart dibina secara prosedur dalam `kart.js`.

## 10. Senarai semak sebelum setiap commit
1. `npm run build` lulus.
2. Ujian pada 390x844 (Playwright atau peranti).
3. Teks baru -> kamus English; kemas kini pemain nampak -> `npm run log`.
4. Tiada rahsia dalam diff (`git diff --cached`).
5. Mesej commit jelas; tanya pemilik sebelum push ke `main`.
