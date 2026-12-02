# Merayap: arahan untuk AI lain (ChatGPT, Codex dan lain-lain)

Baca fail ini dahulu. Peraturan penuh ada dalam `CLAUDE.md`; ringkasannya di sini.

## Peraturan
- UI dalam Bahasa Melayu (dialog NPC loghat Kelantan). Kod dan komen dalam Bahasa Inggeris.
- Jangan commit `.env*`, kata laluan database, `service_role`, kunci Stripe atau rahsia Google. Repo ini awam. Jangan tampal rahsia dalam chat.
- Nilai dunia sebenar (Cop Emas, baucar, imbasan kad, bayaran) hanya melalui `supabase/functions/*`. Jangan tambah polisi RLS yang benarkan klien tulis ke `stamps`, `cards` atau `voucher_claims`. Bayaran guna Stripe sahaja, disahkan di server.
- Kupang tiada nilai tunai. Jangan bina laluan Kupang ke baucar atau duit.
- Logo rasmi (PDRM, JPJ, kerajaan, vendor) hanya dengan izin bertulis.
- Sasar telefon murah. Uji pada 390x844.
- `npm run build` mesti lulus (typecheck dan build) sebelum commit.
- Setiap kemas kini yang pemain nampak: `npm run log -- "Tajuk" "Perkara 1" "Perkara 2"` (Bahasa Melayu).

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
3. Kunci pendaftaran di server (sekarang hanya di klien). Tetamu (anonymous) mesti masih boleh main.
4. Ganjaran harian, kongsi cop pasport, papan pendahulu.
5. Kemas kini deck vendor dan pelabur.
