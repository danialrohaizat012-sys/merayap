# Merayap: arahan untuk AI lain (ChatGPT, Codex dan lain-lain)

Baca fail ini dahulu. Peraturan penuh ada dalam `CLAUDE.md`; ringkasannya di sini.

## Peraturan
- **Hala tuju bisnes (14 Dis 2026):** vendor tidak perlu bayar untuk berada dalam Merayap. Papan iklan tidak disewakan; hanya Meney Gaming dan BinaLab. Meney Quest ialah aktiviti untuk ahli komuniti Meney Gaming (kroni Meney) dalam game (butiran belum ditetapkan). Lihat `CLAUDE.md`.
- UI dalam Bahasa Melayu biasa (dialog NPC bukan loghat Kelantan supaya pemain luar faham; aku/kamu). Kod dan komen dalam Bahasa Inggeris.
- Jangan commit `.env*`, kata laluan database, `service_role`, kunci Stripe atau rahsia Google. Repo ini awam. Jangan tampal rahsia dalam chat.
- Nilai dunia sebenar (Cop Emas, baucar, imbasan kad, bayaran) hanya melalui `supabase/functions/*`. Jangan tambah polisi RLS yang benarkan klien tulis ke `stamps`, `cards` atau `voucher_claims`. Bayaran guna Stripe sahaja, disahkan di server.
- Pitis tiada nilai tunai. Jangan bina laluan Pitis ke baucar atau duit.
- Logo rasmi (PDRM, JPJ, kerajaan, vendor) hanya dengan izin bertulis.
- Sasar telefon murah. Uji pada 390x844.
- `npm run build` mesti lulus (typecheck dan build) sebelum commit.
- Setiap kemas kini yang pemain nampak: `npm run log -- "Tajuk" "Perkara 1" "Perkara 2"` (Bahasa Melayu).

## Keadaan semasa (v0.44, 2 Dis 2026)
Beta Perintis 7 Dis, buka umum 12 Dis. Semua kerja ada di `main` dan Vercel deploy sendiri ke merayap.my.

Siap dan berfungsi: bandar KB (quest, cop pasport unik, profil, wardrobe, Pitis), memancing KST (`src/game/fishing.js`, gerakan telefon), lumba Mos Kart (`src/game/kart.js`, 3 pusingan, kuasa Sambal Pedas / Kulit Pisang / Wau Pemburu), lumba online dengan kawan (`src/game/kartnet.js`, Supabase Realtime, sahkan berfungsi di telefon sebenar), papan iklan disewa (8 di bandar, hoarding sepanjang litar), bunyi (`sfx.js`, `audio.js`), changelog "Apa baru".

Jalan pintas ujian (mod pembangunan sahaja): `/kb/?ujian` (menu ujian), `/kb/?lumba`, `/kb/?memancing`, `/kb/?lokal` (kart online antara tab). Dalam `npm run dev`, `window.__mk` dedahkan keadaan untuk ujian.

## Belum siap / perlu dibuat (ikut keutamaan)
1. **Ringkaskan hari pertama**: satu misi, satu anak panah, sorok menu lain sehingga pemain faham. Panduan 3 langkah ada di `startCoach()`.
2. **Ganjaran harian** dan quest harian ringkas (pancing 3 ikan, lumba 1 kali, singgah 2 tempat).
3. **Kunci pendaftaran di server.** Sekarang hanya di klien (`SIGNUP_OPEN_AT` dalam `main.js`). Akses main tetamu dibuka selepas fasa Perintis.
4. **Migrasi Supabase belum dijalankan** (sahkan dengan pemilik): `20261202030000_progress_extras.sql` (simpan rupa, beg, lesen) dan `20261204000000_perintis_100.sql` (Perintis 50 menjadi 100; nombor awam bermula #101; kod jemputan #051-#100 dimasukkan oleh pemilik, jangan commit kod).
5. **Prestasi telefon murah**: ukur FPS di telefon sebenar. Boleh kurangkan NPC, bayang dan hoarding. Ada mod grafik rendah (`setQual`).
6. Jual ikan dan koleksi ikan; papan pendahulu mingguan; "lumba lagi" dalam bilik yang sama; wau nampak pada skrin kawan.
7. Minigame vendor lain (Nasken, Meney, Fix Mobile, Nasrom) masih "akan datang".

## Peraturan khas yang kerap tersilap
- Mata wang dipanggil **Pitis** (ejaan itu). Lajur pangkalan data kekal `kupang`.
- Jangan tukar nama atau salin aset Geng Pekan. Kita rujukan, bukan peniru.
- Logo Meney Gaming masih menunggu izin bertulis; jangan guna dalam bahan pemasaran.
- Watak: gaya chibi sahaja (Kenney dan KayKit, CC0). Gaya realistik diarkib di cabang `archive/realistic-characters`.
- Kart go-kart dibina secara prosedur dalam `kart.js` (tiada fail model).

## Peta kod
- `kb/index.html` dan `src/game/main.js`: game (three.js, satu fail besar). Gunakan carian, jangan tampal keseluruhan.
- `src/game/chibi.js`: watak chibi dan pakaian. `src/game/chars.js`: katalog pakaian. `src/game/sfx.js` dan `audio.js`: bunyi dan muzik.
- `src/lib/*.ts`: Supabase, simpan progres, nombor pemain. `supabase/`: migrasi dan Edge Functions.
- `index.html` dan `src/site/main.ts`: laman web. `src/data/changelog.json`: Apa baru.
- `docs/ARCHITECTURE.md` dan `docs/strategi.md`: gambaran besar dan status.

## Cara kerja
1. `npm install`, `npm run dev`, game di `/kb/`.
2. Buat perubahan kecil dan fokus, satu tugas setiap kali.
3. `npm run build`, kemudian commit dan push ke `main` (Vercel deploy sendiri ke merayap.my).

## Belum siap (senarai kerja)
1. Betulkan bug dari ujian telefon sebenar.
2. Jalankan migrasi `supabase/migrations/20261202030000_progress_extras.sql`.
3. Kunci pendaftaran di server (sekarang hanya di klien). Akses main tetamu dibuka selepas fasa Perintis.
4. Ganjaran harian, kongsi cop pasport, papan pendahulu.
5. Kemas kini deck vendor dan pelabur.


## Borang beta tester & vendor (5 Dis 2026)
- `supabase/migrations/20261205000000_applications.sql`: jadual `applications`, `admins`, RPC `submit_application` / `application_status`. Beta tester dapat nombor Perintis kosong seterusnya (2-100; #001 Pengasas) dan kod jemputan secara automatik; borang tutup bila penuh. Vendor disemak secara manual (status baru/disemak/lulus/ditolak/dihubungi).
- Laman admin `/admin/` (Google login, hanya akaun dalam jadual `admins`; tambah diri sendiri dengan SQL di hujung fail migration). Tambah `https://merayap.my/admin/` dalam Supabase Auth Redirect URLs.
- Borang di `index.html#beta`, logik di `src/site/main.ts`.
- `20261205010000_feedback_export.sql`: jadual `feedback` (butang Lapor isu/idea di skrin utama), `export_applications(secret)` untuk Google Sheet. Skrip sync: `docs/sheet-sync.gs` (rahsia hanya dalam Script Properties dan jadual `app_secrets`, jangan commit).
- Intro Danial (`runIntro` dalam `main.js`) dan suara gibberish NPC (`sfx.blip`, `typeInto`) untuk semua dialog `#talk`.
- `20261205020000_beta_lock.sql`: kunci beta di server (`can_play`, `launch_at`); `award-stamp` mod QR semak `canPlay`. `20261205030000_vendor_logo.sql`: muat naik logo vendor (bucket peribadi `vendor-logos`) dengan kebenaran dan pengakuan syarat. Borang vendor kekal tertutup (`VENDOR_OPEN` dalam `src/site/main.ts`) sehingga sesi percubaan tamat.
- Side quest: `SIDE_QUESTS` dan `curMission()` dalam `main.js` (Stadium, Mos Kart). Tambah side quest baharu dengan menambah objek dalam `SIDE_QUESTS` (`side: true`).
- Harga: vendor RM50/bulan, papan iklan RM10/bulan, landing page RM100 sekali bayar. Percubaan vendor 30 hari. Merayap tidak menjanjikan trafik atau jualan.
- Peringatan: selepas beta, pecahkan `main.js` berperingkat (blok berdiri sendiri dahulu).

- `20261205040000_beta_start.sql`: Perintis hanya boleh guna ciri server mulai 7 Dis 2026 00:00 Malaysia (`beta_start_at()`); Pengasas tiada had; orang awam tunggu `launch_at()` (12 Dis). Sebelah klien: `BETA_START_AT` dan `canPlay()` dalam `main.js`. Ubah kedua-duanya serentak.
- `20261205050000_admin_players.sql`: tab Pemain di `/admin/` (RPC `admin_players()`, admin sahaja) dan jadual `admin_settings` untuk pautan group WhatsApp (Vendor, Perintis, Kaki Rayap) yang diisi dalam admin, bukan dalam kod. Butang jemput group ada pada setiap kad Beta/Vendor/Pemain.
- Keputusan 5 Dis: fail game kekal awam (pilihan A). Data pelayan dilindungi oleh kunci beta; menyembunyikan bundle game di belakang log masuk ditangguh, boleh dibuat bersama pemecahan `main.js` selepas beta.
