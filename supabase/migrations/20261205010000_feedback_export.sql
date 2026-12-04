-- Player feedback (isu / idea) from the title screen, and a token-protected export so a Google Sheet can pull applications.
-- Run after 20261205000000_applications.sql.

create table public.feedback (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('isu', 'idea')),
  message text not null check (char_length(message) between 5 and 1000),
  contact text check (char_length(contact) <= 120),
  player_no integer,
  page text check (char_length(page) <= 200),
  status text not null default 'baru' check (status in ('baru', 'dibaca', 'siap')),
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
create policy "admin reads feedback" on public.feedback for select using (public.is_admin());
create policy "admin updates feedback" on public.feedback for update using (public.is_admin()) with check (public.is_admin());

create or replace function public.submit_feedback(p_kind text, p_message text, p_contact text default null, p_page text default null, p_hp text default '')
returns json language plpgsql security definer set search_path = public as $$
declare m text := trim(coalesce(p_message, '')); recent int;
begin
  if coalesce(p_hp, '') <> '' then return json_build_object('ok', true); end if;
  if p_kind not in ('isu', 'idea') then return json_build_object('ok', false, 'error', 'Pilih isu atau idea.'); end if;
  if char_length(m) < 5 then return json_build_object('ok', false, 'error', 'Tulis sikit lagi supaya kami faham.'); end if;
  select count(*) into recent from public.feedback where created_at > now() - interval '1 minute';
  if recent > 20 then return json_build_object('ok', false, 'error', 'Terlalu ramai hantar sekarang. Cuba sekejap lagi.'); end if;
  insert into public.feedback (kind, message, contact, page) values (p_kind, left(m, 1000), left(trim(coalesce(p_contact, '')), 120), left(coalesce(p_page, ''), 200));
  return json_build_object('ok', true);
end $$;
revoke all on function public.submit_feedback(text, text, text, text, text) from public;
grant execute on function public.submit_feedback(text, text, text, text, text) to anon, authenticated;

-- Sheet export: the Apps Script in docs/sheet-sync.gs calls this with a secret that only you know.
create table public.app_secrets (name text primary key, value text not null);
alter table public.app_secrets enable row level security; -- no policies: only security-definer functions read it

create or replace function public.export_applications(p_secret text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if p_secret is null or not exists (select 1 from public.app_secrets where name = 'sheet_export' and value = p_secret) then
    raise exception 'tidak dibenarkan';
  end if;
  return (select coalesce(json_agg(row_to_json(a) order by a.id), '[]'::json) from (
    select id, kind, player_no, name, phone, email, business_type, business_name, social_url, maps_url, invite_code, status, admin_note, created_at from public.applications) a);
end $$;
revoke all on function public.export_applications(text) from public;
grant execute on function public.export_applications(text) to anon, authenticated;

-- OWNER STEP (once, in the SQL editor; choose your own long random value and keep it only in Supabase and Apps Script):
--   insert into public.app_secrets (name, value) values ('sheet_export', '<long random secret>');
