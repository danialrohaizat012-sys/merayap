-- MerayapKB · initial schema
-- Principle: anything with real-world value (Cop Emas, vouchers, card scans) is written ONLY by Edge Functions
-- running with the service role. Clients can read their own rows and write cosmetic progress.

create extension if not exists pgcrypto;

-- ---------- reference data ----------
create table public.vendors (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null,                         -- makan, kafe, repair, aktiviti, kereta, kem, servis, kedai
  pricing_model text not null default 'bulanan' check (pricing_model in ('bulanan','komisen','baucar')),
  whatsapp text,
  connect_card_url text,
  bina_menu_url text,
  status text not null default 'calon' check (status in ('calon','perintis','aktif','tamat')),
  created_at timestamptz not null default now()
);

create table public.places (
  id text primary key,                            -- e.g. 'kb-kst-ikan-bakar'
  city text not null default 'kb',
  kind text not null check (kind in ('vendor','landmark','arrival','event','construction')),
  name text not null,
  vendor_id uuid references public.vendors(id) on delete set null,
  lat double precision,                           -- real entrance coordinates, confirmed with the vendor
  lng double precision,
  game_x real,                                    -- position in the compressed game map
  game_z real,
  status text not null default 'live' check (status in ('live','dalam_pembinaan','tutup')),
  created_at timestamptz not null default now()
);

-- staff of a vendor who may use the Merayap Connect scanner app
create table public.vendor_members (
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'staf' check (role in ('pemilik','staf')),
  primary key (vendor_id, user_id)
);

-- ---------- player data ----------
create table public.player_progress (
  player_id uuid not null references auth.users(id) on delete cascade,
  city text not null default 'kb',
  kupang integer not null default 0 check (kupang >= 0),
  stamps text[] not null default '{}',            -- cosmetic, client-reported
  watak text check (watak in ('perantau','pelancong')),
  arrival text,
  mission integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (player_id, city)
);

-- verified stamps (real-world visits). Inserted by Edge Functions only.
create table public.stamps (
  id bigint generated always as identity primary key,
  player_id uuid not null references auth.users(id) on delete cascade,
  place_id text not null references public.places(id) on delete cascade,
  kind text not null check (kind in ('biasa','emas')),
  source text not null check (source in ('qr','card')),
  planned_before boolean,                         -- "Dah rancang nak datang sebelum jumpa dalam game?"
  created_at timestamptz not null default now(),
  unique (player_id, place_id, kind)
);

-- per-place secret used to sign the rotating counter QR (service role only)
create table public.qr_secrets (
  place_id text primary key references public.places(id) on delete cascade,
  secret text not null default encode(gen_random_bytes(32), 'hex')
);

-- physical Kad Edisi Merayap (Connect Card)
create table public.cards (
  id uuid primary key default gen_random_uuid(),
  serial text unique not null,                    -- printed number, e.g. 'PERINTIS-0042'
  edition text not null check (edition in ('perintis','wau_hologram','emas_senja','siri_jajahan')),
  chip_hash text unique,                          -- hash of the NFC/QR payload, never the raw value
  player_id uuid references auth.users(id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);

-- vendor offers and the codes players earn in the game
create table public.vouchers (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.vendors(id) on delete cascade,
  title text not null,
  terms text,
  valid_days integer not null default 14,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.voucher_claims (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.vouchers(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  code text unique not null,
  status text not null default 'issued' check (status in ('issued','redeemed','expired')),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users(id)
);

-- "Beritahu saya bila dibuka" on places that are under construction
create table public.interest_taps (
  place_id text not null references public.places(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (place_id, player_id)
);

-- beta tester sign-ups from merayap.my (write-only for the public)
create table public.beta_signups (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 2 and 80),
  whatsapp text not null check (char_length(whatsapp) between 9 and 20),
  segment text not null check (segment in ('tempatan','perantau','luar')),
  phone_model text,
  consent_pdpa boolean not null check (consent_pdpa),
  created_at timestamptz not null default now()
);

-- lightweight product analytics (D1/D7, vendor funnel)
create table public.analytics_events (
  id bigint generated always as identity primary key,
  player_id uuid references auth.users(id) on delete set null,
  name text not null,
  props jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ---------- row level security ----------
alter table public.vendors enable row level security;
alter table public.places enable row level security;
alter table public.vendor_members enable row level security;
alter table public.player_progress enable row level security;
alter table public.stamps enable row level security;
alter table public.qr_secrets enable row level security;
alter table public.cards enable row level security;
alter table public.vouchers enable row level security;
alter table public.voucher_claims enable row level security;
alter table public.interest_taps enable row level security;
alter table public.beta_signups enable row level security;
alter table public.analytics_events enable row level security;

create policy "vendors are public" on public.vendors for select using (true);
create policy "places are public" on public.places for select using (true);
create policy "active vouchers are public" on public.vouchers for select using (active);

create policy "members see own membership" on public.vendor_members for select using (user_id = auth.uid());

create policy "read own progress" on public.player_progress for select using (player_id = auth.uid());
create policy "insert own progress" on public.player_progress for insert with check (player_id = auth.uid());
create policy "update own progress" on public.player_progress for update using (player_id = auth.uid()) with check (player_id = auth.uid());

create policy "read own stamps" on public.stamps for select using (player_id = auth.uid());
create policy "read own cards" on public.cards for select using (player_id = auth.uid());
create policy "read own voucher claims" on public.voucher_claims for select using (player_id = auth.uid());
create policy "vendor staff read their claims" on public.voucher_claims for select using (
  exists (select 1 from public.vouchers v join public.vendor_members m on m.vendor_id = v.vendor_id
          where v.id = voucher_claims.voucher_id and m.user_id = auth.uid()));

create policy "tap interest once" on public.interest_taps for insert with check (player_id = auth.uid());
create policy "read own interest" on public.interest_taps for select using (player_id = auth.uid());

create policy "anyone can sign up for beta" on public.beta_signups for insert to anon, authenticated with check (consent_pdpa);

create policy "log own events" on public.analytics_events for insert with check (player_id = auth.uid());

-- qr_secrets: no policies on purpose (service role only)

-- interest counts per place, safe to show publicly ("300 pemain dah tunggu")
create view public.place_interest with (security_invoker = false) as
  select place_id, count(*)::int as taps from public.interest_taps group by place_id;
grant select on public.place_interest to anon, authenticated;
