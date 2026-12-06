create table public.stadium_penalties (
  player_id uuid primary key references auth.users(id) on delete cascade,
  bib bigint generated always as identity unique,
  goals smallint not null check (goals between 0 and 5)
);
alter table public.stadium_penalties enable row level security;
revoke all on table public.stadium_penalties from public, anon, authenticated;

create function public.stadium_board(result integer default null)
returns table("position" bigint, shirt bigint, goals_scored smallint, mine boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if result is not null then
    if auth.uid() is null or result not between 0 and 5
       or now() < timestamptz '2026-11-30 00:00+08'
       or now() >= timestamptz '2026-12-07 00:00+08' then
      raise exception 'Event unavailable';
    end if;
    insert into public.stadium_penalties as s (player_id, goals) values (auth.uid(), result)
    on conflict (player_id) do update set goals = greatest(s.goals, excluded.goals);
  end if;
  return query select r.pos, r.bib, r.goals, r.player_id = auth.uid() from (
    select rank() over(order by s.goals desc) pos, s.* from public.stadium_penalties s
  ) r where r.bib in (select s.bib from public.stadium_penalties s order by s.goals desc, s.bib limit 10)
    or r.player_id = auth.uid() order by r.goals desc, r.bib;
end $$;
revoke all on function public.stadium_board(integer) from public;
grant execute on function public.stadium_board(integer) to authenticated;
