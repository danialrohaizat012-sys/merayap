-- Dinding Perintis: Perintis and Pengasas can choose to show a name in the museum. Opt-in only; admin can hide a name.
create table if not exists public.perintis_wall (
  player_id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 16),
  shown boolean not null default true,
  hidden boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.perintis_wall enable row level security;
-- no policies: reached only through the functions below

create or replace function public.set_wall_name(p_name text, p_show boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); n text; ttl text;
begin
  if uid is null then return jsonb_build_object('ok', false, 'error', 'Log masuk dahulu.'); end if;
  select title into ttl from public.players where player_id = uid;
  if ttl is null or ttl not in ('Perintis', 'Pengasas') then return jsonb_build_object('ok', false, 'error', 'Hanya untuk Perintis.'); end if;
  n := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g'));
  if p_show and char_length(n) < 2 then return jsonb_build_object('ok', false, 'error', 'Nama terlalu pendek.'); end if;
  if char_length(n) > 16 then n := left(n, 16); end if;
  insert into public.perintis_wall (player_id, name, shown) values (uid, coalesce(nullif(n, ''), 'Perintis'), p_show)
  on conflict (player_id) do update set name = coalesce(nullif(n, ''), public.perintis_wall.name), shown = p_show, updated_at = now();
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.set_wall_name(text, boolean) from public;
grant execute on function public.set_wall_name(text, boolean) to authenticated;

create or replace function public.perintis_wall_list() returns table (player_no integer, name text, title text)
language sql stable security definer set search_path = public as $$
  select p.player_no, w.name, p.title from public.perintis_wall w join public.players p on p.player_id = w.player_id
  where w.shown and not w.hidden order by p.player_no
$$;
revoke all on function public.perintis_wall_list() from public;
grant execute on function public.perintis_wall_list() to anon, authenticated;

create or replace function public.my_wall() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('name', name, 'shown', shown, 'hidden', hidden) from public.perintis_wall where player_id = auth.uid()), '{}'::jsonb)
$$;
revoke all on function public.my_wall() from public;
grant execute on function public.my_wall() to authenticated;
