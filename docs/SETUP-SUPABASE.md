# Setup Supabase (organisasi ROI RESOURCES)

## 1. Projek
- Cipta projek `merayap`, region **Southeast Asia (Singapore)**.
- Simpan kata laluan database dalam password manager. Jangan masukkan dalam repo atau chat.

## 2. Pangkalan data
Dalam SQL Editor, jalankan `supabase/migrations/20261202000000_init.sql`. Atau guna Supabase CLI:
```bash
npx supabase link --project-ref <ref>
npx supabase db push
```

## 3. Login
**Authentication → Providers / Sign In:**
1. Hidupkan **Anonymous sign-ins** supaya pemain boleh main terus sebagai tetamu.
2. Hidupkan **Manual linking** supaya akaun tetamu boleh disambung ke Google tanpa hilang progres.
3. Hidupkan **Google**:
   - Di Google Cloud Console, cipta *OAuth client ID* jenis **Web application**.
   - *Authorized redirect URI*: `https://<ref>.supabase.co/auth/v1/callback`
   - Salin Client ID dan Client Secret ke tetapan Google dalam Supabase.
4. **URL Configuration:** Site URL `https://merayap.my`. Redirect URLs: `https://merayap.my/**` dan `http://localhost:5173/**`.

## 4. Kunci untuk app
**Project Settings → API**: salin **Project URL** dan **anon / publishable key** ke `.env.local` dan ke tetapan hosting.
`service_role` key hanya untuk Edge Functions (diset automatik oleh Supabase), jangan sesekali masuk ke frontend.

## 5. Edge Functions
```bash
npx supabase functions deploy award-stamp
npx supabase functions deploy redeem-voucher
```

## 6. Data awal
Masukkan vendor dan tempat (`vendors`, `places`) melalui Table Editor. Koordinat mesti disahkan dengan vendor. Setiap tempat vendor perlukan satu baris dalam `qr_secrets` (secret dijana automatik).
