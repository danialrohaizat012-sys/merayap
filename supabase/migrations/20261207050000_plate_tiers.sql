-- Harga plat ikut kependekan: makin sedikit huruf dan nombor, makin mahal. Termurah: 3 huruf + 3 nombor (contoh DAB 123).
-- Semua plat bermula dengan D (Kelantan, seluruh daerah). "Huruf" termasuk D. Nombor tanpa sifar di depan: 1 nombor = 1-9, 2 = 10-99, 3 = 100-999.
-- JPJ keluarkan plat mengikut turutan dalam setiap peringkat (tier): D 2, D 3 ...; DA 1, DA 2 ...; DAA 100, DAA 101 ...
-- Harga = 100 x faktor huruf (1 huruf 6, 2 huruf 3, 3 huruf 1) x faktor nombor (1 nombor 5, 2 nombor 2, 3 nombor 1).

drop function if exists public.plate_buy();
drop function if exists public.plate_price();
drop function if exists public.plate_next();

create or replace function public.plate_price(p_letters integer, p_digits integer) returns integer
language sql immutable set search_path = '' as $$
  select 100 * (case p_letters when 1 then 6 when 2 then 3 else 1 end) * (case p_digits when 1 then 5 when 2 then 2 else 1 end)
$$;
revoke all on function public.plate_price(integer, integer) from public, anon;
grant execute on function public.plate_price(integer, integer) to authenticated;

create or replace function public.plate_next(p_letters integer, p_digits integer) returns text
language plpgsql stable security definer set search_path = public as $$
declare lo integer := case p_digits when 1 then 1 when 2 then 10 else 100 end; hi integer := case p_digits when 1 then 9 when 2 then 99 else 999 end;
        pre text; n integer; i integer; j integer;
begin
  if p_letters not between 1 and 3 or p_digits not between 1 and 3 then return null; end if;
  for i in 0..(case when p_letters = 1 then 0 else 25 end) loop
    for j in 0..(case when p_letters = 3 then 25 else 0 end) loop
      pre := 'D' || case when p_letters >= 2 then chr(65 + i) else '' end || case when p_letters = 3 then chr(65 + j) else '' end;
      select g into n from generate_series(lo, hi) g
        where not exists (select 1 from public.plates p where p.plate = pre || g)
          and not exists (select 1 from public.plate_auctions a where a.plate = pre || g and a.status = 'open')
        order by g limit 1;
      if n is not null then return pre || n; end if;
    end loop;
  end loop;
  return null;
end $$;
revoke all on function public.plate_next(integer, integer) from public, anon, authenticated;

create or replace function public.plate_buy(p_letters integer, p_digits integer) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; p text; bal integer; price integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Plat dibuka untuk semua pada 12 Dis.'; end if;
  if p_letters is null or p_digits is null or p_letters not between 1 and 3 or p_digits not between 1 and 3 then raise exception 'Pilihan plat tak sah.'; end if;
  select player_no into pno from public.players where player_id = uid;
  if pno is null then raise exception 'Simpan progres dengan Google dulu untuk membeli plat.'; end if;
  perform pg_advisory_xact_lock(7001);
  perform public.plate_finalize();
  price := public.plate_price(p_letters, p_digits);
  if (select count(*) from public.plates where owner_id = uid) >= 5 then raise exception 'Kau boleh simpan maksimum 5 plat. Jual satu dulu.'; end if;
  if public.plate_available(uid) < price then raise exception 'Pitis tak cukup. Harga plat ini % Pitis.', price; end if;
  p := public.plate_next(p_letters, p_digits);
  if p is null then raise exception 'Plat jenis ini dah habis dijual.'; end if;
  update public.player_progress set kupang = greatest(0, kupang - price), updated_at = now() where player_id = uid and city = 'kb' returning kupang into bal;
  insert into public.plates (plate, owner_id, owner_no, sold_price) values (p, uid, pno, price);
  return jsonb_build_object('plate', p, 'price', price, 'kupang', coalesce(bal, 0));
end $$;
revoke all on function public.plate_buy(integer, integer) from public, anon;
grant execute on function public.plate_buy(integer, integer) to authenticated;

create or replace function public.plate_state() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; res jsonb; tiers jsonb := '[]'::jsonb; l integer; d integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  select player_no into pno from public.players where player_id = uid;
  for l in 1..3 loop for d in 1..3 loop
    tiers := tiers || jsonb_build_array(jsonb_build_object('l', l, 'n', d, 'price', public.plate_price(l, d), 'next', public.plate_next(l, d)));
  end loop; end loop;
  select jsonb_build_object(
    'now', now(), 'pno', pno, 'tiers', tiers, 'fee_pct', public.plate_commission_pct(),
    'open', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plate', plate, 'bid', current_bid, 'bidder_no', current_bidder_no, 'mine', current_bidder = uid, 'seller', seller_id = uid, 'bids', bids, 'ends_at', ends_at) order by ends_at)
                      from public.plate_auctions where status = 'open'), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(plate order by plate) from public.plates where owner_id = uid or (pno is not null and reserved_for_no = pno)), '[]'::jsonb),
    'locked', coalesce((select jsonb_agg(plate order by plate) from public.plates where pno is not null and reserved_for_no = pno), '[]'::jsonb),
    'won', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plate', plate, 'price', current_bid)) from public.plate_auctions where status = 'sold' and not settled and current_bidder = uid), '[]'::jsonb),
    'available', public.plate_available(uid)
  ) into res;
  return res;
end $$;
revoke all on function public.plate_state() from public, anon;
grant execute on function public.plate_state() to authenticated;
