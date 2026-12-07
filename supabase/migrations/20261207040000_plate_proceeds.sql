-- Hasil jualan plat tak dikreditkan terus ke player_progress.kupang (klien menulis semula baki, jadi kredit pelayan boleh hilang).
-- Sebaliknya penjual "kutip" hasil melalui plate_collect(); klien menambah ke bakinya sendiri.
alter table public.plate_auctions add column if not exists seller_paid boolean not null default false;

create or replace function public.plate_claim(p_auction uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a public.plate_auctions; bal integer; pl public.plates;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  select * into a from public.plate_auctions where id = p_auction for update;
  if not found or a.status <> 'sold' or a.current_bidder is distinct from uid then raise exception 'Tiada plat untuk dituntut.'; end if;
  if a.settled then raise exception 'Plat ini dah dituntut atau tamat tempoh.'; end if;
  if a.seller_id is not null then
    select * into pl from public.plates where plate = a.plate for update;
    if pl.owner_id is distinct from a.seller_id then update public.plate_auctions set settled = true, seller_paid = true where id = a.id; raise exception 'Plat ini tak lagi milik penjual.'; end if;
    if (select count(*) from public.plates where owner_id = uid) >= 5 then raise exception 'Kau dah ada 5 plat. Jual satu dulu.'; end if;
    update public.plates set owner_id = uid, owner_no = a.current_bidder_no, sold_price = a.current_bid where plate = a.plate;
  else
    update public.plate_auctions set seller_paid = true where id = a.id;
  end if;
  update public.player_progress set kupang = greatest(0, kupang - a.current_bid), updated_at = now() where player_id = uid and city = 'kb' returning kupang into bal;
  update public.plate_auctions set settled = true where id = a.id;
  return jsonb_build_object('plate', a.plate, 'price', a.current_bid, 'kupang', coalesce(bal, 0));
end $$;

-- sold and paid by the winner: the seller collects price minus the JPJ commission, once
create or replace function public.plate_collect() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); total integer := 0; r record; fee integer; n integer := 0;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  for r in select * from public.plate_auctions where seller_id = uid and status = 'sold' and settled and not seller_paid and ends_at > now() - interval '30 days' for update loop
    -- a lapsed (unclaimed) win never changed hands: the plate is still the seller's and there is nothing to collect
    if exists (select 1 from public.plates where plate = r.plate and owner_id = r.current_bidder) then
      fee := ceil(r.current_bid * public.plate_commission_pct() / 100.0)::integer;
      total := total + (r.current_bid - fee); n := n + 1;
    end if;
    update public.plate_auctions set seller_paid = true where id = r.id;
  end loop;
  return jsonb_build_object('pitis', total, 'sales', n);
end $$;
revoke all on function public.plate_collect() from public, anon;
grant execute on function public.plate_collect() to authenticated;
