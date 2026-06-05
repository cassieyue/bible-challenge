-- ============================================================
-- Bible Reading Challenge — Supabase Schema
-- Run this in your Supabase SQL editor (Database > SQL Editor)
-- ============================================================

-- Challenges (one per group/cohort)
create table if not exists challenges (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text unique not null default substring(md5(random()::text), 1, 8),
  start_date date,
  start_book_index integer default 0,
  plan_name text default 'Daily Bible Reading',
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
);

-- User profiles (mirrors auth.users, extended)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  team_id uuid,
  updated_at timestamptz default now()
);

-- Challenge membership
create table if not exists challenge_members (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid references challenges(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  joined_at timestamptz default now(),
  unique(challenge_id, user_id)
);

-- Teams (scoped to a challenge)
create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid references challenges(id) on delete cascade,
  name text not null,
  description text,
  color text,
  created_at timestamptz default now()
);

-- Team membership
create table if not exists team_members (
  team_id uuid references teams(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  primary key (team_id, user_id)
);

-- Reading logs
create table if not exists reading_logs (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid references challenges(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  user_name text,
  date date not null,
  book text,
  chapter integer,
  read_with_someone boolean default false,
  is_backfill boolean default false,
  points_awarded integer default 0,
  streak_at_time integer default 0,
  reflection text,
  created_at timestamptz default now()
);

-- Admin audit log
create table if not exists admin_logs (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid references challenges(id) on delete cascade,
  admin_id uuid references auth.users(id),
  admin_name text,
  admin_email text,
  target_user_id uuid,
  target_user_name text,
  action text check (action in ('mark_complete', 'remove_log')),
  date_changed date,
  book text,
  chapter integer,
  created_at timestamptz default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================

alter table challenges enable row level security;
alter table profiles enable row level security;
alter table challenge_members enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table reading_logs enable row level security;
alter table admin_logs enable row level security;

-- Profiles: users can read all, edit only their own
create policy "profiles_read_all" on profiles for select using (true);
create policy "profiles_edit_own" on profiles for update using (auth.uid() = id);
create policy "profiles_insert_own" on profiles for insert with check (auth.uid() = id);

-- Challenges: members can read their own challenge
create policy "challenges_read_member" on challenges for select
  using (
    exists (
      select 1 from challenge_members
      where challenge_members.challenge_id = challenges.id
        and challenge_members.user_id = auth.uid()
    )
  );
create policy "challenges_insert_auth" on challenges for insert with check (auth.uid() is not null);
create policy "challenges_update_creator" on challenges for update using (created_by = auth.uid());

-- Challenge members: members can read their own challenge's members
create policy "challenge_members_read" on challenge_members for select
  using (
    exists (
      select 1 from challenge_members cm2
      where cm2.challenge_id = challenge_members.challenge_id
        and cm2.user_id = auth.uid()
    )
  );
create policy "challenge_members_insert_self" on challenge_members for insert
  with check (user_id = auth.uid());

-- Teams: readable by challenge members
create policy "teams_read_member" on teams for select
  using (
    exists (
      select 1 from challenge_members
      where challenge_members.challenge_id = teams.challenge_id
        and challenge_members.user_id = auth.uid()
    )
  );

-- Reading logs: readable by challenge members, writable by own user
create policy "reading_logs_read_member" on reading_logs for select
  using (
    exists (
      select 1 from challenge_members
      where challenge_members.challenge_id = reading_logs.challenge_id
        and challenge_members.user_id = auth.uid()
    )
  );
create policy "reading_logs_insert_own" on reading_logs for insert
  with check (user_id = auth.uid());
create policy "reading_logs_delete_own" on reading_logs for delete
  using (user_id = auth.uid());

-- Admin logs: readable by challenge members
create policy "admin_logs_read_member" on admin_logs for select
  using (
    exists (
      select 1 from challenge_members
      where challenge_members.challenge_id = admin_logs.challenge_id
        and challenge_members.user_id = auth.uid()
    )
  );
create policy "admin_logs_insert_auth" on admin_logs for insert
  with check (auth.uid() is not null);

-- ============================================================
-- Auto-create profile on signup
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.email),
    new.email
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
