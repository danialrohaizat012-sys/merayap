-- Perintis (beta testers) may only use server features from the beta start: 7 Dis 2026 00:00 Malaysia = 6 Dis 16:00 UTC.
-- Pengasas (the founder) is never restricted. Everyone else waits for public launch (launch_at, 12 Dis 00:00 Malaysia).
create or replace function public.beta_start_at() returns timestamptz language sql immutable set search_path = '' as $$ select timestamptz '2026-12-06 16:00:00+00' $$;

create or replace function public.can_play(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select now() >= public.launch_at()
      or exists (select 1 from public.players where player_id = uid and title = 'Pengasas')
      or (now() >= public.beta_start_at() and exists (select 1 from public.players where player_id = uid and title = 'Perintis'))
$$;
