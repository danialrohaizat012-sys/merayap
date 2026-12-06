-- Defense in depth: Supabase grants INSERT/UPDATE/DELETE on every public table to anon and authenticated, leaving RLS as the only guard.
-- Every table already has RLS on, but real-value tables (stamps, cards, vouchers, voucher_claims, vendors, secrets) must never be client-writable
-- even if a policy is added by mistake. Clients only need the writes listed under "re-grant" below (checked against src/ and src/admin/).
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from anon, authenticated;

-- re-grant: player progress sync (src/lib/sync.ts upserts), admin dashboard edits (src/admin/main.ts; RLS limits these to is_admin())
grant insert, update on public.player_progress to authenticated;
grant update on public.applications to authenticated;
grant update on public.feedback to authenticated;
grant insert, update on public.admin_settings to authenticated;

-- future tables start without client write grants
alter default privileges in schema public revoke insert, update, delete, truncate, references, trigger on tables from anon, authenticated;

-- trigger function should not be callable as an RPC
revoke execute on function public.assign_player_no() from public, anon, authenticated;

-- secret tables are only touched by SECURITY DEFINER functions and the service role
revoke select on public.app_secrets, public.qr_secrets, public.perintis_invites from anon, authenticated;
