-- Plat Kelantan: JPJ jual plat bersiri (D 1 ... D 999, DA 1 ... DZ 999, DAA 1 ... DZZ 999) pada harga tetap.
-- Pemilik boleh jual semula plat sendiri melalui bidaan di JPJ. Plat simpanan Pengasas (D 1, DBR 2001) dikunci.
-- Pitis tiada nilai tunai. Komisen JPJ 10% daripada harga jualan semula hilang (Pitis sink).

alter table public.plate_auctions add column if not exists seller_id uuid references auth.users(id) on delete set null;

create or replace function public.plate_price() returns integer language sql immutable set search_path = '' as $$ select 300 $$;
create or replace function public.plate_commission_pct() returns integer language sql immutable set search_path = '' as $$ select 10 $$;
revoke all on function public.plate_price(), public.plate_commission_pct() from public, anon;
grant execute on function public.plate_price(), public.plate_commission_pct() to authenticated;

-- the next plate JPJ would issue: first free number in the first series that has one (D, DA..DZ, DAA..DZZ), numbers 1..999
create or replace function public.plate_next() returns text
language plpgsql stable security definer set search_path = public as $$
declare s integer; pre text; n integer;
begin
  for s in 0..702 loop
    pre := case when s = 0 then 'D'
                when s <= 26 then 'D' || chr(64 + s)
                else 'D' || chr(65 + (s - 27) / 26) || chr(65 + (s - 27) % 26) end;
    select g into n from generate_series(1, 999) g
      where not exists (select 1 from public.plates p where p.plate = pre || g)
        and not exists (select 1 from public.plate_auctions a where a.plate = pre || g and a.status = 'open')
      order by g limit 1;
    if n is not null then return pre || n; end if;
  end loop;
  return null;
end $$;
revoke all on function public.plate_next() from public, anon, authenticated;

create or replace function public.plate_buy() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; p text; bal integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Plat dibuka untuk semua pada 12 Dis.'; end if;
  select player_no into pno from public.players where player_id = uid;
  if pno is null then raise exception 'Simpan progres dengan Google dulu untuk membeli plat.'; end if;
  perform pg_advisory_xact_lock(7001); -- one issuer at a time so two players never get the same plate
  perform public.plate_finalize();
  if (select count(*) from public.plates where owner_id = uid) >= 5 then raise exception 'Kau boleh simpan maksimum 5 plat. Jual satu dulu.'; end if;
  if public.plate_available(uid) < public.plate_price() then raise exception 'Pitis tak cukup. Harga plat % Pitis.', public.plate_price(); end if;
  p := public.plate_next();
  if p is null then raise exception 'Plat habis dijual.'; end if;
  update public.player_progress set kupang = kupang - public.plate_price(), updated_at = now() where player_id = uid and city = 'kb' returning kupang into bal;
  insert into public.plates (plate, owner_id, owner_no, sold_price) values (p, uid, pno, public.plate_price());
  return jsonb_build_object('plate', p, 'price', public.plate_price(), 'kupang', coalesce(bal, 0));
end $$;

-- owner puts a plate up for auction (24 h, last-minute bids extend by 1 min)
create or replace function public.plate_sell(p_plate text, p_start integer) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); p text := upper(regexp_replace(coalesce(p_plate, ''), '[^A-Za-z0-9]', '', 'g')); aid uuid; pl public.plates;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Bidaan dibuka untuk semua pada 12 Dis.'; end if;
  perform public.plate_finalize();
  select * into pl from public.plates where plate = p for update;
  if not found or pl.owner_id is distinct from uid then raise exception 'Plat ini bukan milik kau, atau dikunci.'; end if;
  if exists (select 1 from public.plate_auctions where plate = p and (status = 'open' or (status = 'sold' and not settled))) then raise exception 'Plat ini sedang dalam bidaan.'; end if;
  if p_start is null or p_start < 10 or p_start > 1000000 then raise exception 'Harga mula mesti antara 10 dan 1,000,000 Pitis.'; end if;
  if (select count(*) from public.plate_auctions where status = 'open' and seller_id = uid) >= 3 then raise exception 'Maksimum 3 bidaan jualan serentak.'; end if;
  insert into public.plate_auctions (plate, opened_by, seller_id, current_bid, current_bidder, current_bidder_no, ends_at, bids)
    values (p, uid, uid, p_start, null, null, now() + interval '24 hours', 0) returning id into aid;
  return aid;
end $$;

create or replace function public.plate_cancel(p_auction uuid) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  update public.plate_auctions set status = 'unsold' where id = p_auction and seller_id = uid and status = 'open' and current_bidder is null and ends_at > now();
  if not found then raise exception 'Bidaan tak boleh dibatalkan (dah ada penawar, atau dah tamat).'; end if;
end $$;

-- finalize: legacy auctions of unowned plates still hand the plate over; seller auctions transfer at claim (when the winner pays)
create or replace function public.plate_finalize() returns void
language plpgsql security definer set search_path = public as $$
declare a public.plate_auctions;
begin
  for a in select * from public.plate_auctions where status = 'open' and ends_at <= now() for update skip locked loop
    if a.current_bidder is null then
      update public.plate_auctions set status = 'unsold' where id = a.id;
    else
      update public.plate_auctions set status = 'sold' where id = a.id;
      if a.seller_id is null then
        insert into public.plates (plate, owner_id, owner_no, sold_price) values (a.plate, a.current_bidder, a.current_bidder_no, a.current_bid) on conflict (plate) do nothing;
      end if;
    end if;
  end loop;
  -- a win nobody claimed within 24 h lapses: the plate stays with the seller and the winner's Pitis are released
  update public.plate_auctions set settled = true where status = 'sold' and not settled and seller_id is not null and ends_at < now() - interval '24 hours';
end $$;
revoke all on function public.plate_finalize() from public, anon, authenticated;

create or replace function public.plate_claim(p_auction uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a public.plate_auctions; bal integer; fee integer; pl public.plates;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  select * into a from public.plate_auctions where id = p_auction for update;
  if not found or a.status <> 'sold' or a.current_bidder is distinct from uid then raise exception 'Tiada plat untuk dituntut.'; end if;
  if a.settled then raise exception 'Plat ini dah dituntut atau tamat tempoh.'; end if;
  if a.seller_id is not null then
    select * into pl from public.plates where plate = a.plate for update;
    if pl.owner_id is distinct from a.seller_id then update public.plate_auctions set settled = true where id = a.id; raise exception 'Plat ini tak lagi milik penjual.'; end if;
    if (select count(*) from public.plates where owner_id = uid) >= 5 then raise exception 'Kau dah ada 5 plat. Jual satu dulu.'; end if;
    fee := ceil(a.current_bid * public.plate_commission_pct() / 100.0)::integer;
    update public.player_progress set kupang = kupang + (a.current_bid - fee), updated_at = now() where player_id = a.seller_id and city = 'kb';
    update public.plates set owner_id = uid, owner_no = a.current_bidder_no, sold_price = a.current_bid where plate = a.plate;
  end if;
  update public.player_progress set kupang = greatest(0, kupang - a.current_bid), updated_at = now() where player_id = uid and city = 'kb' returning kupang into bal;
  update public.plate_auctions set settled = true where id = a.id;
  return jsonb_build_object('plate', a.plate, 'price', a.current_bid, 'kupang', coalesce(bal, 0));
end $$;

create or replace function public.plate_bid(p_auction uuid, p_amount integer) returns void
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; a public.plate_auctions; minnext integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Bidaan dibuka untuk semua pada 12 Dis.'; end if;
  select player_no into pno from public.players where player_id = uid;
  if pno is null then raise exception 'Simpan progres dengan Google dulu untuk menyertai bidaan.'; end if;
  perform public.plate_finalize();
  select * into a from public.plate_auctions where id = p_auction for update;
  if not found or a.status <> 'open' then raise exception 'Bidaan ini dah tamat.'; end if;
  if a.seller_id = uid then raise exception 'Kau tak boleh bida plat sendiri.'; end if;
  if a.current_bidder = uid then raise exception 'Kau dah mendahului bidaan ini.'; end if;
  minnext := case when a.current_bidder is null then a.current_bid else a.current_bid + greatest(5, ceil(a.current_bid * .05)::integer) end;
  if p_amount is null or p_amount < minnext then raise exception 'Bida sekurang-kurangnya % Pitis.', minnext; end if;
  if p_amount > 1000000 then raise exception 'Harga terlalu tinggi.'; end if;
  if (select count(*) from public.plate_auctions where status = 'open' and current_bidder = uid) >= 3 then raise exception 'Kau dah mendahului 3 bidaan. Tunggu satu tamat dulu.'; end if;
  if (select count(*) from public.plates where owner_id = uid) >= 5 then raise exception 'Kau dah ada 5 plat. Jual satu dulu.'; end if;
  if public.plate_available(uid) < p_amount then raise exception 'Pitis tak cukup.'; end if;
  update public.plate_auctions set current_bid = p_amount, current_bidder = uid, current_bidder_no = pno, bids = bids + 1,
         ends_at = case when ends_at - now() < interval '60 seconds' then now() + interval '60 seconds' else ends_at end
   where id = a.id;
  insert into public.plate_bids (auction_id, bidder, bidder_no, amount) values (a.id, uid, pno, p_amount);
end $$;

create or replace function public.plate_state() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; res jsonb;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  select player_no into pno from public.players where player_id = uid;
  select jsonb_build_object(
    'now', now(), 'pno', pno,
    'price', public.plate_price(), 'next', public.plate_next(), 'fee_pct', public.plate_commission_pct(),
    'open', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plate', plate, 'bid', current_bid, 'bidder_no', current_bidder_no, 'mine', current_bidder = uid, 'seller', seller_id = uid, 'bids', bids, 'ends_at', ends_at) order by ends_at)
                      from public.plate_auctions where status = 'open'), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(plate order by plate) from public.plates where owner_id = uid or (pno is not null and reserved_for_no = pno)), '[]'::jsonb),
    'locked', coalesce((select jsonb_agg(plate order by plate) from public.plates where pno is not null and reserved_for_no = pno), '[]'::jsonb),
    'won', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plate', plate, 'price', current_bid)) from public.plate_auctions where status = 'sold' and not settled and current_bidder = uid), '[]'::jsonb),
    'available', public.plate_available(uid)
  ) into res;
  return res;
end $$;

-- the old "open an auction on any unowned plate" is replaced by JPJ issuing plates in sequence
drop function if exists public.plate_start(text, integer);
revoke all on function public.plate_buy(), public.plate_sell(text, integer), public.plate_cancel(uuid), public.plate_state(), public.plate_bid(uuid, integer), public.plate_claim(uuid) from public, anon;
grant execute on function public.plate_buy(), public.plate_sell(text, integer), public.plate_cancel(uuid), public.plate_state(), public.plate_bid(uuid, integer), public.plate_claim(uuid) to authenticated;
