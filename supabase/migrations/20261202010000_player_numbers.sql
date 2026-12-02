-- Player numbers: #001 Pengasas, Perintis invite codes, public players after the reserved range (see 20261202020000_perintis_50.sql).
-- Numbers are given only to signed-in (non-anonymous) accounts, e.g. after "Simpan progres dengan Google".

create table public.players (
  player_id uuid primary key references auth.users(id) on delete cascade,
  player_no integer unique not null,
  title text not null default 'Pemain' check (title in ('Pengasas','Perintis','Pemain')),
  created_at timestamptz not null default now()
);

create sequence public.player_no_seq start 21;

-- Reserved numbers 1-20. Codes are inserted privately (never committed to the public repo).
create table public.perintis_invites (
  code text primary key,
  player_no integer unique not null check (player_no between 1 and 20),
  title text not null default 'Perintis' check (title in ('Pengasas','Perintis')),
  note text,                                        -- e.g. 'Beta tester', 'Vendor: KST Ikan Bakar'
  claimed_by uuid unique references auth.users(id) on delete set null,
  claimed_at timestamptz
);

alter table public.players enable row level security;
alter table public.perintis_invites enable row level security;
create policy "read own player number" on public.players for select using (player_id = auth.uid());
-- perintis_invites: no policies (only reachable through claim_perintis)

-- Give the next public number when an account becomes non-anonymous (new Google sign-in or guest linked to Google).
create or replace function public.assign_player_no() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.is_anonymous, false) = false
     and not exists (select 1 from public.players where player_id = new.id) then
    insert into public.players (player_id, player_no) values (new.id, nextval('public.player_no_seq'));
  end if;
  return new;
end $$;

create trigger on_auth_user_numbered
  after insert or update of is_anonymous on auth.users
  for each row execute function public.assign_player_no();

-- Claim a reserved Perintis/Pengasas number with an invite code. One code per account.
create or replace function public.claim_perintis(p_code text)
returns table (player_no integer, title text)
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  inv public.perintis_invites;
begin
  if uid is null then raise exception 'Sila log masuk dulu.'; end if;
  if coalesce((select u.is_anonymous from auth.users u where u.id = uid), true) then
    raise exception 'Simpan progres dengan Google dulu, kemudian masukkan kod.';
  end if;
  select * into inv from public.perintis_invites where code = upper(trim(p_code)) for update;
  if not found then raise exception 'Kod tidak sah.'; end if;
  if inv.claimed_by is not null and inv.claimed_by <> uid then raise exception 'Kod ini dah digunakan.'; end if;
  if exists (select 1 from public.perintis_invites i where i.claimed_by = uid and i.code <> inv.code) then
    raise exception 'Akaun ini dah ada nombor Perintis.';
  end if;
  delete from public.players where public.players.player_id = uid;   -- frees the public number (a gap is fine)
  insert into public.players (player_id, player_no, title) values (uid, inv.player_no, inv.title);
  update public.perintis_invites set claimed_by = uid, claimed_at = now() where code = inv.code;
  return query select inv.player_no, inv.title;
end $$;

revoke all on function public.claim_perintis(text) from public, anon;
grant execute on function public.claim_perintis(text) to authenticated;

-- Backfill accounts that signed in with Google before this migration.
insert into public.players (player_id, player_no)
select u.id, nextval('public.player_no_seq') from auth.users u
where coalesce(u.is_anonymous, false) = false
  and not exists (select 1 from public.players p where p.player_id = u.id)
order by u.created_at;
