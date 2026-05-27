import { useEffect, useState } from 'react';
import { Calendar, Plus, X, AlertCircle, Users, BookOpen, CheckCircle2, Clock, XCircle, Trash2 } from 'lucide-react';
import { supabase, WorkshopSession, Cohort, Module } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function WorkshopsPage() {
  const { profile, user } = useAuth();
  const [sessions, setSessions] = useState<(WorkshopSession & { cohorts?: { name: string } | null; modules?: { title: string } | null })[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<WorkshopSession | null>(null);

  useEffect(() => { if (user) loadData(); }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    const [sessionsRes, cohortsRes, modulesRes] = await Promise.all([
      supabase.from('workshop_sessions').select('*, cohorts(name), modules(title)').order('session_date', { ascending: false }),
      supabase.from('cohorts').select('*').eq('status', 'active'),
      supabase.from('modules').select('*').order('sequence_order'),
    ]);
    setSessions(sessionsRes.data ?? []);
    setCohorts(cohortsRes.data ?? []);
    setModules(modulesRes.data ?? []);
    setLoading(false);
  };

  const grouped = sessions.reduce((acc, s) => {
    const month = new Date(s.session_date).toLocaleString('default', { month: 'long', year: 'numeric' });
    if (!acc[month]) acc[month] = [];
    acc[month].push(s);
    return acc;
  }, {} as Record<string, typeof sessions>);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Workshop Log</h1>
          <p className="text-slate-500 text-sm mt-1">Record group training sessions you run with each cohort — one entry per meeting</p>
        </div>
        <button
          onClick={() => { setSelected(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-teal-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Log Session</span>
        </button>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Calendar className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No sessions logged yet</p>
          <p className="text-sm mt-1">Start tracking your workshop sessions</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([month, monthSessions]) => (
            <div key={month}>
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">{month}</h3>
              <div className="space-y-3">
                {monthSessions.map(s => (
                  <div
                    key={s.id}
                    onClick={() => { setSelected(s); setShowForm(true); }}
                    className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-4 cursor-pointer hover:shadow-md hover:border-teal-200 transition-all"
                  >
                    <div className="text-center bg-slate-50 border border-slate-100 rounded-xl p-2.5 min-w-[52px]">
                      <p className="font-bold text-slate-800 text-sm leading-tight">
                        {new Date(s.session_date).getDate()}
                      </p>
                      <p className="text-slate-400 text-xs">
                        {new Date(s.session_date).toLocaleString('default', { month: 'short' })}
                      </p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">
                        {s.modules?.title ?? 'General Session'}
                      </p>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                          <Users className="w-3 h-3" /> {s.cohorts?.name ?? 'Cohort'}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="w-3 h-3" /> Week {s.week_number}
                        </span>
                        {s.attendance_count > 0 && (
                          <span className="flex items-center gap-1 text-xs text-slate-400">
                            <BookOpen className="w-3 h-3" /> {s.attendance_count} attended
                          </span>
                        )}
                      </div>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <WorkshopForm
          session={selected}
          cohorts={cohorts}
          modules={modules}
          onClose={() => setShowForm(false)}
          onSaved={loadData}
          onDeleted={() => { loadData(); setShowForm(false); }}
        />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'completed') return (
    <span className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2.5 py-1 rounded-full font-medium shrink-0">
      <CheckCircle2 className="w-3 h-3" /> Done
    </span>
  );
  if (status === 'cancelled') return (
    <span className="flex items-center gap-1 text-xs bg-red-100 text-red-600 px-2.5 py-1 rounded-full font-medium shrink-0">
      <XCircle className="w-3 h-3" /> Cancelled
    </span>
  );
  return (
    <span className="flex items-center gap-1 text-xs bg-amber-100 text-amber-700 px-2.5 py-1 rounded-full font-medium shrink-0">
      <Clock className="w-3 h-3" /> Planned
    </span>
  );
}

interface WorkshopFormProps {
  session: WorkshopSession | null;
  cohorts: Cohort[];
  modules: Module[];
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

function WorkshopForm({ session, cohorts, modules, onClose, onSaved, onDeleted }: WorkshopFormProps) {
  const { profile } = useAuth();
  const [form, setForm] = useState({
    cohort_id: session?.cohort_id ?? '',
    module_id: session?.module_id ?? '',
    session_date: session?.session_date ?? new Date().toISOString().split('T')[0],
    week_number: session?.week_number ?? 1,
    attendance_count: session?.attendance_count ?? 0,
    session_notes: session?.session_notes ?? '',
    status: session?.status ?? 'planned',
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.cohort_id) { setError('Please select a cohort'); return; }
    setSaving(true);
    setError('');

    let trainerId = profile?.id;
    if (!trainerId) {
      const { data: { user } } = await supabase.auth.getUser();
      trainerId = user?.id;
    }
    if (!trainerId) { setError('Not authenticated. Please sign in again.'); setSaving(false); return; }
    const payload = {
      ...form,
      module_id: form.module_id || null,
      week_number: Number(form.week_number),
      attendance_count: Number(form.attendance_count),
      national_trainer_id: trainerId,
    };

    const { error: err } = session
      ? await supabase.from('workshop_sessions').update(payload).eq('id', session.id)
      : await supabase.from('workshop_sessions').insert(payload);

    if (err) { setError(err.message); setSaving(false); return; }
    onSaved();
    onClose();
  };

  const handleDelete = async () => {
    if (!session) return;
    setDeleting(true);
    const { error: err } = await supabase.from('workshop_sessions').delete().eq('id', session.id);
    if (err) { setError(err.message); setDeleting(false); setConfirmDelete(false); return; }
    onDeleted();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">{session ? 'Edit Session' : 'Log Workshop Session'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Cohort *</label>
            <select name="cohort_id" value={form.cohort_id} onChange={handleChange} className="field" required>
              <option value="">Select cohort...</option>
              {cohorts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Module</label>
            <select name="module_id" value={form.module_id} onChange={handleChange} className="field">
              <option value="">General / No specific module</option>
              {modules.map(m => <option key={m.id} value={m.id}>Module {m.sequence_order}: {m.title}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Date</label>
              <input type="date" name="session_date" value={form.session_date} onChange={handleChange} className="field" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Week Number</label>
              <input type="number" name="week_number" value={form.week_number} onChange={handleChange} min={1} max={12} className="field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Attendance</label>
              <input type="number" name="attendance_count" value={form.attendance_count} onChange={handleChange} min={0} className="field" placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Status</label>
              <select name="status" value={form.status} onChange={handleChange} className="field">
                <option value="planned">Planned</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Session Notes</label>
            <textarea name="session_notes" value={form.session_notes} onChange={handleChange} rows={3} className="field resize-none" placeholder="Key observations, attendance notes, follow-up actions..." />
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 text-xs px-3 py-2.5 rounded-xl border border-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {session && confirmDelete && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              <p className="font-semibold mb-2">Delete this session?</p>
              <p className="text-xs text-red-600 mb-3">This will permanently remove this workshop session record.</p>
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

          <div className="flex gap-3 pt-2">
            {session && !confirmDelete && (
              <button type="button" onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 px-3 py-2.5 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-xl text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            )}
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors">
              {saving ? 'Saving...' : session ? 'Save Changes' : 'Log Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
