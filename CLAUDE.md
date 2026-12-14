# Merayap: nota untuk pembangun & AI

- Bahasa UI: Bahasa Melayu biasa, mudah difahami pemain luar Kelantan (dialog NPC guna aku/kau, bukan loghat Kelantan; keputusan 5 Dis 2026, ditukar kamu→kau pada 6 Dis). Kod & komen dalam Bahasa Inggeris.
- Bahasa: BM ialah bahasa asal (sumber). English melalui suis BM|EN: `src/lib/i18n.ts` menterjemah DOM dengan kamus `src/lib/i18n-en-site.ts` dan `i18n-en-game.ts` (kunci = teks BM tepat). Teks baru yang pemain nampak: tambah entri English dalam kamus. Kekalkan dalam BM: Merayap, Kaki Rayap, Perintis, Pengasas, Pitis, Cop, Pasport, Rakan Vendor, nama tempat dan nama NPC. Debug: `?lang=en&i18n=debug` lalu baca `window.__missed`.
- Jangan commit `.env*`, kata laluan database atau `service_role` key.
- Nilai dunia sebenar (Cop Emas, baucar, imbasan kad) hanya melalui `supabase/functions/*`. Jangan tambah polisi RLS yang benarkan klien tulis ke `stamps`, `cards` atau `voucher_claims`.
- Semua bayaran wang sebenar melalui Stripe, dicipta dan disahkan hanya di `supabase/functions/*` (Checkout + webhook bertandatangan). Klien tak boleh tandakan bayaran sendiri. Kunci Stripe hanya dalam Supabase secrets.
- Pitis tiada nilai tunai; jangan bina laluan tukar Pitis → baucar/duit.
- Logo rasmi (PDRM, JPJ, kerajaan, vendor) hanya dengan izin bertulis.
- Prestasi: sasar telefon murah. Uji pada saiz 390×844.
- `npm run build` mesti lulus (typecheck + build) sebelum commit.
- Setiap kemas kini yang pemain nampak: tambah entri dengan `npm run log -- "Tajuk" "Perkara 1" "Perkara 2"` (Bahasa Melayu, untuk pemain). Ia muncul dalam "Apa baru" di game dan di merayap.my.
- Hala tuju bisnes (keputusan 14 Dis 2026): vendor terpilih masuk percuma tanpa perlu beli apa-apa (dipilih sendiri oleh pasukan, bukan borang terbuka). Papan iklan dalam game tidak disewakan; dikhaskan untuk Meney Gaming dan BinaLab (wordmark teks sahaja, tiada fail logo tanpa izin bertulis). Meney Quest ialah aktiviti yang perlu dibuat oleh ahli komuniti Meney Gaming (kroni Meney) dalam game (butiran aktiviti belum ditetapkan; ganjaran bernilai sebenar hanya melalui `supabase/functions/*`). Jangan bina aliran bayaran sewa vendor atau papan iklan.
