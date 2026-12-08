-- Papan kedudukan mini game (Barista Specialty dan Fix Mobile): skor terbaik harian, mingguan, bulanan (waktu Malaysia, UTC+8).
-- Satu baris setiap pemain setiap game setiap hari (skor terbaik hari itu). Klien tak boleh tulis terus:
-- hanya melalui mini_submit_score (SECURITY DEFINER) yang menyemak julat skor dan had kadar.
-- Tiada Pitis atau ganjaran bernilai dikaitkan dengan papan ini. Skor dilaporkan klien dan tidak disahkan sepenuhnya,
-- jadi papan ini untuk keseronokan sahaja; julat dan had kadar hanya menghalang nilai mustahil.

create table public.mini_scores (
  player_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game in ('kopi', 'repair')),
  day date not null,
  score integer not null check (score between 1 and 1500),
  submitted_at timestamptz not null default now(),
  primary key (player_id, game, day)
);
create index mini_scores_game_day_score on public.mini_scores (game, day, score desc);
alter table public.mini_scores enable row level security;
revoke all on table public.mini_scores from public, anon, authenticated;

create or replace function public.mini_submit_score(p_game text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; n integer; mx integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Papan skor dibuka untuk semua pada 12 Dis.'; end if;
  mx := case p_game when 'kopi' then 1200 when 'repair' then 1000 else null end;
  if mx is null then raise exception 'Game tak sah.'; end if;
  if p_score is null or p_score < 1 or p_score > mx then raise exception 'Skor tak sah.'; end if;
  insert into public.mini_scores as m (player_id, game, day, score) values (uid, p_game, today, p_score)
  on conflict (player_id, game, day) do update set score = greatest(m.score, excluded.score), submitted_at = now()
    where m.submitted_at <= now() - interval '20 seconds';
  get diagnostics n = row_count;
  if n = 0 then raise exception 'Terlalu cepat. Tunggu sekejap antara hantaran.'; end if;
end $$;
revoke all on function public.mini_submit_score(text, integer) from public, anon;
grant execute on function public.mini_submit_score(text, integer) to authenticated;

create or replace function public.mini_board(p_game text, p_period text) returns table("position" bigint, player_no integer, title text, score integer, mine boolean)
language plpgsql stable security definer set search_path = '' as $$
declare today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; d0 date;
begin
  if auth.uid() is null then raise exception 'Sila log masuk dulu.'; end if;
  if p_game not in ('kopi', 'repair') then raise exception 'Game tak sah.'; end if;
  d0 := case p_period when 'day' then today when 'week' then date_trunc('week', today)::date when 'month' then date_trunc('month', today)::date end;
  if d0 is null then raise exception 'Tempoh tak sah.'; end if;
  return query
    select r.pos, pl.player_no, pl.title, r.best, r.player_id = auth.uid()
    from (select rank() over (order by b.best desc) pos, b.player_id, b.best
          from (select m.player_id, max(m.score) best from public.mini_scores m where m.game = p_game and m.day >= d0 and m.day <= today group by m.player_id) b) r
    join public.players pl on pl.player_id = r.player_id
    where r.pos <= 10 or r.player_id = auth.uid()
    order by r.pos, pl.player_no;
end $$;
revoke all on function public.mini_board(text, text) from public, anon;
grant execute on function public.mini_board(text, text) to authenticated;
