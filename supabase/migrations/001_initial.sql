-- Apply with `supabase db push`. Browser clients see only their own sessions.
create table if not exists public.game_sessions (
 id text primary key,
 owner_id text not null,
 mode text not null check (mode in ('timed','untimed')),
 created_at double precision not null,
 last_seen double precision not null,
 active_seconds integer not null default 0,
 twist boolean not null default false,
 discoveries text not null default '[]',
 interviews text not null default '[]',
 board text not null default '{"positions":{},"notes":[],"connections":[]}',
 hints_used integer not null default 0,
 accusation text
);
create index if not exists game_sessions_owner_idx on public.game_sessions(owner_id);
alter table public.game_sessions enable row level security;
create policy "owner can read session progress" on public.game_sessions for select to authenticated using (owner_id = auth.uid()::text);
-- All mutations go through the FastAPI service after JWT and ownership checks.
revoke insert, update, delete on public.game_sessions from anon, authenticated;
grant select on public.game_sessions to authenticated;
alter publication supabase_realtime add table public.game_sessions;

create schema if not exists private;
create table if not exists private.case_content (
 case_id text primary key,
 public_content jsonb not null,
 solution_content jsonb not null,
 seeded_at timestamptz not null default now()
);
revoke all on schema private from anon, authenticated;
revoke all on private.case_content from anon, authenticated;
