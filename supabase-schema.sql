-- =============================================
-- FITBOT DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- =============================================

-- Profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text,
  age integer,
  gender text check (gender in ('male', 'female', 'other')),
  height_cm numeric(5,1),
  current_weight numeric(5,1),
  goal_weight numeric(5,1),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')) default 'sedentary',
  weekly_goal numeric(3,2) default 0.5,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Food logs table
create table if not exists public.food_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  food_name text not null,
  quantity numeric(6,1) not null,
  unit text default 'serving',
  calories numeric(6,1) not null,
  meal_type text check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack')) default 'snack',
  logged_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Exercise logs table
create table if not exists public.exercise_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  exercise_type text not null,
  intensity text check (intensity in ('low', 'medium', 'high')) default 'medium',
  duration_minutes integer not null,
  calories_burned numeric(6,1) not null,
  logged_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Weight logs table
create table if not exists public.weight_logs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  weight numeric(5,1) not null,
  note text,
  logged_at timestamptz default now(),
  created_at timestamptz default now()
);

-- Chat messages table
create table if not exists public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  role text check (role in ('user', 'assistant')) not null,
  content text not null,
  created_at timestamptz default now()
);

-- =============================================
-- GRANT TABLE ACCESS
-- GRANT and RLS are two separate layers in PostgreSQL.
-- GRANT must pass first; then RLS filters which rows.
-- Without GRANT the role gets "permission denied" before RLS runs.
-- =============================================

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on public.profiles        to authenticated;
grant select, insert, update, delete on public.food_logs       to authenticated;
grant select, insert, update, delete on public.exercise_logs   to authenticated;
grant select, insert, update, delete on public.weight_logs     to authenticated;
grant select, insert, update, delete on public.chat_messages   to authenticated;

grant select on public.profiles to anon;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

alter table public.profiles enable row level security;
alter table public.food_logs enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.weight_logs enable row level security;
alter table public.chat_messages enable row level security;

-- Profiles policies
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Food logs policies
create policy "Users can view own food logs"
  on public.food_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own food logs"
  on public.food_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own food logs"
  on public.food_logs for delete
  using (auth.uid() = user_id);

-- Exercise logs policies
create policy "Users can view own exercise logs"
  on public.exercise_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own exercise logs"
  on public.exercise_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own exercise logs"
  on public.exercise_logs for delete
  using (auth.uid() = user_id);

-- Weight logs policies
create policy "Users can view own weight logs"
  on public.weight_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own weight logs"
  on public.weight_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own weight logs"
  on public.weight_logs for delete
  using (auth.uid() = user_id);

-- Chat messages policies
create policy "Users can view own chat messages"
  on public.chat_messages for select
  using (auth.uid() = user_id);

create policy "Users can insert own chat messages"
  on public.chat_messages for insert
  with check (auth.uid() = user_id);

-- =============================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- =============================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
