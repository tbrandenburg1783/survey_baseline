import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = 'national_trainer' | 'lead_trainer' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  region: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface Module {
  id: string;
  sequence_order: number;
  title: string;
  description: string;
  duration_weeks: number;
  learning_objectives: string[];
  created_at: string;
}

export interface Cohort {
  id: string;
  name: string;
  region: string;
  national_trainer_id: string;
  start_date: string;
  end_date: string;
  status: 'active' | 'completed' | 'paused';
  notes: string;
  created_at: string;
}

export interface Teacher {
  id: string;
  full_name: string;
  school_name: string;
  region: string;
  district: string;
  phone: string;
  email: string;
  cohort_id: string | null;
  national_trainer_id: string;
  enrolment_date: string;
  status: 'active' | 'withdrawn' | 'completed';
  created_at: string;
  updated_at: string;
}

export interface TeacherModuleProgress {
  id: string;
  teacher_id: string;
  module_id: string;
  completed_date: string | null;
  status: 'not_started' | 'in_progress' | 'completed';
  notes: string;
}

export type SurveyOption = '' | 'a' | 'b' | 'c' | 'd' | 'e';

export interface BaselineSurvey {
  id: string;
  teacher_id: string;
  conducted_by: string;
  survey_date: string;
  participant_code: string;

  // Q1-Q10 About You
  region: string;
  district: string;
  school_name: string;
  school_type: '' | 'public' | 'private' | 'faith_based' | 'other';
  school_setting: '' | 'urban' | 'peri_urban' | 'rural';
  gender: '' | 'female' | 'male' | 'prefer_not_to_say';
  age_range: '' | 'under_25' | '25_to_34' | '35_to_44' | '45_to_54' | '55_plus';
  highest_qualification: string;
  years_experience: '' | '0_to_2' | '3_to_5' | '6_to_10' | '11_to_20' | 'more_than_20';
  grade_levels: string[];

  // Q11-Q30 Teaching Practice
  q11_play_learning: SurveyOption;
  q12_teacher_role: SurveyOption;
  q13_psychological_safety: SurveyOption;
  q14_computational_thinking: SurveyOption;
  q15_child_development: SurveyOption;
  q16_classroom_organisation: SurveyOption;
  q17_local_materials: SurveyOption;
  q18_technology: SurveyOption;
  q19_emotional_support: SurveyOption;
  q20_science_exploration: SurveyOption;
  q21_unexpected_questions: SurveyOption;
  q22_making_construction: SurveyOption;
  q23_conflict_resolution: SurveyOption;
  q24_digital_safety: SurveyOption;
  q25_observation: SurveyOption;
  q26_future_skills: SurveyOption;
  q27_talk_vs_activity: SurveyOption;
  q28_inclusive_environment: SurveyOption;
  q29_outdoor_learning: SurveyOption;
  q30_reflection: SurveyOption;

  // Q31-Q33 Open response
  q31_biggest_challenge: string;
  q32_support_needed: string;
  q33_enjoy_most: string;

  created_at: string;
  updated_at: string;
}

export interface ClassroomObservation {
  id: string;
  teacher_id: string;
  conducted_by: string;
  visit_date: string;
  visit_number: number;
  oq1_classroom_layout: SurveyOption;
  oq2_work_on_display: SurveyOption;
  oq3_teaching_materials: SurveyOption;
  oq4_local_materials: SurveyOption;
  oq5_class_size: SurveyOption;
  oq6_additional_needs: SurveyOption;
  oq7_teacher_position: SurveyOption;
  oq8_questioning: SurveyOption;
  oq9_who_called_on: SurveyOption;
  oq10_incorrect_answers: SurveyOption;
  oq11_children_voices: SurveyOption;
  oq12_peer_interaction: SurveyOption;
  oq13_classroom_routines: SurveyOption;
  oq14_school_support: SurveyOption;
  oq15_teacher_confidence: SurveyOption;
  r1_lesson_planning: number | null;
  r2_learner_engagement: number | null;
  r3_feedback_quality: number | null;
  r4_inclusive_practice: number | null;
  r5_classroom_climate: number | null;
  r6_play_based_learning: number | null;
  observation_notes: string;
  created_at: string;
  updated_at: string;
}

export interface WorkshopSession {
  id: string;
  cohort_id: string;
  module_id: string | null;
  national_trainer_id: string;
  session_date: string;
  week_number: number;
  attendance_count: number;
  session_notes: string;
  status: 'planned' | 'completed' | 'cancelled';
  created_at: string;
}
