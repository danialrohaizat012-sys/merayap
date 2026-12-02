-- Look, bag, licence and quest flags now follow the player to a new phone or browser.
-- Cosmetic and client-reported like the rest of player_progress: nothing here has real-world value.
alter table public.player_progress
  add column if not exists bag boolean not null default false,
  add column if not exists items text[] not null default '{}',
  add column if not exists look jsonb,
  add column if not exists licence boolean not null default false,
  add column if not exists flags jsonb not null default '{}'::jsonb;
-- the existing RLS policies (own row only) already cover the new columns
