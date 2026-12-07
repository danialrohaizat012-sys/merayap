-- Pra-pelancaran: (1) masa lumba Time Attack mesti disokong oleh jam pelayan, (2) laporan ralat klien.

-- 1. Time Attack: klien panggil kart_start() semasa perlumbaan bermula. kart_submit_lap hanya terima masa yang tak lebih pendek
--    daripada masa sebenar yang telah berlalu pada jam pelayan sejak kart_start (dan larian itu dipakai sekali sahaja).
--    Ini tak menghalang penipuan sepenuhnya (masa dikira klien), tapi hantaran palsu kini perlu menunggu masa sebenar.
create table public.kart_runs (
  player_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz not null default now()
);
alter table public.kart_runs enable row level security;
revoke all on table public.kart_runs from public, anon, authenticated;

create or replace function public.kart_start() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Papan skor dibuka untuk semua pada 12 Dis.'; end if;
  insert into public.kart_runs as r (player_id, started_at) values (uid, now())
  on conflict (player_id) do update set started_at = now();
end $$;
revoke all on function public.kart_start() from public, anon;
grant execute on function public.kart_start() to authenticated;

create or replace function public.kart_submit_lap(p_ms integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; n integer; t0 timestamptz;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Papan skor dibuka untuk semua pada 12 Dis.'; end if;
  if p_ms is null or p_ms < 25000 or p_ms > 300000 then raise exception 'Masa tak sah.'; end if;
  select started_at into t0 from public.kart_runs where player_id = uid;
  if t0 is null or t0 < now() - interval '20 minutes' then raise exception 'Mulakan perlumbaan dulu.'; end if;
  if extract(epoch from (now() - t0)) * 1000 < p_ms - 1500 then raise exception 'Masa tak sepadan dengan perlumbaan.'; end if;
  delete from public.kart_runs where player_id = uid; -- one start covers one submission
  insert into public.kart_laps as k (player_id, day, ms) values (uid, today, p_ms)
  on conflict (player_id, day) do update set ms = least(k.ms, excluded.ms), submitted_at = now()
    where k.submitted_at <= now() - interval '60 seconds';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Terlalu cepat. Tunggu seminit antara hantaran.'; end if;
end $$;
revoke all on function public.kart_submit_lap(integer) from public, anon;
grant execute on function public.kart_submit_lap(integer) to authenticated;

-- 2. Laporan ralat klien (tiada data peribadi: mesej, halaman, versi, jenis peranti). Dedupe + had kadar supaya tak boleh banjir.
create table public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  fingerprint text not null,
  message text not null,
  source text,
  page text,
  ver text,
  ua text,
  hits integer not null default 1
);
create unique index client_errors_fp_day on public.client_errors (fingerprint, ((created_at at time zone 'UTC')::date));
alter table public.client_errors enable row level security;
revoke all on table public.client_errors from public, anon, authenticated;

create or replace function public.report_error(p_message text, p_source text default null, p_page text default null, p_ver text default null, p_ua text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare m text := left(coalesce(p_message, ''), 300); fp text; recent int;
begin
  if char_length(m) < 3 then return; end if;
  select count(*) into recent from public.client_errors where created_at > now() - interval '1 minute';
  if recent > 60 then return; end if;
  fp := md5(m || '|' || left(coalesce(p_source, ''), 120));
  insert into public.client_errors (fingerprint, message, source, page, ver, ua)
  values (fp, m, left(coalesce(p_source, ''), 200), left(coalesce(p_page, ''), 120), left(coalesce(p_ver, ''), 20), left(coalesce(p_ua, ''), 180))
  on conflict (fingerprint, ((created_at at time zone 'UTC')::date)) do update set hits = public.client_errors.hits + 1;
end $$;
revoke all on function public.report_error(text, text, text, text, text) from public;
grant execute on function public.report_error(text, text, text, text, text) to anon, authenticated;

-- Admin reads the top errors of the last 3 days (is_admin() guards it).
create or replace function public.admin_errors() returns table(last_seen timestamptz, hits integer, message text, source text, page text, ver text, ua text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'tidak dibenarkan'; end if;
  return query select max(e.created_at), sum(e.hits)::integer, e.message, e.source, max(e.page), max(e.ver), max(e.ua)
    from public.client_errors e where e.created_at > now() - interval '3 days' group by e.message, e.source order by sum(e.hits) desc limit 50;
end $$;
revoke all on function public.admin_errors() from public, anon;
grant execute on function public.admin_errors() to authenticated;
