/*
  # Add 1-10 rating columns to classroom_observations

  ## Summary
  Adds six 1-10 rated dimensions to the classroom_observations table so National
  Trainers can give a holistic numeric score alongside the OQ1-OQ15 rubric items.

  ## New Columns
  - `r1_lesson_planning` (int 1-10) — quality of lesson planning & structure
  - `r2_learner_engagement` (int 1-10) — level of active learner engagement
  - `r3_feedback_quality` (int 1-10) — quality of teacher feedback to children
  - `r4_inclusive_practice` (int 1-10) — inclusive and differentiated teaching
  - `r5_classroom_climate` (int 1-10) — positive, safe classroom climate
  - `r6_play_based_learning` (int 1-10) — integration of play-based learning approaches

  All columns are nullable (not every visit needs every rating).
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'classroom_observations' AND column_name = 'r1_lesson_planning'
  ) THEN
    ALTER TABLE classroom_observations
      ADD COLUMN r1_lesson_planning smallint CHECK (r1_lesson_planning >= 1 AND r1_lesson_planning <= 10),
      ADD COLUMN r2_learner_engagement smallint CHECK (r2_learner_engagement >= 1 AND r2_learner_engagement <= 10),
      ADD COLUMN r3_feedback_quality smallint CHECK (r3_feedback_quality >= 1 AND r3_feedback_quality <= 10),
      ADD COLUMN r4_inclusive_practice smallint CHECK (r4_inclusive_practice >= 1 AND r4_inclusive_practice <= 10),
      ADD COLUMN r5_classroom_climate smallint CHECK (r5_classroom_climate >= 1 AND r5_classroom_climate <= 10),
      ADD COLUMN r6_play_based_learning smallint CHECK (r6_play_based_learning >= 1 AND r6_play_based_learning <= 10);
  END IF;
END $$;
