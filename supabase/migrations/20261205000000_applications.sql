-- Beta tester + vendor applications from merayap.my.
-- Beta testers get the next free Perintis number automatically (#001 is the founder; the form closes at #100) and an invite code.
-- Vendors are reviewed by the owner (status baru -> disemak -> lulus / ditolak / dihubungi).
-- Run after 20261204000000_perintis_100.sql. Owner step after this: add yourself as admin (see the bottom of this file).

create table public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security; -- no policies: only is_admin() can read it

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

create table public.applications (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('beta', 'vendor')),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (char_length(phone) between 10 and 13),   -- digits only, 60-prefixed
  email text not null check (char_length(email) between 5 and 120),
  business_type text check (char_length(business_type) <= 80),
  business_name text check (char_length(business_name) <= 120),
  social_url text check (char_length(social_url) <= 300),
  maps_url text check (char_length(maps_url) <= 300),
  player_no integer unique,                                            -- beta only
  invite_code text,                                                    -- beta only
  status text not null default 'baru' check (status in ('baru', 'disemak', 'lulus', 'ditolak', 'dihubungi')),
  admin_note text,
  consent_pdpa boolean not null check (consent_pdpa),
  created_at timestamptz not null default now()
);
create unique index applications_kind_email on public.applications (kind, lower(email));
create unique index applications_kind_phone on public.applications (kind, phone);

alter table public.applications enable row level security;
create policy "admin reads applications" on public.applications for select using (public.is_admin());
create policy "admin updates applications" on public.applications for update using (public.is_admin()) with check (public.is_admin());
-- No insert policy: the public can only submit through submit_application().

-- Free Perintis numbers: 2..100 not yet in perintis_invites (manual invites you added by hand also count as taken).
create or replace function public.application_status() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('remaining', n, 'open', n > 0, 'total', 100)
  from (select count(*)::int as n from generate_series(2, 100) g
        where not exists (select 1 from public.perintis_invites i where i.player_no = g)) q
$$;

create or replace function public.submit_application(
  p_kind text, p_name text, p_phone text, p_email text,
  p_business_type text default null, p_business_name text default null,
  p_social text default null, p_maps text default null,
  p_consent boolean default false, p_hp text default ''
) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  em text := lower(trim(coalesce(p_email, '')));
  nm text := trim(coalesce(p_name, ''));
  n int; code text; ex public.applications;
begin
  if coalesce(p_hp, '') <> '' then return json_build_object('ok', true); end if; -- honeypot: pretend success to bots
  if p_kind not in ('beta', 'vendor') then return json_build_object('ok', false, 'error', 'Jenis permohonan tak sah.'); end if;
  if char_length(nm) < 2 then return json_build_object('ok', false, 'error', 'Tulis nama dulu.'); end if;
  if left(ph, 1) = '0' then ph := '6' || ph; end if;
  if char_length(ph) < 10 or char_length(ph) > 13 then return json_build_object('ok', false, 'error', 'Nombor telefon tu macam tak lengkap.'); end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('ok', false, 'error', 'Emel tu macam tak betul.'); end if;
  if not coalesce(p_consent, false) then return json_build_object('ok', false, 'error', 'Tandakan persetujuan PDPA untuk teruskan.'); end if;
  if p_kind = 'vendor' and (char_length(trim(coalesce(p_business_type, ''))) < 2 or char_length(trim(coalesce(p_business_name, ''))) < 2) then
    return json_build_object('ok', false, 'error', 'Isi jenis dan nama perniagaan.');
  end if;

  perform pg_advisory_xact_lock(7001); -- one submission at a time, so numbers never clash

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

  insert into public.applications (kind, name, phone, email, business_type, business_name, social_url, maps_url, consent_pdpa)
    values ('vendor', left(nm, 80), ph, em, left(trim(p_business_type), 80), left(trim(p_business_name), 120), left(trim(coalesce(p_social, '')), 300), left(trim(coalesce(p_maps, '')), 300), true);
  return json_build_object('ok', true, 'kind', 'vendor');
end $$;

revoke all on function public.submit_application(text, text, text, text, text, text, text, text, boolean, text) from public;
revoke all on function public.application_status() from public;
grant execute on function public.submit_application(text, text, text, text, text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.application_status() to anon, authenticated;

-- OWNER STEP (run once in the Supabase SQL editor, with your own login email; never commit it):
--   insert into public.admins (user_id) select id from auth.users where email = '<your google email>';
