-- Vendor application: logo upload (private storage bucket) with an explicit permission-to-use consent, and terms acknowledgement.
-- Run after 20261205020000_beta_lock.sql.

alter table public.applications
  add column if not exists logo_path text check (char_length(logo_path) <= 120),
  add column if not exists logo_consent boolean not null default false,
  add column if not exists terms_ack boolean not null default false;

-- Private bucket: anyone can upload a small image under incoming/, only admins can read it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vendor-logos', 'vendor-logos', false, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types, public = false;

drop policy if exists "anyone can upload a vendor logo" on storage.objects;
drop policy if exists "admin reads vendor logos" on storage.objects;
create policy "anyone can upload a vendor logo" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'vendor-logos' and name ~ '^incoming/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$');
create policy "admin reads vendor logos" on storage.objects for select to authenticated
  using (bucket_id = 'vendor-logos' and public.is_admin());

-- Replace the submit function with a version that also takes the logo, the consent and the terms acknowledgement.
drop function if exists public.submit_application(text, text, text, text, text, text, text, text, boolean, text);
create or replace function public.submit_application(
  p_kind text, p_name text, p_phone text, p_email text,
  p_business_type text default null, p_business_name text default null,
  p_social text default null, p_maps text default null,
  p_consent boolean default false, p_hp text default '',
  p_logo_path text default null, p_logo_consent boolean default false, p_terms boolean default false
) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  em text := lower(trim(coalesce(p_email, '')));
  nm text := trim(coalesce(p_name, ''));
  logo text := nullif(trim(coalesce(p_logo_path, '')), '');
  n int; code text; ex public.applications;
begin
  if coalesce(p_hp, '') <> '' then return json_build_object('ok', true); end if;
  if p_kind not in ('beta', 'vendor') then return json_build_object('ok', false, 'error', 'Jenis permohonan tak sah.'); end if;
  if char_length(nm) < 2 then return json_build_object('ok', false, 'error', 'Tulis nama dulu.'); end if;
  if left(ph, 1) = '0' then ph := '6' || ph; end if;
  if char_length(ph) < 10 or char_length(ph) > 13 then return json_build_object('ok', false, 'error', 'Nombor telefon tu macam tak lengkap.'); end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('ok', false, 'error', 'Emel tu macam tak betul.'); end if;
  if not coalesce(p_consent, false) then return json_build_object('ok', false, 'error', 'Tandakan persetujuan PDPA untuk teruskan.'); end if;
  if p_kind = 'vendor' then
    if char_length(trim(coalesce(p_business_type, ''))) < 2 or char_length(trim(coalesce(p_business_name, ''))) < 2 then
      return json_build_object('ok', false, 'error', 'Isi jenis dan nama perniagaan.');
    end if;
    if not coalesce(p_terms, false) then return json_build_object('ok', false, 'error', 'Tandakan bahawa anda faham syarat percubaan.'); end if;
    if logo is not null then
      if logo !~ '^incoming/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$' then return json_build_object('ok', false, 'error', 'Fail logo tak sah.'); end if;
      if not coalesce(p_logo_consent, false) then return json_build_object('ok', false, 'error', 'Tandakan kebenaran untuk guna logo.'); end if;
    end if;
  end if;

  perform pg_advisory_xact_lock(7001);

  select * into ex from public.applications where kind = p_kind and (lower(email) = em or phone = ph) limit 1;
  if found then
    return json_build_object('ok', false, 'duplicate', true, 'player_no', ex.player_no,
      'error', case when p_kind = 'beta' then 'Kau dah daftar dulu. Nombor kau #' || lpad(ex.player_no::text, 3, '0') || '. Semak WhatsApp atau emel untuk kod.' else 'Permohonan vendor ni dah kami terima. Kami akan hubungi kalau terpilih.' end);
  end if;

  if p_kind = 'beta' then
    select min(g) into n from generate_series(2, 100) g
      where not exists (select 1 from public.perintis_invites i where i.player_no = g);
    if n is null then return json_build_object('ok', false, 'closed', true, 'error', 'Permohonan Perintis dah cukup.'); end if;
    code := upper(encode(gen_random_bytes(5), 'hex'));
    insert into public.perintis_invites (code, player_no, title, note) values (code, n, 'Perintis', 'Beta tester: ' || left(nm, 40));
    insert into public.applications (kind, name, phone, email, player_no, invite_code, consent_pdpa)
      values ('beta', left(nm, 80), ph, em, n, code, true);
    return json_build_object('ok', true, 'kind', 'beta', 'player_no', n, 'code', code);
  end if;

  insert into public.applications (kind, name, phone, email, business_type, business_name, social_url, maps_url, consent_pdpa, logo_path, logo_consent, terms_ack)
    values ('vendor', left(nm, 80), ph, em, left(trim(p_business_type), 80), left(trim(p_business_name), 120), left(trim(coalesce(p_social, '')), 300), left(trim(coalesce(p_maps, '')), 300), true,
            logo, logo is not null and coalesce(p_logo_consent, false), true);
  return json_build_object('ok', true, 'kind', 'vendor');
end $$;
revoke all on function public.submit_application(text, text, text, text, text, text, text, text, boolean, text, text, boolean, boolean) from public;
grant execute on function public.submit_application(text, text, text, text, text, text, text, text, boolean, text, text, boolean, boolean) to anon, authenticated;
