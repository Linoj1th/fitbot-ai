-- =============================================
-- RUN THIS IN SUPABASE SQL EDITOR
-- Fixes "permission denied for table X" errors
-- =============================================
-- Root cause: RLS and GRANT are two separate layers in PostgreSQL.
-- GRANT gives the role access to the table at all.
-- RLS then filters which rows that role can see/modify.
-- Without GRANT, PostgreSQL rejects requests before RLS is checked.
-- =============================================

-- Step 1: Grant schema usage
grant usage on schema public to anon, authenticated;

-- Step 2: Grant table-level permissions to authenticated users
grant select, insert, update, delete on public.profiles        to authenticated;
grant select, insert, update, delete on public.food_logs       to authenticated;
grant select, insert, update, delete on public.exercise_logs   to authenticated;
grant select, insert, update, delete on public.weight_logs     to authenticated;
grant select, insert, update, delete on public.chat_messages   to authenticated;

-- Step 3: Anon users only need read access (for the login/register flow)
grant select on public.profiles to anon;

-- Step 4: Drop and recreate RLS policies cleanly so there are no duplicates
-- (Safe to run even if policies already exist)

-- ---- profiles ----
drop policy if exists "Users can view own profile"   on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;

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

-- ---- food_logs ----
drop policy if exists "Users can view own food logs"   on public.food_logs;
drop policy if exists "Users can insert own food logs" on public.food_logs;
drop policy if exists "Users can delete own food logs" on public.food_logs;

create policy "Users can view own food logs"
  on public.food_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own food logs"
  on public.food_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own food logs"
  on public.food_logs for delete
  using (auth.uid() = user_id);

-- ---- exercise_logs ----
drop policy if exists "Users can view own exercise logs"   on public.exercise_logs;
drop policy if exists "Users can insert own exercise logs" on public.exercise_logs;
drop policy if exists "Users can delete own exercise logs" on public.exercise_logs;

create policy "Users can view own exercise logs"
  on public.exercise_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own exercise logs"
  on public.exercise_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own exercise logs"
  on public.exercise_logs for delete
  using (auth.uid() = user_id);

-- ---- weight_logs ----
drop policy if exists "Users can view own weight logs"   on public.weight_logs;
drop policy if exists "Users can insert own weight logs" on public.weight_logs;
drop policy if exists "Users can delete own weight logs" on public.weight_logs;

create policy "Users can view own weight logs"
  on public.weight_logs for select
  using (auth.uid() = user_id);

create policy "Users can insert own weight logs"
  on public.weight_logs for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own weight logs"
  on public.weight_logs for delete
  using (auth.uid() = user_id);

-- ---- chat_messages ----
drop policy if exists "Users can view own chat messages"   on public.chat_messages;
drop policy if exists "Users can insert own chat messages" on public.chat_messages;

create policy "Users can view own chat messages"
  on public.chat_messages for select
  using (auth.uid() = user_id);

create policy "Users can insert own chat messages"
  on public.chat_messages for insert
  with check (auth.uid() = user_id);

-- =============================================
-- Verify: run this query to confirm grants are set
-- SELECT grantee, table_name, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public'
-- ORDER BY grantee, table_name, privilege_type;
-- =============================================
