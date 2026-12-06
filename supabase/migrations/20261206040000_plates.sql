-- Nombor plat: bidaan masa nyata di JPJ Kota Bharu. Pitis sahaja (tiada nilai tunai, tiada laluan tukar ke duit/baucar).
-- Semua perubahan melalui fungsi SECURITY DEFINER di bawah; klien hanya boleh membaca (RLS) dan memanggil fungsi.
-- Pitis ditolak daripada pemenang sahaja apabila dia "menuntut" plat (plate_claim). Yang kalah tak pernah ditolak apa-apa.

create table public.plates (
  plate text primary key check (plate ~ '^[A-Z]{1,3}[0-9]{1,4}$'),     -- disimpan tanpa ruang, contoh D1, DBR2001
  owner_id uuid references auth.users(id) on delete set null,
  owner_no integer,                                                       -- nombor pemain, untuk paparan
  reserved_for_no integer,                                                -- plat simpanan untuk nombor pemain ini (1 = Pengasas), tak dilelong
  sold_price integer,
  created_at timestamptz not null default now()
);

create table public.plate_auctions (
  id uuid primary key default gen_random_uuid(),
  plate text not null check (plate ~ '^[A-Z]{1,3}[0-9]{1,4}$'),
  opened_by uuid not null references auth.users(id) on delete cascade,
  current_bid integer not null check (current_bid > 0),
  current_bidder uuid references auth.users(id) on delete set null,
  current_bidder_no integer,
  bids integer not null default 1,
  ends_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'sold', 'unsold')),
  settled boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index plate_one_open_auction on public.plate_auctions (plate) where status = 'open';
create index plate_auctions_open on public.plate_auctions (status, ends_at);

create table public.plate_bids (
  id bigint generated always as identity primary key,
  auction_id uuid not null references public.plate_auctions(id) on delete cascade,
  bidder uuid references auth.users(id) on delete set null,
  bidder_no integer,
  amount integer not null,
  created_at timestamptz not null default now()
);

alter table public.plates enable row level security;
alter table public.plate_auctions enable row level security;
alter table public.plate_bids enable row level security;
create policy "plates readable" on public.plates for select to authenticated using (true);
create policy "auctions readable" on public.plate_auctions for select to authenticated using (true);
create policy "bids readable" on public.plate_bids for select to authenticated using (true);
revoke insert, update, delete, truncate on public.plates, public.plate_auctions, public.plate_bids from anon, authenticated;
revoke select on public.plates, public.plate_auctions, public.plate_bids from anon;

-- plat simpanan Pengasas
insert into public.plates (plate, reserved_for_no) values ('D1', 1), ('DBR2001', 1);

-- Pitis yang boleh digunakan = baki segerak tolak bidaan yang sedang mendahului
create or replace function public.plate_available(uid uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce((select kupang from public.player_progress where player_id = uid and city = 'kb'), 0)
       - coalesce((select sum(current_bid) from public.plate_auctions where status = 'open' and current_bidder = uid), 0)
       - coalesce((select sum(current_bid) from public.plate_auctions where status = 'sold' and not settled and current_bidder = uid), 0)
$$;
revoke all on function public.plate_available(uuid) from public, anon, authenticated;

-- tutup bidaan yang dah tamat (dipanggil oleh setiap fungsi di bawah)
create or replace function public.plate_finalize() returns void
language plpgsql security definer set search_path = public as $$
declare a public.plate_auctions;
begin
  for a in select * from public.plate_auctions where status = 'open' and ends_at <= now() for update skip locked loop
    if a.current_bidder is null then
      update public.plate_auctions set status = 'unsold' where id = a.id;
    else
      update public.plate_auctions set status = 'sold' where id = a.id;
      insert into public.plates (plate, owner_id, owner_no, sold_price) values (a.plate, a.current_bidder, a.current_bidder_no, a.current_bid)
        on conflict (plate) do nothing;
    end if;
  end loop;
end $$;
revoke all on function public.plate_finalize() from public, anon, authenticated;

-- harga mula minimum: makin pendek nombor, makin mahal
create or replace function public.plate_floor(p text) returns integer
language sql immutable set search_path = public as $$
  select case length(regexp_replace(p, '[A-Z]', '', 'g')) when 1 then 500 when 2 then 200 when 3 then 100 else 50 end
$$;

-- keadaan semasa untuk skrin JPJ: bidaan terbuka, plat saya, kemenangan yang belum dituntut
create or replace function public.plate_state() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; res jsonb;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  select player_no into pno from public.players where player_id = uid;
  select jsonb_build_object(
    'now', now(),
    'pno', pno,
    'open', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plate', plate, 'bid', current_bid, 'bidder_no', current_bidder_no, 'mine', current_bidder = uid, 'bids', bids, 'ends_at', ends_at) order by ends_at)
                      from public.plate_auctions where status = 'open'), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(plate order by plate) from public.plates where owner_id = uid or (pno is not null and reserved_for_no = pno)), '[]'::jsonb),
    'won', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'plate', plate, 'price', current_bid)) from public.plate_auctions where status = 'sold' and not settled and current_bidder = uid), '[]'::jsonb),
    'available', public.plate_available(uid)
  ) into res;
  return res;
end $$;

create or replace function public.plate_start(p_plate text, p_start integer) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); pno integer; p text := upper(regexp_replace(coalesce(p_plate, ''), '[^A-Za-z0-9]', '', 'g')); aid uuid;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if not public.can_play(uid) then raise exception 'Bidaan dibuka untuk semua pada 12 Dis.'; end if;
  select player_no into pno from public.players where player_id = uid;
  if pno is null then raise exception 'Simpan progres dengan Google dulu untuk menyertai bidaan.'; end if;
  if p !~ '^[A-Z]{1,3}[0-9]{1,4}$' then raise exception 'Format plat tak sah. Contoh: DBR 2001 (1 hingga 3 huruf, 1 hingga 4 nombor).'; end if;
  perform public.plate_finalize();
  if exists (select 1 from public.plates where plate = p) then raise exception 'Plat ini dah ada pemilik.'; end if;
  if exists (select 1 from public.plate_auctions where plate = p and status = 'open') then raise exception 'Plat ini sedang dibida.'; end if;
  if p_start is null or p_start < public.plate_floor(p) then raise exception 'Harga mula minimum untuk plat ini ialah % Pitis.', public.plate_floor(p); end if;
  if p_start > 1000000 then raise exception 'Harga terlalu tinggi.'; end if;
  if (select count(*) from public.plate_auctions where status = 'open' and current_bidder = uid) >= 3 then raise exception 'Kau dah mendahului 3 bidaan. Tunggu satu tamat dulu.'; end if;
  if public.plate_available(uid) < p_start then raise exception 'Pitis tak cukup.'; end if;
  insert into public.plate_auctions (plate, opened_by, current_bid, current_bidder, current_bidder_no, ends_at)
    values (p, uid, p_start, uid, pno, now() + interval '10 minutes') returning id into aid;
  insert into public.plate_bids (auction_id, bidder, bidder_no, amount) values (aid, uid, pno, p_start);
  return aid;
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
  if a.current_bidder = uid then raise exception 'Kau dah mendahului bidaan ini.'; end if;
  minnext := a.current_bid + greatest(5, ceil(a.current_bid * .05)::integer);
  if p_amount is null or p_amount < minnext then raise exception 'Bida sekurang-kurangnya % Pitis.', minnext; end if;
  if p_amount > 1000000 then raise exception 'Harga terlalu tinggi.'; end if;
  if (select count(*) from public.plate_auctions where status = 'open' and current_bidder = uid) >= 3 then raise exception 'Kau dah mendahului 3 bidaan. Tunggu satu tamat dulu.'; end if;
  if public.plate_available(uid) < p_amount then raise exception 'Pitis tak cukup.'; end if;
  update public.plate_auctions set current_bid = p_amount, current_bidder = uid, current_bidder_no = pno, bids = bids + 1,
         ends_at = case when ends_at - now() < interval '60 seconds' then now() + interval '60 seconds' else ends_at end  -- bidaan saat akhir memanjangkan masa
   where id = a.id;
  insert into public.plate_bids (auction_id, bidder, bidder_no, amount) values (a.id, uid, pno, p_amount);
end $$;

-- pemenang menuntut plat: tolak Pitis sekali sahaja
create or replace function public.plate_claim(p_auction uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a public.plate_auctions; bal integer;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  perform public.plate_finalize();
  select * into a from public.plate_auctions where id = p_auction for update;
  if not found or a.status <> 'sold' or a.current_bidder is distinct from uid then raise exception 'Tiada plat untuk dituntut.'; end if;
  if a.settled then raise exception 'Plat ini dah dituntut.'; end if;
  update public.player_progress set kupang = greatest(0, kupang - a.current_bid), updated_at = now() where player_id = uid and city = 'kb' returning kupang into bal;
  update public.plate_auctions set settled = true where id = a.id;
  return jsonb_build_object('plate', a.plate, 'price', a.current_bid, 'kupang', coalesce(bal, 0));
end $$;

revoke all on function public.plate_state(), public.plate_start(text, integer), public.plate_bid(uuid, integer), public.plate_claim(uuid) from public, anon;
grant execute on function public.plate_state(), public.plate_start(text, integer), public.plate_bid(uuid, integer), public.plate_claim(uuid) to authenticated;
revoke all on function public.plate_floor(text) from public, anon;
grant execute on function public.plate_floor(text) to authenticated;

-- masa nyata untuk skrin bidaan
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.plate_auctions;
  end if;
end $$;
