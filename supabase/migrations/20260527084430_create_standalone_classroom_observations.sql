/*
  # Create standalone classroom_observations table

  ## Overview
  Replaces the one-to-one baseline_observations table with a standalone
  classroom_observations table that supports multiple visits per teacher over time.
  Baseline surveys remain a one-time intake; observations are recurring.

  ## Changes
  - Drop baseline_observations (it was one-to-one with baseline_surveys, no longer needed)
  - Create classroom_observations with:
    - teacher_id (FK to teachers)
    - visit_date and visit_number
    - All 15 OQ items (OQ1-OQ15) as single char a-e fields
    - observation_notes free text
  - RLS: national trainers see their own records; lead trainers/admins see all

  ## New Table: classroom_observations
  - id, teacher_id, conducted_by, visit_date, visit_number
  - oq1_classroom_layout ... oq15_teacher_confidence (char a-e)
  - observation_notes
*/

-- Drop the old one-to-one table
DROP TABLE IF EXISTS baseline_observations CASCADE;

-- Standalone observations table (many per teacher)
CREATE TABLE IF NOT EXISTS classroom_observations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  conducted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  visit_number integer NOT NULL DEFAULT 1,

  -- Physical environment
  oq1_classroom_layout char(1) DEFAULT '' CHECK (oq1_classroom_layout IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq2_work_on_display char(1) DEFAULT '' CHECK (oq2_work_on_display IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq3_teaching_materials char(1) DEFAULT '' CHECK (oq3_teaching_materials IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq4_local_materials char(1) DEFAULT '' CHECK (oq4_local_materials IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Class composition
  oq5_class_size char(1) DEFAULT '' CHECK (oq5_class_size IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq6_additional_needs char(1) DEFAULT '' CHECK (oq6_additional_needs IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Teacher behaviour and questioning
  oq7_teacher_position char(1) DEFAULT '' CHECK (oq7_teacher_position IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq8_questioning char(1) DEFAULT '' CHECK (oq8_questioning IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq9_who_called_on char(1) DEFAULT '' CHECK (oq9_who_called_on IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq10_incorrect_answers char(1) DEFAULT '' CHECK (oq10_incorrect_answers IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Children's voice and routines
  oq11_children_voices char(1) DEFAULT '' CHECK (oq11_children_voices IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq12_peer_interaction char(1) DEFAULT '' CHECK (oq12_peer_interaction IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq13_classroom_routines char(1) DEFAULT '' CHECK (oq13_classroom_routines IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- School context and teacher presence
  oq14_school_support char(1) DEFAULT '' CHECK (oq14_school_support IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq15_teacher_confidence char(1) DEFAULT '' CHECK (oq15_teacher_confidence IN ('', 'a', 'b', 'c', 'd', 'e')),

  observation_notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE classroom_observations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own observations"
  ON classroom_observations FOR SELECT
  TO authenticated
  USING (
    conducted_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('lead_trainer', 'admin')
    )
  );

CREATE POLICY "National trainers can insert observations"
  ON classroom_observations FOR INSERT
  TO authenticated
  WITH CHECK (conducted_by = auth.uid());

CREATE POLICY "National trainers can update own observations"
  ON classroom_observations FOR UPDATE
  TO authenticated
  USING (conducted_by = auth.uid())
  WITH CHECK (conducted_by = auth.uid());

CREATE POLICY "National trainers can delete own observations"
  ON classroom_observations FOR DELETE
  TO authenticated
  USING (conducted_by = auth.uid());

-- Indexes
CREATE INDEX IF NOT EXISTS idx_classroom_obs_teacher ON classroom_observations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_classroom_obs_conducted_by ON classroom_observations(conducted_by);
CREATE INDEX IF NOT EXISTS idx_classroom_obs_visit_date ON classroom_observations(visit_date DESC);
