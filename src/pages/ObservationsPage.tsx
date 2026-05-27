import { useEffect, useState, useMemo } from 'react';
import {
  Eye, Plus, X, AlertCircle, Search, ChevronRight,
  Calendar, Hash, Trash2, CheckCircle2, Star
} from 'lucide-react';
import { supabase, ClassroomObservation, Teacher, SurveyOption } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface ObsWithTeacher extends ClassroomObservation {
  teachers?: { full_name: string; school_name: string } | null;
}

// ─── OQ question definitions ──────────────────────────────────────────────────

const OBS_QUESTIONS: { key: keyof ClassroomObservation; label: string; section: string; options: string[] }[] = [
  {
    key: 'oq1_classroom_layout', section: 'Physical Environment',
    label: 'Classroom layout',
    options: [
      'a) All children seated in rows facing the front, no activity areas',
      'b) Mostly rows with one or two activity areas at the back or side',
      'c) A mix of seated rows and defined zones for different activities',
      'd) Defined zones (play, reading, making, calm) with rows for one block of teaching',
      'e) Flexible space; children move between zones during the lesson',
    ],
  },
  {
    key: 'oq2_work_on_display', section: 'Physical Environment',
    label: "Children's work on display",
    options: [
      "a) No children's work on the walls",
      "b) Occasional children's work, looks old or unchanging",
      "c) A regular display of children's work, refreshed within the term",
      "d) Children's work and learning journeys displayed and used as a teaching reference",
      "e) Children take pride in their displayed work and refer to it themselves",
    ],
  },
  {
    key: 'oq3_teaching_materials', section: 'Physical Environment',
    label: 'Range of teaching materials visible in the classroom',
    options: [
      'a) Textbook and chalkboard only',
      'b) Textbook, chalkboard, and a small set of basic materials (counters, blocks)',
      'c) A range of materials in one or two zones',
      'd) Materials sorted across multiple zones and accessible to children',
      'e) Rich, child-accessible materials including locally sourced items',
    ],
  },
  {
    key: 'oq4_local_materials', section: 'Physical Environment',
    label: 'Use of local materials in the classroom',
    options: [
      'a) None visible',
      'b) A few items, decoratively',
      'c) Used as supplementary teaching aids alongside the textbook',
      'd) Routinely used as primary teaching materials',
      'e) Children also bring and contribute local materials',
    ],
  },
  {
    key: 'oq5_class_size', section: 'Class Composition',
    label: 'Class size at the visit',
    options: [
      'a) Fewer than 15 children',
      'b) 15 to 25 children',
      'c) 26 to 35 children',
      'd) 36 to 45 children',
      'e) 46 or more children',
    ],
  },
  {
    key: 'oq6_additional_needs', section: 'Class Composition',
    label: 'Children with visible additional needs (physical, sensory, behavioural)',
    options: [
      'a) None visible',
      'b) One or two children',
      'c) A small group (3 to 5)',
      'd) Six or more children',
      'e) Cannot tell from this visit',
    ],
  },
  {
    key: 'oq7_teacher_position', section: 'Teacher Behaviour',
    label: 'Where the teacher spends most of the lesson',
    options: [
      'a) At the front, behind a desk or at the chalkboard',
      'b) At the front, but moving from side to side',
      'c) Moving between the front and one or two children',
      'd) Moving among children, visiting most desks or zones',
      'e) Continuously among children, kneeling or sitting alongside',
    ],
  },
  {
    key: 'oq8_questioning', section: 'Teacher Behaviour',
    label: 'How the teacher uses questions during the observation',
    options: [
      'a) Very few questions; teacher mostly tells',
      'b) Mostly closed questions (yes/no, single right answer)',
      'c) A mix of closed and open questions',
      'd) Mostly open questions inviting extended responses',
      'e) Open questions with wait time and follow-up',
    ],
  },
  {
    key: 'oq9_who_called_on', section: 'Teacher Behaviour',
    label: 'Who the teacher calls on',
    options: [
      'a) Always the same one or two children',
      'b) Mostly the children at the front',
      'c) A spread across the front and middle',
      'd) A spread across the full classroom',
      'e) Includes children who do not put their hand up',
    ],
  },
  {
    key: 'oq10_incorrect_answers', section: 'Teacher Behaviour',
    label: 'How the teacher responds when a child gives an incorrect answer',
    options: [
      'a) Dismisses the answer and moves to the next child',
      "b) Says 'no' or 'wrong' and gives the correct answer",
      'c) Asks the child to try again',
      "d) Asks 'why do you think that?' and explores the thinking",
      'e) Uses the incorrect answer as a teaching moment for the class',
    ],
  },
  {
    key: 'oq11_children_voices', section: "Children's Voice & Routines",
    label: "Children's voices during the observation (relative to teacher's voice)",
    options: [
      'a) Children silent, teacher talking',
      'b) Teacher talking, children responding chorally',
      'c) Teacher talking, occasional individual children speaking',
      'd) Children speaking as much as teacher, in pairs or small groups',
      'e) Children speaking more than teacher; teacher mostly listening and prompting',
    ],
  },
  {
    key: 'oq12_peer_interaction', section: "Children's Voice & Routines",
    label: 'Peer interaction during the observation',
    options: [
      'a) None visible; children work individually',
      'b) Limited; only when teacher prompts',
      'c) Some pair or small group work',
      'd) Regular small group work; children help each other',
      'e) Children spontaneously collaborate and support each other',
    ],
  },
  {
    key: 'oq13_classroom_routines', section: "Children's Voice & Routines",
    label: 'Visible classroom routines (transitions, attention signals, calm corner, etc.)',
    options: [
      'a) No visible routines',
      'b) One visible routine',
      'c) Two or three visible routines',
      'd) Multiple routines visible and children know them',
      'e) Routines are embedded; children initiate and run them',
    ],
  },
  {
    key: 'oq14_school_support', section: 'School Context',
    label: 'School-level support for the teacher',
    options: [
      'a) No visible signs of school-level support',
      'b) Some district posters or curriculum guides visible',
      'c) Headteacher or another teacher visited during the observation',
      'd) Visible peer planning evidence (shared materials, joint timetable)',
      'e) Strong, evident collaborative culture',
    ],
  },
  {
    key: 'oq15_teacher_confidence', section: 'School Context',
    label: "The teacher's overall confidence and presence during the observation",
    options: [
      'a) Visibly anxious or uncertain throughout',
      'b) Some confidence but defers frequently',
      'c) Confident with the content; teacher voice strong',
      'd) Confident, with relaxed warmth toward children',
      'e) Confident, with relaxed warmth, and skilfully reading the room',
    ],
  },
];

const SIMPLE5_KEYS: (keyof ClassroomObservation)[] = [
  'oq7_teacher_position', 'oq8_questioning',
  'oq11_children_voices', 'oq12_peer_interaction', 'oq13_classroom_routines',
];

const RATING_QUESTIONS: { key: keyof ClassroomObservation; label: string; description: string }[] = [
  { key: 'r1_lesson_planning',     label: 'Lesson Planning & Structure',    description: 'How well-planned and clearly structured was the lesson?' },
  { key: 'r2_learner_engagement',  label: 'Learner Engagement',             description: 'How actively engaged were the children throughout the lesson?' },
  { key: 'r3_feedback_quality',    label: 'Quality of Feedback',            description: 'How effectively did the teacher give feedback to individual children?' },
  { key: 'r4_inclusive_practice',  label: 'Inclusive & Differentiated Teaching', description: 'How well did the teacher adapt to diverse learner needs?' },
  { key: 'r5_classroom_climate',   label: 'Classroom Climate',              description: 'How safe, positive, and supportive was the classroom environment?' },
  { key: 'r6_play_based_learning', label: 'Play-Based Learning',            description: 'How well did the teacher integrate play-based approaches?' },
];

const OPTION_LETTERS = ['a', 'b', 'c', 'd', 'e'] as const;

function scoreOption(v: SurveyOption): number {
  if (!v) return 0;
  return OPTION_LETTERS.indexOf(v) + 1;
}

function simpleScore(obs: ObsWithTeacher): number | null {
  const scores = SIMPLE5_KEYS.map(k => scoreOption(obs[k] as SurveyOption)).filter(s => s > 0);
  if (scores.length === 0) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length * 10) / 10;
}

function avgRating(obs: ClassroomObservation): number | null {
  const vals = RATING_QUESTIONS.map(q => obs[q.key] as number | null).filter(v => v != null) as number[];
  if (vals.length === 0) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10;
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function ObservationsPage() {
  const { user } = useAuth();
  const [observations, setObservations] = useState<ObsWithTeacher[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [editingObs, setEditingObs] = useState<ObsWithTeacher | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => { if (user) loadData(); }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    const [obsRes, teachersRes] = await Promise.all([
      supabase.from('classroom_observations').select('*, teachers(full_name, school_name)').order('visit_date', { ascending: false }),
      supabase.from('teachers').select('*').eq('status', 'active').order('full_name'),
    ]);
    setObservations(obsRes.data ?? []);
    setTeachers(teachersRes.data ?? []);
    setLoading(false);
  };

  const filteredTeachers = useMemo(() => {
    const q = search.toLowerCase();
    return teachers.filter(t =>
      !q || t.full_name.toLowerCase().includes(q) || t.school_name.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const teacherObs = useMemo(() =>
    selectedTeacher
      ? observations.filter(o => o.teacher_id === selectedTeacher.id).sort(
          (a, b) => new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime()
        )
      : [],
    [observations, selectedTeacher]
  );

  const obsCountByTeacher = useMemo(() => {
    const map: Record<string, number> = {};
    observations.forEach(o => { map[o.teacher_id] = (map[o.teacher_id] ?? 0) + 1; });
    return map;
  }, [observations]);

  const handleNewObs = () => {
    setEditingObs(null);
    setShowForm(true);
  };

  const handleEditObs = (obs: ObsWithTeacher) => {
    setEditingObs(obs);
    setShowForm(true);
  };

  const handleSaved = () => { loadData(); setShowForm(false); };
  const handleDeleted = () => { loadData(); setShowForm(false); };

  return (
    <div className="flex h-full overflow-hidden">
      {/* ── Left panel: teacher list ── */}
      <div className="w-80 shrink-0 border-r border-slate-100 bg-white flex flex-col">
        <div className="p-4 border-b border-slate-100">
          <h1 className="text-lg font-bold text-slate-900 mb-1">Observations</h1>
          <p className="text-slate-400 text-xs mb-3">Select a teacher to view or add visits</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search teachers..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-colors"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-2">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredTeachers.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm">No teachers found</div>
          ) : (
            <div className="p-2">
              {filteredTeachers.map(t => {
                const count = obsCountByTeacher[t.id] ?? 0;
                const isSelected = selectedTeacher?.id === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTeacher(t)}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all mb-1 ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      isSelected ? 'bg-sky-500 text-white' : 'bg-sky-100 text-sky-700'
                    }`}>
                      {initials(t.full_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                        {t.full_name}
                      </p>
                      <p className={`text-xs truncate ${isSelected ? 'text-sky-200' : 'text-slate-400'}`}>
                        {t.school_name}
                      </p>
                    </div>
                    {count > 0 && (
                      <span className={`text-xs font-semibold rounded-full px-2 py-0.5 shrink-0 ${
                        isSelected ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-500'
                      }`}>
                        {count}
                      </span>
                    )}
                    {isSelected && <ChevronRight className="w-4 h-4 text-sky-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Summary strip */}
        <div className="border-t border-slate-100 p-3 grid grid-cols-2 gap-2 shrink-0">
          <div className="bg-slate-50 rounded-lg p-2 text-center">
            <p className="text-lg font-bold text-slate-700">{observations.length}</p>
            <p className="text-xs text-slate-400">Total visits</p>
          </div>
          <div className="bg-slate-50 rounded-lg p-2 text-center">
            <p className="text-lg font-bold text-sky-600">{new Set(observations.map(o => o.teacher_id)).size}</p>
            <p className="text-xs text-slate-400">Teachers seen</p>
          </div>
        </div>
      </div>

      {/* ── Right panel: teacher detail ── */}
      <div className="flex-1 overflow-y-auto bg-slate-50">
        {!selectedTeacher ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 select-none">
            <Eye className="w-16 h-16 mb-4 opacity-20" />
            <p className="font-semibold text-lg">Select a teacher</p>
            <p className="text-sm mt-1">Choose from the list on the left to view their observation history</p>
          </div>
        ) : (
          <div className="p-6 max-w-4xl mx-auto space-y-6">
            {/* Teacher header */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-sky-100 flex items-center justify-center text-sky-700 text-lg font-bold shrink-0">
                  {initials(selectedTeacher.full_name)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{selectedTeacher.full_name}</h2>
                  <p className="text-slate-500 text-sm">{selectedTeacher.school_name}</p>
                  {(selectedTeacher.district || selectedTeacher.region) && (
                    <p className="text-slate-400 text-xs mt-0.5">
                      {[selectedTeacher.district, selectedTeacher.region].filter(Boolean).join(', ')}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={handleNewObs}
                className="flex items-center gap-2 bg-sky-600 hover:bg-sky-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-sky-600/20 shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add Observation
              </button>
            </div>

            {/* Observation history */}
            {teacherObs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center text-slate-400">
                <Eye className="w-10 h-10 mx-auto mb-3 opacity-20" />
                <p className="font-semibold">No observations yet</p>
                <p className="text-sm mt-1">Click "Add Observation" to record the first visit</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  {teacherObs.length} observation{teacherObs.length !== 1 ? 's' : ''} recorded
                </h3>
                {teacherObs.map(obs => {
                  const s5 = simpleScore(obs);
                  const avgR = avgRating(obs);
                  const answeredOQ = OBS_QUESTIONS.filter(q => obs[q.key as keyof typeof obs] && obs[q.key as keyof typeof obs] !== '').length;
                  return (
                    <div
                      key={obs.id}
                      className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-sky-200 transition-all cursor-pointer"
                      onClick={() => handleEditObs(obs)}
                    >
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-4 mb-4">
                          <div className="flex items-center gap-3">
                            <div className="bg-sky-50 border border-sky-100 rounded-xl p-2.5 text-center min-w-[52px]">
                              <p className="font-bold text-sky-700 text-base leading-none">
                                {new Date(obs.visit_date).getDate()}
                              </p>
                              <p className="text-sky-400 text-xs mt-0.5">
                                {new Date(obs.visit_date).toLocaleString('default', { month: 'short' })}
                              </p>
                              <p className="text-sky-300 text-xs">
                                {new Date(obs.visit_date).getFullYear()}
                              </p>
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">
                                Visit {obs.visit_number}
                              </p>
                              <div className="flex items-center gap-1 text-slate-400 text-xs mt-0.5">
                                <Hash className="w-3 h-3" />
                                {answeredOQ}/{OBS_QUESTIONS.length} OQ items answered
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {s5 !== null && (
                              <div className="text-center bg-slate-50 rounded-xl px-3 py-2">
                                <p className={`text-lg font-bold leading-none ${s5 >= 4 ? 'text-teal-600' : s5 >= 3 ? 'text-amber-500' : 'text-slate-500'}`}>
                                  {s5}/5
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">Simple 5</p>
                              </div>
                            )}
                            {avgR !== null && (
                              <div className="text-center bg-slate-50 rounded-xl px-3 py-2">
                                <p className={`text-lg font-bold leading-none ${avgR >= 7 ? 'text-teal-600' : avgR >= 5 ? 'text-amber-500' : 'text-slate-500'}`}>
                                  {avgR}/10
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">Avg rating</p>
                              </div>
                            )}
                            <ChevronRight className="w-5 h-5 text-slate-300" />
                          </div>
                        </div>

                        {/* Rating bars */}
                        {RATING_QUESTIONS.some(q => obs[q.key] != null) && (
                          <div className="grid grid-cols-3 gap-2">
                            {RATING_QUESTIONS.map(q => {
                              const val = obs[q.key] as number | null;
                              if (val == null) return null;
                              return (
                                <div key={q.key as string} className="bg-slate-50 rounded-lg px-3 py-2">
                                  <p className="text-xs text-slate-500 truncate mb-1">{q.label}</p>
                                  <div className="flex items-center gap-1.5">
                                    <div className="flex-1 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all ${val >= 7 ? 'bg-teal-500' : val >= 5 ? 'bg-amber-400' : 'bg-red-400'}`}
                                        style={{ width: `${val * 10}%` }}
                                      />
                                    </div>
                                    <span className="text-xs font-bold text-slate-700 shrink-0">{val}</span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {obs.observation_notes && (
                          <p className="text-sm text-slate-500 mt-3 italic leading-relaxed line-clamp-2">
                            "{obs.observation_notes}"
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Observation form slide-over ── */}
      {showForm && selectedTeacher && (
        <ObservationForm
          observation={editingObs}
          teacher={selectedTeacher}
          existingCount={observations.filter(o => o.teacher_id === selectedTeacher.id && o.id !== editingObs?.id).length}
          onClose={() => setShowForm(false)}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}

// ─── Observation form (full-height side panel) ────────────────────────────────

interface ObservationFormProps {
  observation: ObsWithTeacher | null;
  teacher: Teacher;
  existingCount: number;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

const BLANK_OBS = {
  visit_date: new Date().toISOString().split('T')[0],
  visit_number: 1,
  oq1_classroom_layout: '' as SurveyOption,
  oq2_work_on_display: '' as SurveyOption,
  oq3_teaching_materials: '' as SurveyOption,
  oq4_local_materials: '' as SurveyOption,
  oq5_class_size: '' as SurveyOption,
  oq6_additional_needs: '' as SurveyOption,
  oq7_teacher_position: '' as SurveyOption,
  oq8_questioning: '' as SurveyOption,
  oq9_who_called_on: '' as SurveyOption,
  oq10_incorrect_answers: '' as SurveyOption,
  oq11_children_voices: '' as SurveyOption,
  oq12_peer_interaction: '' as SurveyOption,
  oq13_classroom_routines: '' as SurveyOption,
  oq14_school_support: '' as SurveyOption,
  oq15_teacher_confidence: '' as SurveyOption,
  r1_lesson_planning: null as number | null,
  r2_learner_engagement: null as number | null,
  r3_feedback_quality: null as number | null,
  r4_inclusive_practice: null as number | null,
  r5_classroom_climate: null as number | null,
  r6_play_based_learning: null as number | null,
  observation_notes: '',
};

function ObservationForm({ observation, teacher, existingCount, onClose, onSaved, onDeleted }: ObservationFormProps) {
  const { profile } = useAuth();
  const [form, setForm] = useState({
    ...BLANK_OBS,
    visit_number: existingCount + 1,
    ...(observation ? {
      visit_date: observation.visit_date,
      visit_number: observation.visit_number,
      oq1_classroom_layout: observation.oq1_classroom_layout,
      oq2_work_on_display: observation.oq2_work_on_display,
      oq3_teaching_materials: observation.oq3_teaching_materials,
      oq4_local_materials: observation.oq4_local_materials,
      oq5_class_size: observation.oq5_class_size,
      oq6_additional_needs: observation.oq6_additional_needs,
      oq7_teacher_position: observation.oq7_teacher_position,
      oq8_questioning: observation.oq8_questioning,
      oq9_who_called_on: observation.oq9_who_called_on,
      oq10_incorrect_answers: observation.oq10_incorrect_answers,
      oq11_children_voices: observation.oq11_children_voices,
      oq12_peer_interaction: observation.oq12_peer_interaction,
      oq13_classroom_routines: observation.oq13_classroom_routines,
      oq14_school_support: observation.oq14_school_support,
      oq15_teacher_confidence: observation.oq15_teacher_confidence,
      r1_lesson_planning: observation.r1_lesson_planning,
      r2_learner_engagement: observation.r2_learner_engagement,
      r3_feedback_quality: observation.r3_feedback_quality,
      r4_inclusive_practice: observation.r4_inclusive_practice,
      r5_classroom_climate: observation.r5_classroom_climate,
      r6_play_based_learning: observation.r6_play_based_learning,
      observation_notes: observation.observation_notes,
    } : {}),
  });

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const setField = (name: string, value: unknown) =>
    setForm(f => ({ ...f, [name]: value }));

  const answeredCount = OBS_QUESTIONS.filter(q => {
    const v = form[q.key as keyof typeof form];
    return v && v !== '';
  }).length;

  const handleSubmit = async () => {
    setSaving(true);
    setError('');

    let trainerId = profile?.id;
    if (!trainerId) {
      const { data: { user } } = await supabase.auth.getUser();
      trainerId = user?.id;
    }
    if (!trainerId) { setError('Not authenticated.'); setSaving(false); return; }

    const payload = { ...form, teacher_id: teacher.id, conducted_by: trainerId };

    const { error: err } = observation
      ? await supabase.from('classroom_observations').update(payload).eq('id', observation.id)
      : await supabase.from('classroom_observations').insert(payload);

    if (err) { setError(err.message); setSaving(false); return; }
    onSaved();
  };

  const handleDelete = async () => {
    if (!observation) return;
    setDeleting(true);
    const { error: err } = await supabase.from('classroom_observations').delete().eq('id', observation.id);
    if (err) { setError(err.message); setDeleting(false); setConfirmDelete(false); return; }
    onDeleted();
  };

  let currentSection = '';

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/40" onClick={onClose} />

      {/* Panel */}
      <div className="w-full max-w-2xl bg-white shadow-2xl flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <div>
            <h2 className="font-bold text-slate-900 text-lg">
              {observation ? `Edit Visit ${observation.visit_number}` : 'New Observation'}
            </h2>
            <p className="text-slate-400 text-sm">{teacher.full_name} — {teacher.school_name}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-5 space-y-6">

            {/* Visit meta */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Visit Date</label>
                <input
                  type="date"
                  value={form.visit_date}
                  onChange={e => setField('visit_date', e.target.value)}
                  className="field"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Visit Number</label>
                <input
                  type="number"
                  min={1}
                  value={form.visit_number}
                  onChange={e => setField('visit_number', Number(e.target.value))}
                  className="field"
                />
              </div>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all"
                  style={{ width: `${Math.round((answeredCount / OBS_QUESTIONS.length) * 100)}%` }}
                />
              </div>
              <span className="text-xs text-slate-400 shrink-0">{answeredCount}/{OBS_QUESTIONS.length} OQ items</span>
            </div>

            {/* ── Section: 1-10 Ratings ── */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Star className="w-4 h-4 text-amber-500" />
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Ratings (1 = low, 10 = high)</h3>
              </div>
              <div className="space-y-4">
                {RATING_QUESTIONS.map(q => {
                  const val = form[q.key as keyof typeof form] as number | null;
                  return (
                    <div key={q.key as string} className="bg-slate-50 rounded-xl p-4">
                      <div className="flex items-start justify-between gap-4 mb-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{q.label}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{q.description}</p>
                        </div>
                        <div className={`text-2xl font-bold shrink-0 w-10 text-right ${
                          val == null ? 'text-slate-300' : val >= 7 ? 'text-teal-600' : val >= 5 ? 'text-amber-500' : 'text-red-500'
                        }`}>
                          {val ?? '—'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setField(q.key as string, val === n ? null : n)}
                            className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all ${
                              val === n
                                ? n >= 7 ? 'bg-teal-500 text-white shadow-sm' : n >= 5 ? 'bg-amber-400 text-white shadow-sm' : 'bg-red-400 text-white shadow-sm'
                                : 'bg-white border border-slate-200 text-slate-500 hover:border-sky-300 hover:text-sky-600'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-xs text-slate-300 mt-1 px-0.5">
                        <span>Needs support</span>
                        <span>Excellent</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── OQ Questions ── */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <Eye className="w-4 h-4 text-sky-500" />
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Observation Indicators (OQ1–OQ15)</h3>
              </div>
              <div className="space-y-3">
                {OBS_QUESTIONS.map((q, idx) => {
                  const showSection = q.section !== currentSection;
                  if (showSection) currentSection = q.section;
                  return (
                    <div key={q.key as string}>
                      {showSection && (
                        <p className="text-xs font-bold text-sky-600 uppercase tracking-wider mb-2 pt-2">{q.section}</p>
                      )}
                      <OptionQuestion
                        num={idx + 1}
                        label={q.label}
                        options={q.options}
                        value={form[q.key as keyof typeof form] as SurveyOption}
                        onChange={v => setField(q.key as string, v)}
                        isSimple5={SIMPLE5_KEYS.includes(q.key)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Observation Notes</label>
              <textarea
                value={form.observation_notes}
                onChange={e => setField('observation_notes', e.target.value)}
                rows={4}
                className="field resize-none"
                placeholder="Classroom context, notable moments, follow-up actions..."
              />
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 shrink-0 space-y-3">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 text-xs px-3 py-2.5 rounded-xl border border-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {observation && confirmDelete && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              <p className="font-semibold mb-1">Delete Visit {observation.visit_number}?</p>
              <p className="text-xs text-red-500 mb-3">This will permanently remove this observation record.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="flex-1 py-2 border border-red-200 bg-white rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors">
                  Cancel
                </button>
                <button type="button" onClick={handleDelete} disabled={deleting} className="flex-1 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors">
                  {deleting ? 'Deleting...' : 'Yes, delete'}
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            {observation && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 px-3 py-2.5 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-xl text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
            >
              {saving ? 'Saving...' : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  {observation ? 'Save Changes' : 'Save Observation'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Option question component ────────────────────────────────────────────────

function OptionQuestion({ num, label, options, value, onChange, isSimple5 = false }: {
  num: number;
  label: string;
  options: string[];
  value: SurveyOption;
  onChange: (v: SurveyOption) => void;
  isSimple5?: boolean;
}) {
  return (
    <div className={`bg-white rounded-xl border p-4 space-y-2.5 ${isSimple5 ? 'border-sky-200' : 'border-slate-100'}`}>
      <div className="flex items-start gap-2">
        <p className="text-sm font-semibold text-slate-800 flex-1">OQ{num}. {label}</p>
        {isSimple5 && (
          <span className="shrink-0 text-xs font-semibold text-sky-600 bg-sky-50 border border-sky-200 rounded-full px-2 py-0.5">Simple 5</span>
        )}
      </div>
      <div className="space-y-1.5">
        {options.map(opt => {
          const letter = opt[0] as SurveyOption;
          const selected = value === letter;
          return (
            <button
              key={letter}
              type="button"
              onClick={() => onChange(selected ? '' : letter)}
              className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors border ${
                selected
                  ? 'bg-sky-50 border-sky-200 text-sky-800'
                  : 'bg-slate-50 border-transparent text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                selected ? 'border-sky-500 bg-sky-500 text-white' : 'border-slate-300 text-slate-400'
              }`}>
                {letter.toUpperCase()}
              </span>
              <span className="leading-snug">{opt.slice(3)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
