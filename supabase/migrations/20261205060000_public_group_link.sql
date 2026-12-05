-- Public: only the player community (Kaki Rayap) invite link is exposed to the game. Vendor and Perintis links stay admin-only.
create or replace function public.kaki_rayap_link() returns text
language sql stable security definer set search_path = public as $$
  select nullif(value, '') from public.admin_settings where key = 'wa_group_kaki_rayap'
$$;
revoke all on function public.kaki_rayap_link() from public;
grant execute on function public.kaki_rayap_link() to anon, authenticated;
