/*
  # Fix infinite recursion in profiles RLS

  The "Lead trainers and admins can view all profiles" policy was querying
  the profiles table from within a profiles policy, causing infinite recursion.

  Fix: use auth.jwt() to read the role from the JWT metadata instead of
  querying the profiles table again.
*/

DROP POLICY IF EXISTS "Lead trainers and admins can view all profiles" ON profiles;

CREATE POLICY "Lead trainers and admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') = ANY (ARRAY['lead_trainer', 'admin'])
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = ANY (ARRAY['lead_trainer', 'admin'])
  );
