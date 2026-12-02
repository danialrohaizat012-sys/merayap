# Seni bina ringkas

- **Frontend:** Vite (multi-page). Website di `/`, game di `/kb`. Bandar baru = folder baru (`/kt`, `/kl`) dalam app yang sama, supaya log masuk dan Pasport dikongsi.
- **Game:** three.js r160. Peta Kelantan dari sempadan sebenar. Bandar KB dimampatkan, dengan vendor di kedudukan relatif sebenar.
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

## Seterusnya
1. Seed vendor & tempat sebenar (koordinat disahkan).
2. App Merayap Connect (imbas kad, tebus baucar, papan pemuka) di `bisnes.merayap.my`.
3. Analitik D1/D7 dan corong vendor.
4. Aset 3D: model CC0 sebagai asas, landmark dan kedai vendor dibuat khas.
