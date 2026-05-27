import { useEffect, useState } from 'react';
import {
  ClipboardList, Plus, X, AlertCircle, Search,
  GraduationCap, ChevronRight, ChevronLeft, CheckCircle2,
  User, BookOpen
} from 'lucide-react';
import { supabase, BaselineSurvey, Teacher, SurveyOption } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface SurveyWithTeacher extends BaselineSurvey {
  teachers?: { full_name: string; school_name: string } | null;
}

const GHANA_REGIONS = [
  'Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra',
  'North East','Northern','Oti','Savannah','Upper East','Upper West','Volta',
  'Western','Western North',
];

const GRADE_LEVEL_OPTIONS = ['KG1','KG2','Primary 1','Primary 2','Primary 3','Multiple grades'];

const PRACTICE_QUESTIONS: { key: keyof BaselineSurvey; label: string; section: string; options: string[] }[] = [
  {
    key: 'q11_play_learning', section: 'Section 1: Your Teaching',
    label: 'I use play as a way for children to learn:',
    options: [
      'a) I plan play-based activities linked to learning goals',
      'b) Play is for break time, not learning time',
      'c) I design play-based learning and help colleagues integrate play too',
      'd) I use play occasionally as a reward or filler',
      'e) Play is central to how I teach most days',
    ],
  },
  {
    key: 'q12_teacher_role', section: 'Section 1: Your Teaching',
    label: 'I see my role as:',
    options: [
      'a) Designing learning experiences based on what children need',
      'b) Delivering the curriculum as written',
      'c) Designing experiences and coaching colleagues to do the same',
      'd) Consistently designing experiences and adapting to my learners',
      'e) Mainly following the curriculum with some of my own ideas',
    ],
  },
  {
    key: 'q13_psychological_safety', section: 'Section 1: Your Teaching',
    label: 'Children in my class feel safe to try new things and make mistakes:',
    options: [
      'a) Most children feel comfortable trying even if they get it wrong',
      'b) Children are careful to avoid making mistakes',
      'c) I create safety for risk-taking and mentor others in doing the same',
      'd) Some children are willing to try but many are cautious',
      'e) Making mistakes is celebrated as part of learning',
    ],
  },
  {
    key: 'q14_computational_thinking', section: 'Section 1: Your Teaching',
    label: 'I am aware of what "computational thinking" means in early childhood:',
    options: [
      'a) I understand the basics, sorting, sequencing, patterns, problem-solving',
      'b) I have never heard this term',
      'c) I can explain computational thinking and help colleagues apply it',
      'd) I have heard it but do not understand how it applies',
      'e) I use these ideas deliberately in my teaching',
    ],
  },
  {
    key: 'q15_child_development', section: 'Section 1: Your Teaching',
    label: 'I understand how children aged 4 to 8 develop physically, emotionally and intellectually:',
    options: [
      'a) I can explain child development to colleagues and guide their practice',
      'b) I have a good understanding and use it in my planning',
      'c) I have very little knowledge of child development',
      'd) I apply child development knowledge confidently every day',
      'e) I know the basics but not in detail',
    ],
  },
  {
    key: 'q16_classroom_organisation', section: 'Section 2: Your Classroom Practice',
    label: 'My classroom is organised to support different types of learning:',
    options: [
      'a) I have areas for different activities (reading, play, group work)',
      'b) All children face the front in rows',
      'c) I design effective learning spaces and advise colleagues on theirs',
      'd) I have tried different arrangements but usually return to rows',
      'e) Children help organise the space and move freely between areas',
    ],
  },
  {
    key: 'q17_local_materials', section: 'Section 2: Your Classroom Practice',
    label: 'I use materials available locally (bottles, stones, sticks, seeds, fabric) for learning:',
    options: [
      'a) I deliberately collect and prepare local materials for learning',
      'b) My classroom is rich with local materials and children help collect them',
      'c) I rely mainly on the textbook and chalkboard',
      'd) I organise material collection and share resource ideas across the school',
      'e) I use local materials when I happen to have them',
    ],
  },
  {
    key: 'q18_technology', section: 'Section 2: Your Classroom Practice',
    label: 'I use any form of technology (phone, radio, projector, computer) in my teaching:',
    options: [
      'a) Sometimes, I show videos or use apps with children',
      'b) Never, I have no access or do not know how',
      'c) I integrate technology strategically and support colleagues with it',
      'd) Regularly, technology is part of my teaching routine',
      'e) Rarely, I use my phone for personal tasks only',
    ],
  },
  {
    key: 'q19_emotional_support', section: 'Section 2: Your Classroom Practice',
    label: 'When a child is upset or withdrawn in my class:',
    options: [
      'a) I have strategies to help them feel safe and re-engage',
      'b) I ask them to sit quietly until they are ready',
      'c) I model emotional support and help colleagues develop their own strategies',
      'd) I check on them when I have time',
      'e) I have daily routines that help all children manage their emotions',
    ],
  },
  {
    key: 'q20_science_exploration', section: 'Section 2: Your Classroom Practice',
    label: 'Children explore scientific ideas (water, plants, weather, animals) through hands-on activities:',
    options: [
      'a) Regularly, I plan science exploration activities',
      'b) I develop science activities and help colleagues plan theirs',
      'c) Rarely, science is not a focus at this age',
      'd) Science inquiry is woven into daily classroom life',
      'e) Occasionally when the topic comes up',
    ],
  },
  {
    key: 'q21_unexpected_questions', section: "Section 3: Children's Learning",
    label: 'When children ask unexpected questions during a lesson:',
    options: [
      'a) I use their questions to extend the learning',
      'b) I redirect them to the topic we are covering',
      'c) I model inquiry-based responses and coach others in this approach',
      'd) I answer briefly and continue with my plan',
      "e) I regularly build on children's curiosity in my teaching",
    ],
  },
  {
    key: 'q22_making_construction', section: "Section 3: Children's Learning",
    label: 'Children build, construct or make things in my class:',
    options: [
      'a) Regularly, building and making are planned into learning',
      'b) There is no time or space for making activities',
      'c) I lead making activities and mentor colleagues in design-based learning',
      'd) Children design, build, test and improve their creations',
      'e) Occasionally during art or free time',
    ],
  },
  {
    key: 'q23_conflict_resolution', section: "Section 3: Children's Learning",
    label: 'When children have a disagreement:',
    options: [
      'a) I guide them to talk about what happened and find a solution',
      'b) I stop it and tell them the rule',
      'c) I have developed conflict resolution approaches that colleagues also use',
      'd) Children use strategies I have taught them to resolve conflicts',
      'e) I separate them and move on',
    ],
  },
  {
    key: 'q24_digital_safety', section: "Section 3: Children's Learning",
    label: 'I understand the risks children face online or with digital devices:',
    options: [
      'a) I can identify the main risks and talk to children about safety',
      'b) I have not thought about this',
      'c) I lead digital safety awareness in my school community',
      'd) I actively teach digital safety and model safe practices',
      'e) I know there are risks but not the details',
    ],
  },
  {
    key: 'q25_observation', section: "Section 3: Children's Learning",
    label: 'I observe children during activities to understand how they learn:',
    options: [
      'a) I observe regularly and use it to plan next steps',
      "b) I use observation data to guide my team's planning",
      'c) I rarely observe, I focus on delivering the lesson',
      'd) Observation is a core part of my daily practice',
      'e) I notice things but do not record them',
    ],
  },
  {
    key: 'q26_future_skills', section: 'Section 4: Looking Ahead',
    label: 'When I think about what children need for the future:',
    options: [
      'a) I regularly plan for creativity, communication and thinking skills',
      'b) I help colleagues understand and plan for future skills',
      'c) I focus on reading, writing and numbers',
      'd) Future skills are part of everything I plan',
      'e) I include some problem-solving and group work',
    ],
  },
  {
    key: 'q27_talk_vs_activity', section: 'Section 4: Looking Ahead',
    label: 'My lessons mainly involve me talking and children listening:',
    options: [
      'a) Yes, I explain and they practise what I showed them',
      'b) About half and half, I mix talking with activities',
      'c) My classroom is learner-led and I help others move this way too',
      'd) Mostly, but I ask questions to check understanding',
      'e) Children are active for most of the lesson',
    ],
  },
  {
    key: 'q28_inclusive_environment', section: 'Section 4: Looking Ahead',
    label: 'My classroom environment works for all children, including those with additional needs:',
    options: [
      'a) I have made some adjustments for children who need them',
      'b) I design inclusive environments and support colleagues in adapting theirs',
      'c) I have not thought about this',
      'd) I regularly review and adapt the environment to include every child',
      'e) I try but the physical space makes it difficult',
    ],
  },
  {
    key: 'q29_outdoor_learning', section: 'Section 4: Looking Ahead',
    label: 'I take learning outside the classroom:',
    options: [
      'a) Regularly, I plan outdoor learning linked to topics',
      'b) I plan outdoor learning for my class and help colleagues use outdoor spaces',
      'c) Children stay in the classroom for all learning',
      'd) The outdoor space is an extension of my classroom used daily',
      'e) Occasionally for specific activities',
    ],
  },
  {
    key: 'q30_reflection', section: 'Section 4: Looking Ahead',
    label: 'After a lesson, I think about what went well and what I would change:',
    options: [
      'a) Often, I notice patterns in my teaching',
      'b) I reflect systematically and share insights with colleagues',
      'c) Rarely, I move on to the next lesson',
      'd) Always, I keep notes and adjust my plans',
      'e) Sometimes, if something went wrong',
    ],
  },
];

// ─── Main page ────────────────────────────────────────────────────────────────

export default function BaselinePage() {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState<SurveyWithTeacher[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<SurveyWithTeacher | null>(null);

  useEffect(() => { if (user) loadData(); }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    const [surveysRes, teachersRes] = await Promise.all([
      supabase.from('baseline_surveys').select('*, teachers(full_name, school_name)').order('survey_date', { ascending: false }),
      supabase.from('teachers').select('*').eq('status', 'active').order('full_name'),
    ]);
    setSurveys(surveysRes.data ?? []);
    setTeachers(teachersRes.data ?? []);
    setLoading(false);
  };

  const surveyed = new Set(surveys.map(s => s.teacher_id));
  const unsurveyed = teachers.filter(t => !surveyed.has(t.id));

  const filtered = surveys.filter(s => {
    if (!search) return true;
    return s.teachers?.full_name.toLowerCase().includes(search.toLowerCase()) ||
      s.teachers?.school_name.toLowerCase().includes(search.toLowerCase());
  });

  const completionScore = (s: SurveyWithTeacher) => {
    const answered = PRACTICE_QUESTIONS.filter(q => {
      const val = s[q.key];
      return val && val !== '';
    }).length;
    return Math.round((answered / PRACTICE_QUESTIONS.length) * 100);
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Baseline Surveys</h1>
          <p className="text-slate-500 text-sm mt-1">Ghana Teacher Baseline Survey — one-time intake per teacher</p>
        </div>
        <button
          onClick={() => { setSelected(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-teal-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Survey</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
          <p className="text-3xl font-bold text-teal-600">{surveys.length}</p>
          <p className="text-slate-400 text-xs mt-1">Surveyed</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
          <p className="text-3xl font-bold text-amber-500">{unsurveyed.length}</p>
          <p className="text-slate-400 text-xs mt-1">Pending</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 text-center">
          <p className="text-3xl font-bold text-slate-700">
            {teachers.length > 0 ? Math.round((surveys.length / teachers.length) * 100) : 0}%
          </p>
          <p className="text-slate-400 text-xs mt-1">Coverage</p>
        </div>
      </div>

      {/* Pending */}
      {unsurveyed.length > 0 && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <p className="text-amber-800 font-semibold text-sm">{unsurveyed.length} teacher{unsurveyed.length > 1 ? 's' : ''} not yet surveyed</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {unsurveyed.slice(0, 8).map(t => (
              <button
                key={t.id}
                onClick={() => { setSelected(null); setShowForm(true); }}
                className="flex items-center gap-1.5 bg-white border border-amber-200 rounded-lg px-2.5 py-1 text-xs text-amber-700 hover:bg-amber-100 transition-colors"
              >
                <GraduationCap className="w-3 h-3" />
                {t.full_name}
              </button>
            ))}
            {unsurveyed.length > 8 && (
              <span className="text-amber-600 text-xs py-1">+{unsurveyed.length - 8} more</span>
            )}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search by teacher name or school..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-colors"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">{search ? 'No surveys match your search' : 'No surveys recorded yet'}</p>
          <p className="text-sm mt-1">Start collecting baseline data by clicking "New Survey"</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(s => {
            const score = completionScore(s);
            return (
              <div
                key={s.id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm px-4 py-3.5 flex items-center gap-4 hover:border-teal-200 transition-colors cursor-pointer"
                onClick={() => { setSelected(s); setShowForm(true); }}
              >
                <div className="w-9 h-9 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold shrink-0">
                  {s.teachers?.full_name.split(' ').map((n: string) => n[0]).join('').slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm truncate">{s.teachers?.full_name}</p>
                  <p className="text-slate-400 text-xs truncate">{s.teachers?.school_name}{s.region ? ` · ${s.region}` : ''}</p>
                </div>
                <div className="hidden sm:flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Practice</p>
                    <p className={`text-xs font-semibold ${score === 100 ? 'text-teal-600' : score >= 50 ? 'text-amber-600' : 'text-slate-400'}`}>{score}%</p>
                  </div>
                  <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${score === 100 ? 'bg-teal-500' : 'bg-amber-400'}`} style={{ width: `${score}%` }} />
                  </div>
                </div>
                <div className="text-slate-400 text-xs shrink-0 hidden md:block">
                  {new Date(s.survey_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <SurveyModal
          survey={selected}
          teachers={teachers}
          onClose={() => setShowForm(false)}
          onSaved={loadData}
        />
      )}
    </div>
  );
}

// ─── Survey modal ─────────────────────────────────────────────────────────────

type Tab = 'about' | 'practice' | 'words';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'about', label: 'About You', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'practice', label: 'Teaching Practice', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'words', label: 'In Your Words', icon: <ClipboardList className="w-3.5 h-3.5" /> },
];

interface SurveyModalProps {
  survey: SurveyWithTeacher | null;
  teachers: Teacher[];
  onClose: () => void;
  onSaved: () => void;
}

function SurveyModal({ survey, teachers, onClose, onSaved }: SurveyModalProps) {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('about');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const blank = {
    teacher_id: '',
    survey_date: new Date().toISOString().split('T')[0],
    participant_code: '',
    region: '', district: '', school_name: '',
    school_type: '' as const, school_setting: '' as const,
    gender: '' as const, age_range: '' as const, highest_qualification: '',
    years_experience: '' as const, grade_levels: [] as string[],
    q11_play_learning: '' as SurveyOption, q12_teacher_role: '' as SurveyOption,
    q13_psychological_safety: '' as SurveyOption, q14_computational_thinking: '' as SurveyOption,
    q15_child_development: '' as SurveyOption, q16_classroom_organisation: '' as SurveyOption,
    q17_local_materials: '' as SurveyOption, q18_technology: '' as SurveyOption,
    q19_emotional_support: '' as SurveyOption, q20_science_exploration: '' as SurveyOption,
    q21_unexpected_questions: '' as SurveyOption, q22_making_construction: '' as SurveyOption,
    q23_conflict_resolution: '' as SurveyOption, q24_digital_safety: '' as SurveyOption,
    q25_observation: '' as SurveyOption, q26_future_skills: '' as SurveyOption,
    q27_talk_vs_activity: '' as SurveyOption, q28_inclusive_environment: '' as SurveyOption,
    q29_outdoor_learning: '' as SurveyOption, q30_reflection: '' as SurveyOption,
    q31_biggest_challenge: '', q32_support_needed: '', q33_enjoy_most: '',
  };

  const [form, setForm] = useState({ ...blank, ...(survey ?? {}) });

  const setField = (name: string, value: unknown) =>
    setForm(f => ({ ...f, [name]: value }));

  const toggleGrade = (g: string) =>
    setForm(f => ({
      ...f,
      grade_levels: f.grade_levels.includes(g)
        ? f.grade_levels.filter((x: string) => x !== g)
        : [...f.grade_levels, g],
    }));

  const handleSubmit = async () => {
    if (!form.teacher_id) { setError('Please select a teacher'); setTab('about'); return; }
    setSaving(true);
    setError('');

    let trainerId = profile?.id;
    if (!trainerId) {
      const { data: { user } } = await supabase.auth.getUser();
      trainerId = user?.id;
    }
    if (!trainerId) { setError('Not authenticated.'); setSaving(false); return; }

    const payload = { ...form, conducted_by: trainerId };

    if (survey) {
      const { error: err } = await supabase.from('baseline_surveys').update(payload).eq('id', survey.id);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from('baseline_surveys').insert(payload);
      if (err) { setError(err.message); setSaving(false); return; }
    }

    onSaved();
    onClose();
  };

  const tabIndex = TABS.findIndex(t => t.id === tab);

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-2xl flex flex-col" style={{ maxHeight: '92vh' }}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-slate-100 shrink-0">
          <div>
            <h2 className="font-bold text-slate-900">{survey ? 'Edit Baseline Survey' : 'New Baseline Survey'}</h2>
            <p className="text-slate-400 text-xs mt-0.5">Ghana Teacher Baseline Survey v3 — Confidential</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex border-b border-slate-100 px-5 shrink-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
                tab === t.id ? 'border-teal-500 text-teal-600' : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {t.icon}{t.label}
            </button>
          ))}
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
          {tab === 'about' && <AboutSection form={form} setField={setField} teachers={teachers} toggleGrade={toggleGrade} />}
          {tab === 'practice' && <PracticeSection form={form} setField={setField} />}
          {tab === 'words' && <WordsSection form={form} setField={setField} />}
        </div>

        <div className="px-5 py-4 border-t border-slate-100 shrink-0">
          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 text-xs px-3 py-2 rounded-xl border border-red-100 mb-3">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
          <div className="flex items-center gap-3">
            <div className="flex gap-1 mr-auto">
              {TABS.map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`w-2 h-2 rounded-full transition-colors ${tab === t.id ? 'bg-teal-500' : 'bg-slate-200'}`}
                />
              ))}
            </div>
            {tabIndex > 0 && (
              <button onClick={() => setTab(TABS[tabIndex - 1].id)}
                className="flex items-center gap-1 px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" /> Back
              </button>
            )}
            {tab !== 'words' ? (
              <button onClick={() => setTab(TABS[tabIndex + 1].id)}
                className="flex items-center gap-1 px-4 py-2 bg-teal-500 hover:bg-teal-400 text-white rounded-xl text-sm font-medium transition-colors"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleSubmit} disabled={saving}
                className="px-5 py-2 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors"
              >
                {saving ? 'Saving...' : survey ? 'Save Changes' : 'Save Survey'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Tab sections ─────────────────────────────────────────────────────────────

function AboutSection({ form, setField, teachers, toggleGrade }: {
  form: Record<string, unknown>;
  setField: (k: string, v: unknown) => void;
  teachers: Teacher[];
  toggleGrade: (g: string) => void;
}) {
  const chg = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setField(e.target.name, e.target.value);

  return (
    <div className="space-y-4">
      <div className="bg-slate-50 rounded-xl px-4 py-3 text-xs text-slate-500 leading-relaxed">
        This survey asks about you and your current teaching practice. There are no right or wrong answers.
        Your individual responses are confidential and will not be shared with your school or supervisors.
        <span className="font-medium text-slate-600 block mt-1">33 questions — most people complete in 12 to 15 minutes.</span>
      </div>

      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Administration Details</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Teacher *</label>
            <select name="teacher_id" value={form.teacher_id as string} onChange={chg} className="field" required>
              <option value="">Select teacher...</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name} — {t.school_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Survey Date</label>
            <input type="date" name="survey_date" value={form.survey_date as string} onChange={chg} className="field" />
          </div>
        </div>
        <div className="mt-3">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5">Participant Code</label>
          <input type="text" name="participant_code" value={form.participant_code as string} onChange={chg} className="field" placeholder="e.g. NT-001-T-045" />
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">About You (Q1–Q10)</p>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q1. Region</label>
            <select name="region" value={form.region as string} onChange={chg} className="field">
              <option value="">Select region...</option>
              {GHANA_REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q2. District</label>
            <input type="text" name="district" value={form.district as string} onChange={chg} className="field" placeholder="Enter district..." />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q3. School name</label>
            <input type="text" name="school_name" value={form.school_name as string} onChange={chg} className="field" placeholder="Enter school name..." />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q4. School type</label>
              <select name="school_type" value={form.school_type as string} onChange={chg} className="field">
                <option value="">Select...</option>
                <option value="public">Public</option>
                <option value="private">Private</option>
                <option value="faith_based">Faith-based</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q5. School setting</label>
              <select name="school_setting" value={form.school_setting as string} onChange={chg} className="field">
                <option value="">Select...</option>
                <option value="urban">Urban</option>
                <option value="peri_urban">Peri-urban</option>
                <option value="rural">Rural</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q6. Gender</label>
              <select name="gender" value={form.gender as string} onChange={chg} className="field">
                <option value="">Select...</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q7. Age range</label>
              <select name="age_range" value={form.age_range as string} onChange={chg} className="field">
                <option value="">Select...</option>
                <option value="under_25">Under 25</option>
                <option value="25_to_34">25 to 34</option>
                <option value="35_to_44">35 to 44</option>
                <option value="45_to_54">45 to 54</option>
                <option value="55_plus">55 plus</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q8. Highest teaching qualification</label>
            <select name="highest_qualification" value={form.highest_qualification as string} onChange={chg} className="field">
              <option value="">Select...</option>
              <option value="no_formal">No formal teaching qualification</option>
              <option value="certificate">Certificate in Education</option>
              <option value="diploma">Diploma in Education</option>
              <option value="bachelors">Bachelor's degree</option>
              <option value="masters_plus">Master's degree or above</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q9. Years of teaching experience</label>
            <select name="years_experience" value={form.years_experience as string} onChange={chg} className="field">
              <option value="">Select...</option>
              <option value="0_to_2">0 to 2</option>
              <option value="3_to_5">3 to 5</option>
              <option value="6_to_10">6 to 10</option>
              <option value="11_to_20">11 to 20</option>
              <option value="more_than_20">More than 20</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Q10. Grade levels you currently teach (tick all that apply)</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {GRADE_LEVEL_OPTIONS.map(g => {
                const checked = (form.grade_levels as string[]).includes(g);
                return (
                  <button key={g} type="button" onClick={() => toggleGrade(g)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      checked ? 'bg-teal-500 text-white border-teal-500' : 'bg-white text-slate-600 border-slate-200 hover:border-teal-300'
                    }`}
                  >
                    {checked && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PracticeSection({ form, setField }: {
  form: Record<string, unknown>;
  setField: (k: string, v: unknown) => void;
}) {
  let currentSection = '';
  return (
    <div className="space-y-6">
      <div className="bg-slate-50 rounded-xl px-4 py-3 text-xs text-slate-500 leading-relaxed">
        For each question, select the one option (a to e) that best describes your current practice.
      </div>
      {PRACTICE_QUESTIONS.map((q, idx) => {
        const showSection = q.section !== currentSection;
        if (showSection) currentSection = q.section;
        return (
          <div key={q.key as string}>
            {showSection && (
              <p className="text-xs font-bold text-teal-600 uppercase tracking-wider mb-3 pt-1">{q.section}</p>
            )}
            <OptionQuestion
              num={idx + 11}
              label={q.label}
              options={q.options}
              value={form[q.key as string] as SurveyOption}
              onChange={v => setField(q.key as string, v)}
            />
          </div>
        );
      })}
    </div>
  );
}

function WordsSection({ form, setField }: {
  form: Record<string, unknown>;
  setField: (k: string, v: unknown) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="bg-slate-50 rounded-xl px-4 py-3 text-xs text-slate-500 leading-relaxed">
        Please answer in your own words. There is no right or wrong answer — we want to hear from you.
      </div>
      {[
        { key: 'q31_biggest_challenge', num: 31, label: 'What is the biggest challenge you face in your classroom?' },
        { key: 'q32_support_needed', num: 32, label: 'What kind of support would help you most as a teacher?' },
        { key: 'q33_enjoy_most', num: 33, label: 'What do you enjoy most about teaching young children?' },
      ].map(q => (
        <div key={q.key} className="bg-white rounded-xl border border-slate-100 p-4">
          <p className="text-sm font-semibold text-slate-800 mb-3">Q{q.num}. {q.label}</p>
          <textarea
            value={form[q.key] as string}
            onChange={e => setField(q.key, e.target.value)}
            rows={4}
            className="field resize-none"
            placeholder="Write your response here..."
          />
        </div>
      ))}
    </div>
  );
}

function OptionQuestion({ num, label, options, value, onChange }: {
  num: number;
  label: string;
  options: string[];
  value: SurveyOption;
  onChange: (v: SurveyOption) => void;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-100 p-4 space-y-2.5">
      <p className="text-sm font-semibold text-slate-800">Q{num}. {label}</p>
      <div className="space-y-1.5">
        {options.map(opt => {
          const letter = opt[0] as SurveyOption;
          const selected = value === letter;
          return (
            <button key={letter} type="button" onClick={() => onChange(selected ? '' : letter)}
              className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded-lg text-sm transition-colors border ${
                selected ? 'bg-teal-50 border-teal-200 text-teal-800' : 'bg-slate-50 border-transparent text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                selected ? 'border-teal-500 bg-teal-500 text-white' : 'border-slate-300 text-slate-400'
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
