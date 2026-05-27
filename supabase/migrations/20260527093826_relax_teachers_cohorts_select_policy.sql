/*
  # Allow all authenticated users to read teachers and cohorts

  ## Problem
  The existing SELECT policies on teachers and cohorts only showed records owned
  by the logged-in user (national_trainer_id = auth.uid()). This meant trainers
  created by other users (e.g. admins) were invisible to other authenticated users.

  ## Fix
  Replace the restrictive SELECT policies with ones that allow any authenticated
  user to read all teachers and cohorts. Write operations (INSERT/UPDATE/DELETE)
  remain tied to the owner so trainers can only modify their own records.

  This reflects the real-world use case: all National Trainers share programme data.
*/

-- Teachers: allow all authenticated users to read
DROP POLICY IF EXISTS "National trainers can view own teachers" ON teachers;
CREATE POLICY "Authenticated users can view all teachers"
  ON teachers FOR SELECT
  TO authenticated
  USING (true);

-- Cohorts: allow all authenticated users to read
DROP POLICY IF EXISTS "National trainers can view own cohorts" ON cohorts;
CREATE POLICY "Authenticated users can view all cohorts"
  ON cohorts FOR SELECT
  TO authenticated
  USING (true);
