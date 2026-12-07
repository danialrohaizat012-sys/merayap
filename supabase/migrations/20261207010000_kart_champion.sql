-- Kereta langka Abe Din: syarat beli = pernah jadi juara papan Time Attack BULANAN (tempat no. 1) untuk satu bulan kalendar penuh (waktu Malaysia).
-- Dikira terus daripada kart_laps: tiada jadual baru, tiada klien yang boleh menulis. Seri: masa terbaik yang dihantar dahulu menang.
-- Pitis tiada nilai tunai; ini hanya membuka hak membeli sebuah kereta dalam game.
create or replace function public.kart_champion() returns table(champion boolean, wins integer, month_rank integer, month_ms integer)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := (now() at time zone 'Asia/Kuala_Lumpur')::date; m0 date := date_trunc('month', (now() at time zone 'Asia/Kuala_Lumpur'))::date;
        w integer; rk integer; best integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  select count(*) into w from (
    select distinct on (mth) mth, player_id from (
      select date_trunc('month', k.day)::date mth, k.player_id, min(k.ms) b, min(k.submitted_at) first_at
      from public.kart_laps k where k.day < m0 group by 1, 2) t
    order by mth, b, first_at) z where z.player_id = uid;
  select r.pos, r.b into rk, best from (
    select rank() over (order by x.b) pos, x.player_id, x.b
    from (select k.player_id, min(k.ms) b from public.kart_laps k where k.day >= m0 and k.day <= today group by k.player_id) x) r
  where r.player_id = uid;
  return query select w > 0, w, rk, best;
end $$;
revoke all on function public.kart_champion() from public, anon;
grant execute on function public.kart_champion() to authenticated;
