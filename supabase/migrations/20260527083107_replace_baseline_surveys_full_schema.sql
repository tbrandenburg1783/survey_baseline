/*
  # Replace baseline_surveys with full Ghana Teacher Baseline Survey schema

  ## Overview
  Drops the old simplified baseline_surveys table and replaces it with a
  comprehensive schema that captures all 33 questions from the Ghana Teacher
  Baseline Survey v3 document.

  ## Structure

  ### baseline_surveys (teacher self-report)
  - Administration metadata: participant_code, survey_date, conducted_by, teacher_id
  - Part 1 "About You" (Q1-Q10): region, district, school fields, gender, age_range,
    qualification, years_experience, grade_levels (multi-select array)
  - Part 2 "Teaching Practice" (Q11-Q30): 20 single-choice items, each stored as
    a single character 'a'–'e' representing the selected option
  - Part 3 "In Your Own Words" (Q31-Q33): three open-text fields

  ### baseline_observations (trainer observational notes, OQ1-OQ15)
  - Linked to a baseline_survey record (one-to-one)
  - 15 observational items also stored as 'a'–'e' single character answers
  - Grouped: physical environment (OQ1-OQ4), class composition (OQ5-OQ6),
    teacher behaviour (OQ7-OQ10), children's voice/routines (OQ11-OQ13),
    school context (OQ14-OQ15)

  ## Security
  - RLS enabled on both tables
  - National trainers access only their own records; lead trainers/admins see all
*/

-- Drop old table (no data loss concern as this is a schema rebuild for a new feature)
DROP TABLE IF EXISTS baseline_surveys CASCADE;

-- Full baseline survey (teacher self-report)
CREATE TABLE IF NOT EXISTS baseline_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Administration
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  conducted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  survey_date date NOT NULL DEFAULT CURRENT_DATE,
  participant_code text DEFAULT '',

  -- Q1-Q10: About You
  region text DEFAULT '',
  district text DEFAULT '',
  school_name text DEFAULT '',
  school_type text DEFAULT '' CHECK (school_type IN ('', 'public', 'private', 'faith_based', 'other')),
  school_setting text DEFAULT '' CHECK (school_setting IN ('', 'urban', 'peri_urban', 'rural')),
  gender text DEFAULT '' CHECK (gender IN ('', 'female', 'male', 'prefer_not_to_say')),
  age_range text DEFAULT '' CHECK (age_range IN ('', 'under_25', '25_to_34', '35_to_44', '45_to_54', '55_plus')),
  highest_qualification text DEFAULT '',
  years_experience text DEFAULT '' CHECK (years_experience IN ('', '0_to_2', '3_to_5', '6_to_10', '11_to_20', 'more_than_20')),
  grade_levels text[] DEFAULT '{}',

  -- Q11-Q30: Teaching Practice (5-option single choice a-e)
  q11_play_learning char(1) DEFAULT '' CHECK (q11_play_learning IN ('', 'a', 'b', 'c', 'd', 'e')),
  q12_teacher_role char(1) DEFAULT '' CHECK (q12_teacher_role IN ('', 'a', 'b', 'c', 'd', 'e')),
  q13_psychological_safety char(1) DEFAULT '' CHECK (q13_psychological_safety IN ('', 'a', 'b', 'c', 'd', 'e')),
  q14_computational_thinking char(1) DEFAULT '' CHECK (q14_computational_thinking IN ('', 'a', 'b', 'c', 'd', 'e')),
  q15_child_development char(1) DEFAULT '' CHECK (q15_child_development IN ('', 'a', 'b', 'c', 'd', 'e')),
  q16_classroom_organisation char(1) DEFAULT '' CHECK (q16_classroom_organisation IN ('', 'a', 'b', 'c', 'd', 'e')),
  q17_local_materials char(1) DEFAULT '' CHECK (q17_local_materials IN ('', 'a', 'b', 'c', 'd', 'e')),
  q18_technology char(1) DEFAULT '' CHECK (q18_technology IN ('', 'a', 'b', 'c', 'd', 'e')),
  q19_emotional_support char(1) DEFAULT '' CHECK (q19_emotional_support IN ('', 'a', 'b', 'c', 'd', 'e')),
  q20_science_exploration char(1) DEFAULT '' CHECK (q20_science_exploration IN ('', 'a', 'b', 'c', 'd', 'e')),
  q21_unexpected_questions char(1) DEFAULT '' CHECK (q21_unexpected_questions IN ('', 'a', 'b', 'c', 'd', 'e')),
  q22_making_construction char(1) DEFAULT '' CHECK (q22_making_construction IN ('', 'a', 'b', 'c', 'd', 'e')),
  q23_conflict_resolution char(1) DEFAULT '' CHECK (q23_conflict_resolution IN ('', 'a', 'b', 'c', 'd', 'e')),
  q24_digital_safety char(1) DEFAULT '' CHECK (q24_digital_safety IN ('', 'a', 'b', 'c', 'd', 'e')),
  q25_observation char(1) DEFAULT '' CHECK (q25_observation IN ('', 'a', 'b', 'c', 'd', 'e')),
  q26_future_skills char(1) DEFAULT '' CHECK (q26_future_skills IN ('', 'a', 'b', 'c', 'd', 'e')),
  q27_talk_vs_activity char(1) DEFAULT '' CHECK (q27_talk_vs_activity IN ('', 'a', 'b', 'c', 'd', 'e')),
  q28_inclusive_environment char(1) DEFAULT '' CHECK (q28_inclusive_environment IN ('', 'a', 'b', 'c', 'd', 'e')),
  q29_outdoor_learning char(1) DEFAULT '' CHECK (q29_outdoor_learning IN ('', 'a', 'b', 'c', 'd', 'e')),
  q30_reflection char(1) DEFAULT '' CHECK (q30_reflection IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Q31-Q33: In Your Own Words
  q31_biggest_challenge text DEFAULT '',
  q32_support_needed text DEFAULT '',
  q33_enjoy_most text DEFAULT '',

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),

  UNIQUE(teacher_id)
);

ALTER TABLE baseline_surveys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own baseline surveys"
  ON baseline_surveys FOR SELECT
  TO authenticated
  USING (
    conducted_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('lead_trainer', 'admin')
    )
  );

CREATE POLICY "National trainers can insert baseline surveys"
  ON baseline_surveys FOR INSERT
  TO authenticated
  WITH CHECK (conducted_by = auth.uid());

CREATE POLICY "National trainers can update own baseline surveys"
  ON baseline_surveys FOR UPDATE
  TO authenticated
  USING (conducted_by = auth.uid())
  WITH CHECK (conducted_by = auth.uid());

-- Trainer observational notes (separate from teacher self-report)
CREATE TABLE IF NOT EXISTS baseline_observations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id uuid NOT NULL REFERENCES baseline_surveys(id) ON DELETE CASCADE,
  conducted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,

  -- Physical environment
  oq1_classroom_layout char(1) DEFAULT '' CHECK (oq1_classroom_layout IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq2_work_on_display char(1) DEFAULT '' CHECK (oq2_work_on_display IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq3_teaching_materials char(1) DEFAULT '' CHECK (oq3_teaching_materials IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq4_local_materials char(1) DEFAULT '' CHECK (oq4_local_materials IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Class composition
  oq5_class_size char(1) DEFAULT '' CHECK (oq5_class_size IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq6_additional_needs char(1) DEFAULT '' CHECK (oq6_additional_needs IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Teacher behaviour
  oq7_teacher_position char(1) DEFAULT '' CHECK (oq7_teacher_position IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq8_questioning char(1) DEFAULT '' CHECK (oq8_questioning IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq9_who_called_on char(1) DEFAULT '' CHECK (oq9_who_called_on IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq10_incorrect_answers char(1) DEFAULT '' CHECK (oq10_incorrect_answers IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- Children's voice and routines
  oq11_children_voices char(1) DEFAULT '' CHECK (oq11_children_voices IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq12_peer_interaction char(1) DEFAULT '' CHECK (oq12_peer_interaction IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq13_classroom_routines char(1) DEFAULT '' CHECK (oq13_classroom_routines IN ('', 'a', 'b', 'c', 'd', 'e')),

  -- School context
  oq14_school_support char(1) DEFAULT '' CHECK (oq14_school_support IN ('', 'a', 'b', 'c', 'd', 'e')),
  oq15_teacher_confidence char(1) DEFAULT '' CHECK (oq15_teacher_confidence IN ('', 'a', 'b', 'c', 'd', 'e')),

  observation_notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),

  UNIQUE(survey_id)
);

ALTER TABLE baseline_observations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own observations"
  ON baseline_observations FOR SELECT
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
  ON baseline_observations FOR INSERT
  TO authenticated
  WITH CHECK (conducted_by = auth.uid());

CREATE POLICY "National trainers can update own observations"
  ON baseline_observations FOR UPDATE
  TO authenticated
  USING (conducted_by = auth.uid())
  WITH CHECK (conducted_by = auth.uid());

-- Indexes
CREATE INDEX IF NOT EXISTS idx_baseline_surveys_teacher ON baseline_surveys(teacher_id);
CREATE INDEX IF NOT EXISTS idx_baseline_surveys_conducted_by ON baseline_surveys(conducted_by);
CREATE INDEX IF NOT EXISTS idx_baseline_observations_survey ON baseline_observations(survey_id);
