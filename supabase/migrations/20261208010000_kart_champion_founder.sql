-- Pengasas (the founder account) may buy the rare Formula Langka at Abe Din without the monthly Time Attack title: it only needs the Pitis price.
-- Still checked on the server (players.title), so a client cannot claim it. Pitis have no cash value.
create or replace function public.kart_champion() returns table(champion boolean, wins integer, month_rank integer, month_ms integer)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; m0 date := date_trunc('month', (now() at time zone 'Asia/Kuala_Lumpur'))::date;
        w integer; rk integer; best integer; founder boolean;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  select exists (select 1 from public.players where player_id = uid and title = 'Pengasas') into founder;
  select count(*) into w from (
    select distinct on (mth) mth, player_id from (
      select date_trunc('month', k.day)::date mth, k.player_id, min(k.ms) b, min(k.submitted_at) first_at
      from public.kart_laps k where k.day < m0 group by 1, 2) t
    order by mth, b, first_at) z where z.player_id = uid;
  select r.pos, r.b into rk, best from (
    select rank() over (order by x.b) pos, x.player_id, x.b
    from (select k.player_id, min(k.ms) b from public.kart_laps k where k.day >= m0 and k.day <= today group by k.player_id) x) r
  where r.player_id = uid;
  return query select (w > 0 or founder), w, rk, best;
end $$;
revoke all on function public.kart_champion() from public, anon;
grant execute on function public.kart_champion() to authenticated;
