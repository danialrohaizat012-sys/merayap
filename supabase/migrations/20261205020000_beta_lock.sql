-- Server-side beta lock: until public launch (12 Dis 2026 00:00 Malaysia = 11 Dis 16:00 UTC) only Perintis / Pengasas can save progress or earn stamps.
-- The game files themselves are public, so this protects server data (progress, stamps, vouchers), not the client code.
-- Run after 20261205010000_feedback_export.sql. To change the launch moment, edit launch_at() below.

create or replace function public.launch_at() returns timestamptz language sql immutable as $$ select timestamptz '2026-12-11 16:00:00+00' $$;

create or replace function public.can_play(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select now() >= public.launch_at()
      or exists (select 1 from public.players where player_id = uid and title in ('Pengasas', 'Perintis'))
$$;
revoke all on function public.can_play(uuid) from public;
grant execute on function public.can_play(uuid) to anon, authenticated, service_role;

drop policy if exists "insert own progress" on public.player_progress;
drop policy if exists "update own progress" on public.player_progress;
create policy "insert own progress" on public.player_progress for insert with check (player_id = auth.uid() and public.can_play(auth.uid()));
create policy "update own progress" on public.player_progress for update using (player_id = auth.uid()) with check (player_id = auth.uid() and public.can_play(auth.uid()));
