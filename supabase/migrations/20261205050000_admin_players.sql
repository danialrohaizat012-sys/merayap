-- Admin: WhatsApp group links (editable in /admin/) and a player overview. Admin-only.
create table if not exists public.admin_settings (
  key text primary key check (key in ('wa_group_vendor', 'wa_group_perintis', 'wa_group_kaki_rayap')),
  value text not null default '' check (char_length(value) <= 300)
);
alter table public.admin_settings enable row level security;
drop policy if exists "admin reads settings" on public.admin_settings;
drop policy if exists "admin writes settings" on public.admin_settings;
create policy "admin reads settings" on public.admin_settings for select using (public.is_admin());
create policy "admin writes settings" on public.admin_settings for all using (public.is_admin()) with check (public.is_admin());

-- Registered (Google) players with a progress summary, plus how many guests (anonymous) have progress rows.
create or replace function public.admin_players() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'tidak dibenarkan'; end if;
  return json_build_object(
    'guests', (select count(*) from public.player_progress pp join auth.users u on u.id = pp.player_id where u.is_anonymous),
    'players', (select coalesce(json_agg(r order by r.player_no), '[]'::json) from (
      select p.player_no, p.title, u.email,
             coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name') as name,
             p.created_at, u.last_sign_in_at,
             pp.mission, coalesce(array_length(pp.stamps, 1), 0) as stamps, pp.kupang as pitis, pp.watak, pp.licence, pp.bag,
             coalesce(array_length(pp.items, 1), 0) as items, pp.updated_at as progress_at
      from public.players p
      join auth.users u on u.id = p.player_id
      left join public.player_progress pp on pp.player_id = p.player_id and pp.city = 'kb') r)
  );
end $$;
revoke all on function public.admin_players() from public, anon;
grant execute on function public.admin_players() to authenticated;
