-- Papan skor Time Attack Mos Kart: pusingan terpantas harian, mingguan, bulanan (waktu Malaysia, UTC+8).
-- Hanya SATU baris setiap pemain setiap hari (masa terbaik hari itu); mingguan dan bulanan dikira daripada baris harian.
-- Klien tak boleh tulis terus: hanya melalui kart_submit_lap (SECURITY DEFINER) yang menyemak julat masa dan had kadar.
-- Tiada Pitis atau ganjaran bernilai dikaitkan dengan papan skor ini.
-- Had bawah 25 s: litar ~550 unit dan kelajuan maksimum 20 unit/s tanpa kuasa tambahan = ~27.5 s.

create table public.kart_laps (
  player_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  ms integer not null check (ms between 25000 and 300000),
  submitted_at timestamptz not null default now(),
  primary key (player_id, day)
);
create index kart_laps_day_ms on public.kart_laps (day, ms);
alter table public.kart_laps enable row level security;
revoke all on table public.kart_laps from public, anon, authenticated;

create or replace function public.kart_submit_lap(p_ms integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; n integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Papan skor dibuka untuk semua pada 12 Dis.'; end if;
  if p_ms is null or p_ms < 25000 or p_ms > 300000 then raise exception 'Masa tak sah.'; end if;
  insert into public.kart_laps as k (player_id, day, ms) values (uid, today, p_ms)
  on conflict (player_id, day) do update set ms = least(k.ms, excluded.ms), submitted_at = now()
    where k.submitted_at <= now() - interval '60 seconds';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Terlalu cepat. Tunggu seminit antara hantaran.'; end if;
end $$;
revoke all on function public.kart_submit_lap(integer) from public, anon;
grant execute on function public.kart_submit_lap(integer) to authenticated;

create or replace function public.kart_board(p_period text) returns table("position" bigint, player_no integer, title text, ms integer, mine boolean)
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; d0 date;
begin
  if auth.uid() is null then raise exception 'Sila log masuk dulu.'; end if;
  d0 := case p_period when 'day' then today when 'week' then date_trunc('week', today)::date when 'month' then date_trunc('month', today)::date end;
  if d0 is null then raise exception 'Tempoh tak sah.'; end if;
  return query
    select r.pos, pl.player_no, pl.title, r.best, r.player_id = auth.uid()
    from (select rank() over (order by b.best) pos, b.player_id, b.best
          from (select k.player_id, min(k.ms) best from public.kart_laps k where k.day >= d0 and k.day <= today group by k.player_id) b) r
    join public.players pl on pl.player_id = r.player_id
    where r.pos <= 10 or r.player_id = auth.uid()
    order by r.pos, pl.player_no;
end $$;
revoke all on function public.kart_board(text) from public, anon;
grant execute on function public.kart_board(text) to authenticated;
