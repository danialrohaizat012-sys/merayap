-- Expand reserved Perintis numbers from 1-20 to 1-50. Public numbering now starts at #051.
alter table public.perintis_invites drop constraint if exists perintis_invites_player_no_check;
alter table public.perintis_invites add constraint perintis_invites_player_no_check check (player_no between 1 and 50);

-- Make the next public number at least 51.
select setval('public.player_no_seq', greatest(50, (select coalesce(max(player_no), 0) from public.players)));

-- Any regular player already given #021-#050 moves above 50, keeping their order.
do $$
declare r record;
begin
  for r in select player_id from public.players where title = 'Pemain' and player_no <= 50 order by player_no loop
    update public.players set player_no = nextval('public.player_no_seq') where player_id = r.player_id;
  end loop;
end $$;
