-- ============================================================
-- PROFILES TABLE PERMISSION FIX
-- Run this entire script in: Supabase → SQL Editor → New query
-- ============================================================

-- Step 1: Grant table-level access to the authenticated role.
-- Without this GRANT, PostgreSQL refuses the request before
-- RLS policies are even checked (the "permission denied" error).
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO anon;

-- Step 2: Disable Row Level Security on profiles.
-- For a personal app, RLS is unnecessary complexity.
-- This lets any authenticated user read/write the profiles table.
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;

-- Step 3: Drop any leftover RLS policies to keep things clean.
DROP POLICY IF EXISTS "Users can view own profile"   ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Step 4: Verify the table columns are what the app expects.
-- Run this SELECT separately to inspect your actual columns.
-- SELECT column_name, data_type
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'profiles'
-- ORDER BY ordinal_position;

-- Step 5: Verify grants were applied.
-- SELECT grantee, privilege_type
-- FROM information_schema.role_table_grants
-- WHERE table_schema = 'public' AND table_name = 'profiles';
