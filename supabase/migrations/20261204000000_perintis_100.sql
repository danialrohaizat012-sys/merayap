-- Expand reserved Perintis numbers from 1-50 to 1-100. Public numbering now starts at #101.
-- Run after 20261202020000_perintis_50.sql. Safe to re-run: it only moves regular players who sit inside 1-100.
alter table public.perintis_invites drop constraint if exists perintis_invites_player_no_check;
alter table public.perintis_invites add constraint perintis_invites_player_no_check check (player_no between 1 and 100);

-- The next public number is at least 101.
select setval('public.player_no_seq', greatest(100, (select coalesce(max(player_no), 0) from public.players)));

-- Any regular player already given #051-#100 moves above 100, keeping their order.
do $$
declare r record;
begin
  for r in select player_id from public.players where title = 'Pemain' and player_no <= 100 order by player_no loop
    update public.players set player_no = nextval('public.player_no_seq') where player_id = r.player_id;
  end loop;
end $$;
-- Invite codes for #051-#100 are inserted by the owner (codes are never committed to this public repo).
