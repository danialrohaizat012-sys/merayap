# Seni bina ringkas

- **Frontend:** Vite (multi-page). Website di `/`, game di `/kb`. Bandar baru = folder baru (`/kt`, `/kl`) dalam app yang sama, supaya log masuk dan Pasport dikongsi.
- **Game:** three.js r160. Peta Kelantan guna bentuk negeri dan sempadan jajahan sebenar. Bandar KB dimampatkan, jadi kedudukan vendor dalam game adalah anggaran: pasti dalam daerah yang betul, bukan tepat ke meter. Arah ke kedai guna koordinat sebenar yang disahkan, bukan kedudukan dalam game.
- **Backend:** Supabase (Postgres + Auth + Edge Functions), region Singapura.
  - `player_progress`: progres kosmetik pemain (RLS: baris sendiri sahaja).
  - `stamps`: cop disahkan (QR atau kad), **ditulis oleh Edge Function sahaja**.
  - `cards`: Kad Edisi Merayap. Hanya hash cip disimpan.
  - `vouchers`, `voucher_claims`: baucar vendor dan kod yang ditebus di kaunter.
  - `interest_taps`, `place_interest`: butang "Beritahu saya bila dibuka" untuk tapak Dalam Pembinaan.
  - `beta_signups`: daftar penguji (tulis sahaja, dengan persetujuan PDPA).
  - `analytics_events`: D1/D7 dan corong vendor.
- **QR kaunter:** token berputar setiap hari (HMAC rahsia tempat + tarikh Malaysia). Gambar QR yang dikongsi di TikTok tamat esoknya.
- **Cop Emas:** hanya bila staf vendor imbas kad fizikal pemain melalui app Merayap Connect.

## Pembayaran (Stripe)
Semua bayaran wang sebenar melalui Stripe. Klien tak pernah tentukan harga atau tandakan sesuatu sebagai "dibayar".
- **Mula bayar:** Edge Function `create-checkout` (log masuk wajib) cipta Stripe Checkout Session dari senarai harga di server (Stripe Price ID), dengan `client_reference_id` = player/vendor id. Klien hanya terima URL Checkout.
- **Sahkan bayar:** Edge Function `stripe-webhook` semak tandatangan `Stripe-Signature`, kemudian tulis ke jadual `orders` / `vendor_subscriptions` dengan service role. Itu satu-satunya jalan sesuatu jadi "dibayar".
- **Kaedah:** kad, FPX, GrabPay (ikut apa yang diaktifkan dalam akaun Stripe Malaysia). Mata wang MYR.
- **Apa yang dijual:**
  - ~~Pelan vendor berbayar~~ (dibatalkan 14 Dis 2026): vendor terpilih masuk percuma, tiada sewaan slot vendor dan tiada langganan vendor.
  - Kad Edisi Merayap: bayaran sekali (Checkout), ambil di kedai rakan atau pos.
  - Papan iklan tidak disewakan (khas untuk Meney Gaming dan BinaLab).
- **Tidak dijual:** Pitis tiada nilai tunai dan tiada jalan tukar Pitis ke duit atau baucar. Tiada tabung atau pop-up bayaran semasa beta.
- **Rahsia:** `STRIPE_SECRET_KEY` dan `STRIPE_WEBHOOK_SECRET` hanya dalam Supabase Function secrets. Jangan masuk repo atau `.env` klien.
- **App Store / Play Store (masa depan):** barang fizikal (kad) boleh guna Stripe; barang digital dalam app mungkin wajib guna bayaran dalam app kedai tersebut. Semak dasar sebelum terbit di app store.

## Seterusnya
1. Seed vendor & tempat sebenar (koordinat disahkan).
2. App Merayap Connect (imbas kad, tebus baucar, papan pemuka) di `bisnes.merayap.my`.
3. Analitik D1/D7 dan corong vendor.
4. Aset 3D: model CC0 sebagai asas, landmark dan kedai vendor dibuat khas.

## Arkib: watak realistik

Builder realistik (mix-and-match kepala/badan/kaki/kasut Quaternius pada satu rangka) dibuang pada v0.25 kerana game guna watak chibi sahaja. Semuanya kekal dalam git di cabang `archive/realistic-characters`: `src/game/chars.js` (builder), `public/models/chars/` dan `scripts/build-chars.mjs`. Untuk pulihkan: `git checkout origin/archive/realistic-characters -- public/models/chars scripts/build-chars.mjs src/game/chars.js`, kemudian tambah semula `buildChar` sebagai pilihan gaya dalam `main.js`.
