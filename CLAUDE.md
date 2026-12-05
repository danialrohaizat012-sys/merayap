# Merayap: nota untuk pembangun & AI

- Bahasa UI: Bahasa Melayu biasa, mudah difahami pemain luar Kelantan (dialog NPC guna aku/kamu, bukan loghat Kelantan; keputusan 5 Dis 2026). Kod & komen dalam Bahasa Inggeris.
- Jangan commit `.env*`, kata laluan database atau `service_role` key.
- Nilai dunia sebenar (Cop Emas, baucar, imbasan kad) hanya melalui `supabase/functions/*`. Jangan tambah polisi RLS yang benarkan klien tulis ke `stamps`, `cards` atau `voucher_claims`.
- Semua bayaran wang sebenar melalui Stripe, dicipta dan disahkan hanya di `supabase/functions/*` (Checkout + webhook bertandatangan). Klien tak boleh tandakan bayaran sendiri. Kunci Stripe hanya dalam Supabase secrets.
- Pitis tiada nilai tunai; jangan bina laluan tukar Pitis → baucar/duit.
- Logo rasmi (PDRM, JPJ, kerajaan, vendor) hanya dengan izin bertulis.
- Prestasi: sasar telefon murah. Uji pada saiz 390×844.
- `npm run build` mesti lulus (typecheck + build) sebelum commit.
- Setiap kemas kini yang pemain nampak: tambah entri dengan `npm run log -- "Tajuk" "Perkara 1" "Perkara 2"` (Bahasa Melayu, untuk pemain). Ia muncul dalam "Apa baru" di game dan di merayap.my.
