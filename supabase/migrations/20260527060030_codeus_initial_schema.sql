/*
  # CODEUS Teachers Come First - Initial Schema

  ## Overview
  This migration creates the core database schema for the CODEUS Teachers Come First
  platform supporting the Ghana ECE Transformation Programme.

  ## Tables

  ### profiles
  - Extended user profiles for authenticated users
  - Stores role (national_trainer, lead_trainer, admin), name, region

  ### cohorts
  - A group of teachers assigned to a National Trainer for a 12-week engagement window
  - Tracks start date, region, status

  ### teachers
  - Individual teachers enrolled in the programme
  - Linked to a cohort and National Trainer

  ### modules
  - The 9 programme modules with title, description, educational sequence order

  ### teacher_module_progress
  - Tracks which modules each teacher has completed

  ### baseline_surveys
  - Baseline intake data collected per teacher (Tier 1 data collection)

  ### workshop_sessions
  - Records of workshops run by National Trainers with cohorts

  ## Security
  - RLS enabled on all tables
  - Authenticated users can read their own data
  - Lead trainers can see all data; national trainers see their cohort data
*/

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'national_trainer' CHECK (role IN ('national_trainer', 'lead_trainer', 'admin')),
  region text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Lead trainers and admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('lead_trainer', 'admin')
    )
  );

-- Modules table (seeded with 9 programme modules)
CREATE TABLE IF NOT EXISTS modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sequence_order integer NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  duration_weeks integer NOT NULL DEFAULT 1,
  learning_objectives text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE modules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated users can view modules"
  ON modules FOR SELECT
  TO authenticated
  USING (true);

-- Cohorts table
CREATE TABLE IF NOT EXISTS cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region text NOT NULL DEFAULT '',
  national_trainer_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  start_date date NOT NULL,
  end_date date GENERATED ALWAYS AS (start_date + INTERVAL '12 weeks') STORED,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE cohorts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own cohorts"
  ON cohorts FOR SELECT
  TO authenticated
  USING (
    national_trainer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('lead_trainer', 'admin')
    )
  );

CREATE POLICY "National trainers can insert cohorts"
  ON cohorts FOR INSERT
  TO authenticated
  WITH CHECK (national_trainer_id = auth.uid());

CREATE POLICY "National trainers can update own cohorts"
  ON cohorts FOR UPDATE
  TO authenticated
  USING (national_trainer_id = auth.uid())
  WITH CHECK (national_trainer_id = auth.uid());

-- Teachers table
CREATE TABLE IF NOT EXISTS teachers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  school_name text NOT NULL DEFAULT '',
  region text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  cohort_id uuid REFERENCES cohorts(id) ON DELETE SET NULL,
  national_trainer_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  enrolment_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'withdrawn', 'completed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own teachers"
  ON teachers FOR SELECT
  TO authenticated
  USING (
    national_trainer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('lead_trainer', 'admin')
    )
  );

CREATE POLICY "National trainers can insert teachers"
  ON teachers FOR INSERT
  TO authenticated
  WITH CHECK (national_trainer_id = auth.uid());

CREATE POLICY "National trainers can update own teachers"
  ON teachers FOR UPDATE
  TO authenticated
  USING (national_trainer_id = auth.uid())
  WITH CHECK (national_trainer_id = auth.uid());

-- Teacher module progress
CREATE TABLE IF NOT EXISTS teacher_module_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES modules(id) ON DELETE CASCADE,
  completed_date date,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(teacher_id, module_id)
);

ALTER TABLE teacher_module_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own teacher progress"
  ON teacher_module_progress FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM teachers t
      WHERE t.id = teacher_module_progress.teacher_id
      AND (
        t.national_trainer_id = auth.uid()
        OR EXISTS (
          SELECT 1 FROM profiles p
          WHERE p.id = auth.uid()
          AND p.role IN ('lead_trainer', 'admin')
        )
      )
    )
  );

CREATE POLICY "National trainers can insert progress"
  ON teacher_module_progress FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teachers t
      WHERE t.id = teacher_module_progress.teacher_id
      AND t.national_trainer_id = auth.uid()
    )
  );

CREATE POLICY "National trainers can update progress"
  ON teacher_module_progress FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM teachers t
      WHERE t.id = teacher_module_progress.teacher_id
      AND t.national_trainer_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM teachers t
      WHERE t.id = teacher_module_progress.teacher_id
      AND t.national_trainer_id = auth.uid()
    )
  );

-- Baseline surveys
CREATE TABLE IF NOT EXISTS baseline_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  conducted_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  survey_date date NOT NULL DEFAULT CURRENT_DATE,
  years_teaching integer DEFAULT 0,
  highest_qualification text DEFAULT '',
  primary_language text DEFAULT '',
  has_ece_training boolean DEFAULT false,
  classroom_size integer DEFAULT 0,
  school_type text DEFAULT '' CHECK (school_type IN ('', 'public', 'private', 'community')),
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now()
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

-- Workshop sessions
CREATE TABLE IF NOT EXISTS workshop_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id uuid NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  module_id uuid REFERENCES modules(id) ON DELETE SET NULL,
  national_trainer_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  session_date date NOT NULL,
  week_number integer NOT NULL DEFAULT 1,
  attendance_count integer NOT NULL DEFAULT 0,
  session_notes text DEFAULT '',
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE workshop_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "National trainers can view own workshop sessions"
  ON workshop_sessions FOR SELECT
  TO authenticated
  USING (
    national_trainer_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.role IN ('lead_trainer', 'admin')
    )
  );

CREATE POLICY "National trainers can insert workshop sessions"
  ON workshop_sessions FOR INSERT
  TO authenticated
  WITH CHECK (national_trainer_id = auth.uid());

CREATE POLICY "National trainers can update own workshop sessions"
  ON workshop_sessions FOR UPDATE
  TO authenticated
  USING (national_trainer_id = auth.uid())
  WITH CHECK (national_trainer_id = auth.uid());

-- Seed the 9 programme modules
INSERT INTO modules (sequence_order, title, description, duration_weeks, learning_objectives)
VALUES
  (1, 'Foundations of Early Childhood Education', 'Introduction to ECE principles, child development theory, and the Ghana ECE context.', 1, ARRAY['Understand key ECE principles', 'Apply child development frameworks', 'Contextualise ECE within Ghana']),
  (2, 'Creating Enabling Learning Environments', 'How to design safe, stimulating, and inclusive classroom environments for young learners.', 1, ARRAY['Design learner-centred spaces', 'Ensure safety and inclusion', 'Resource and organise the classroom']),
  (3, 'Play-Based Learning and Pedagogy', 'Understanding play as the primary vehicle for learning in ECE and pedagogical approaches.', 2, ARRAY['Facilitate structured play', 'Balance free and guided play', 'Document play-based learning']),
  (4, 'Language and Literacy Development', 'Supporting oral language, early literacy, and mother-tongue instruction in ECE.', 2, ARRAY['Support oral language development', 'Introduce early literacy concepts', 'Use mother-tongue strategies']),
  (5, 'Numeracy and STEM Foundations', 'Building early numeracy concepts, mathematical thinking, and inquiry-based STEM approaches.', 1, ARRAY['Develop number sense', 'Introduce mathematical thinking', 'Facilitate STEM inquiry']),
  (6, 'Social-Emotional Learning', 'Nurturing social skills, emotional regulation, and positive relationships in young children.', 1, ARRAY['Model emotional regulation', 'Build classroom community', 'Support social development']),
  (7, 'Inclusive Education and Special Needs', 'Identifying and supporting children with diverse learning needs and disabilities.', 1, ARRAY['Identify diverse learning needs', 'Adapt teaching strategies', 'Collaborate with families']),
  (8, 'Assessment and Data Collection', 'Formative and summative assessment approaches, observation, and documenting child progress.', 1, ARRAY['Use formative assessment tools', 'Collect and interpret child data', 'Communicate progress to families']),
  (9, 'Family and Community Engagement', 'Building partnerships with families and communities to support children''s learning and wellbeing.', 1, ARRAY['Engage families as partners', 'Connect with community resources', 'Run family education sessions'])
ON CONFLICT DO NOTHING;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_teachers_national_trainer ON teachers(national_trainer_id);
CREATE INDEX IF NOT EXISTS idx_teachers_cohort ON teachers(cohort_id);
CREATE INDEX IF NOT EXISTS idx_cohorts_national_trainer ON cohorts(national_trainer_id);
CREATE INDEX IF NOT EXISTS idx_workshop_sessions_cohort ON workshop_sessions(cohort_id);
CREATE INDEX IF NOT EXISTS idx_teacher_module_progress_teacher ON teacher_module_progress(teacher_id);
