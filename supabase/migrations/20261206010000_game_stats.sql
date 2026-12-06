-- Simple public counters: how many players have opened the game, and how many are playing right now. No names, no personal data.
create table if not exists public.game_presence (
  player_id uuid primary key references auth.users(id) on delete cascade,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.game_presence enable row level security;
-- no policies: reached only through the functions below

create or replace function public.ping_game() returns void
language sql security definer set search_path = public as $$
  insert into public.game_presence (player_id) select auth.uid() where auth.uid() is not null
  on conflict (player_id) do update set last_seen = now() where public.game_presence.last_seen < now() - interval '20 seconds'
$$;
revoke all on function public.ping_game() from public;
grant execute on function public.ping_game() to authenticated;

create or replace function public.game_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('total', count(*), 'online', count(*) filter (where last_seen > now() - interval '2 minutes')) from public.game_presence
$$;
revoke all on function public.game_stats() from public;
grant execute on function public.game_stats() to anon, authenticated;
