/*
  # Fix infinite recursion in teachers and cohorts RLS

  The SELECT policies on teachers and cohorts both query the profiles table
  to check if a user is a lead_trainer or admin. This triggers the profiles
  RLS policy which itself caused recursion, resulting in 500 errors.

  Fix: replace the EXISTS (SELECT FROM profiles ...) check with auth.jwt()
  metadata lookup, which doesn't hit the profiles table at all.
*/

-- Fix teachers SELECT policy
DROP POLICY IF EXISTS "National trainers can view own teachers" ON teachers;

CREATE POLICY "National trainers can view own teachers"
  ON teachers FOR SELECT
  TO authenticated
  USING (
    national_trainer_id = auth.uid()
    OR (auth.jwt() -> 'user_metadata' ->> 'role') = ANY (ARRAY['lead_trainer', 'admin'])
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = ANY (ARRAY['lead_trainer', 'admin'])
  );

-- Fix cohorts SELECT policy
DROP POLICY IF EXISTS "National trainers can view own cohorts" ON cohorts;

CREATE POLICY "National trainers can view own cohorts"
  ON cohorts FOR SELECT
  TO authenticated
  USING (
    national_trainer_id = auth.uid()
    OR (auth.jwt() -> 'user_metadata' ->> 'role') = ANY (ARRAY['lead_trainer', 'admin'])
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = ANY (ARRAY['lead_trainer', 'admin'])
  );
