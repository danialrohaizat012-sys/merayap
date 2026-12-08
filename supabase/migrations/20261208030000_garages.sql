-- Garaj Abe Din: pemain boleh lawat garaj pemain lain dan beri "suka".
-- Jadual dikunci (RLS hidup, tiada akses klien). Semua baca/tulis melalui fungsi SECURITY DEFINER di bawah yang menyemak dan membersihkan input.
-- Yang dikongsi hanya nama panggilan, jenis kereta dan warna/hiasan. Tiada id akaun, e-mel atau data peranti. Tiada nilai tunai di sini.

create table public.garages (
  player_id uuid primary key references auth.users(id) on delete cascade,
  gid uuid not null unique default gen_random_uuid(),
  nick text not null,
  cars jsonb not null default '[]'::jsonb,
  bays integer not null default 2 check (bays between 2 and 8),
  likes integer not null default 0,
  updated_at timestamptz not null default now()
);
create index garages_updated on public.garages (updated_at desc);
alter table public.garages enable row level security;
revoke all on table public.garages from public, anon, authenticated;

create table public.garage_likes (
  liker uuid not null references auth.users(id) on delete cascade,
  target uuid not null references public.garages(gid) on delete cascade,
  day date not null,
  primary key (liker, target, day)
);
alter table public.garage_likes enable row level security;
revoke all on table public.garage_likes from public, anon, authenticated;

create or replace function public.garage_publish(p_nick text, p_cars jsonb, p_bays integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); clean jsonb; nk text; n integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Garaj dibuka untuk semua pada 12 Dis.'; end if;
  if p_cars is null or jsonb_typeof(p_cars) <> 'array' or jsonb_array_length(p_cars) > 8 then raise exception 'Data garaj tak sah.'; end if;
  if p_bays is null or p_bays < 2 or p_bays > 8 then raise exception 'Data garaj tak sah.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
      't', left(coalesce(e->>'t', ''), 12),
      'c', case when (e->>'c') ~ '^#[0-9A-Fa-f]{6}$' then e->>'c' else '#F5F5F2' end,
      's', case when (e->>'s') ~ '^#[0-9A-Fa-f]{6}$' then e->>'s' else '' end,
      'n', case when (e->>'n') ~ '^#[0-9A-Fa-f]{6}$' then e->>'n' else '' end)), '[]'::jsonb)
    into clean from jsonb_array_elements(p_cars) e where coalesce(e->>'t', '') ~ '^[a-z0-9_]{2,12}$';
  nk := left(btrim(regexp_replace(coalesce(p_nick, ''), '[\u0000-\u001f<>&"''`]', '', 'g')), 14);
  if nk = '' then nk := 'Pemain'; end if;
  insert into public.garages as g (player_id, nick, cars, bays) values (uid, nk, clean, p_bays)
  on conflict (player_id) do update set nick = excluded.nick, cars = excluded.cars, bays = excluded.bays, updated_at = now()
    where g.updated_at <= now() - interval '8 seconds';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Terlalu cepat. Cuba sekejap lagi.'; end if;
end $$;
revoke all on function public.garage_publish(text, jsonb, integer) from public, anon;
grant execute on function public.garage_publish(text, jsonb, integer) to authenticated;

create or replace function public.garage_list() returns table(gid uuid, nick text, cars jsonb, bays integer, likes integer)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sila log masuk dulu.'; end if;
  return query
    select g.gid, g.nick, g.cars, g.bays, g.likes from public.garages g
    where g.player_id <> auth.uid() and g.updated_at > now() - interval '30 days' and jsonb_array_length(g.cars) > 0
    order by random() limit 15;
end $$;
revoke all on function public.garage_list() from public, anon;
grant execute on function public.garage_list() to authenticated;

-- satu "suka" setiap garaj setiap hari, paling banyak 5 sehari
create or replace function public.garage_like(p_gid uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; n integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not exists (select 1 from public.garages where gid = p_gid and player_id <> uid) then return false; end if;
  if (select count(*) from public.garage_likes where liker = uid and day = today) >= 5 then return false; end if;
  insert into public.garage_likes (liker, target, day) values (uid, p_gid, today) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return false; end if;
  update public.garages set likes = likes + 1 where gid = p_gid;
  return true;
end $$;
revoke all on function public.garage_like(uuid) from public, anon;
grant execute on function public.garage_like(uuid) to authenticated;
