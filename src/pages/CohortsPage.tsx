import { useEffect, useState } from 'react';
import { Users, Plus, X, AlertCircle, MapPin, Calendar, Trash2 } from 'lucide-react';
import { supabase, Cohort } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const REGIONS = [
  'Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra',
  'North East','Northern','Oti','Savannah','Upper East','Upper West','Volta',
  'Western','Western North',
];

export default function CohortsPage() {
  const { profile, user } = useAuth();
  const [cohorts, setCohorts] = useState<(Cohort & { teacher_count?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Cohort | null>(null);

  useEffect(() => { if (user) loadData(); }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    const { data } = await supabase.from('cohorts').select('*').order('start_date', { ascending: false });
    const cohortList = data ?? [];

    const withCounts = await Promise.all(cohortList.map(async c => {
      const { count } = await supabase.from('teachers').select('id', { count: 'exact', head: true }).eq('cohort_id', c.id);
      return { ...c, teacher_count: count ?? 0 };
    }));
    setCohorts(withCounts);
    setLoading(false);
  };

  const weeks12FromStart = (start: string) => {
    const s = new Date(start);
    const now = new Date();
    const diff = Math.floor((now.getTime() - s.getTime()) / (1000 * 60 * 60 * 24 * 7));
    return Math.min(Math.max(diff, 0), 12);
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Cohorts</h1>
          <p className="text-slate-500 text-sm mt-1">Manage your teacher groups across the 12-week programme</p>
        </div>
        <button
          onClick={() => { setSelected(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-teal-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Cohort</span>
        </button>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-48 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : cohorts.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No cohorts yet</p>
          <p className="text-sm mt-1">Create your first cohort to get started</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cohorts.map(c => {
            const weeksIn = weeks12FromStart(c.start_date);
            const progressPct = Math.round((weeksIn / 12) * 100);
            const statusColor = c.status === 'active' ? 'text-green-600 bg-green-50 border-green-200'
              : c.status === 'completed' ? 'text-sky-600 bg-sky-50 border-sky-200'
              : 'text-amber-600 bg-amber-50 border-amber-200';

            return (
              <div
                key={c.id}
                onClick={() => { setSelected(c); setShowForm(true); }}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 cursor-pointer hover:shadow-md hover:border-teal-200 transition-all"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-slate-800">{c.name}</h3>
                    {c.region && (
                      <div className="flex items-center gap-1 text-slate-400 text-xs mt-0.5">
                        <MapPin className="w-3 h-3" />{c.region}
                      </div>
                    )}
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${statusColor} capitalize`}>
                    {c.status}
                  </span>
                </div>

                {/* 12-week progress */}
                <div className="mb-3">
                  <div className="flex justify-between text-xs text-slate-400 mb-1">
                    <span>Week {weeksIn} of 12</span>
                    <span>{progressPct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-500 rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>{c.teacher_count} teachers</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{new Date(c.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <CohortForm
          cohort={selected}
          onClose={() => setShowForm(false)}
          onSaved={loadData}
          onDeleted={() => { loadData(); setShowForm(false); }}
        />
      )}
    </div>
  );
}

interface CohortFormProps {
  cohort: Cohort | null;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

function CohortForm({ cohort, onClose, onSaved, onDeleted }: CohortFormProps) {
  const { profile } = useAuth();
  const [form, setForm] = useState({
    name: cohort?.name ?? '',
    region: cohort?.region ?? '',
    start_date: cohort?.start_date ?? new Date().toISOString().split('T')[0],
    status: cohort?.status ?? 'active',
    notes: cohort?.notes ?? '',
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
    if (!form.name.trim()) { setError('Cohort name is required'); return; }
    setSaving(true);
    setError('');

    let trainerId = profile?.id;
    if (!trainerId) {
      const { data: { user } } = await supabase.auth.getUser();
      trainerId = user?.id;
    }
    if (!trainerId) { setError('Not authenticated. Please sign in again.'); setSaving(false); return; }
    const payload = { ...form, national_trainer_id: trainerId };

    const { error: err } = cohort
      ? await supabase.from('cohorts').update(payload).eq('id', cohort.id)
      : await supabase.from('cohorts').insert(payload);

    if (err) { setError(err.message); setSaving(false); return; }
    onSaved();
    onClose();
  };

  const handleDelete = async () => {
    if (!cohort) return;
    setDeleting(true);
    const { error: err } = await supabase.from('cohorts').delete().eq('id', cohort.id);
    if (err) { setError(err.message); setDeleting(false); setConfirmDelete(false); return; }
    onDeleted();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">{cohort ? 'Edit Cohort' : 'New Cohort'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Cohort Name *</label>
            <input type="text" name="name" value={form.name} onChange={handleChange} className="field" placeholder="e.g. Accra Cohort 1 - Term 2 2024" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Region</label>
              <select name="region" value={form.region} onChange={handleChange} className="field">
                <option value="">Select...</option>
                {REGIONS.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Start Date</label>
              <input type="date" name="start_date" value={form.start_date} onChange={handleChange} className="field" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Status</label>
            <select name="status" value={form.status} onChange={handleChange} className="field">
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">Notes</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={3} className="field resize-none" placeholder="Any notes about this cohort..." />
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 text-xs px-3 py-2.5 rounded-xl border border-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {cohort && confirmDelete && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              <p className="font-semibold mb-2">Delete "{cohort.name}"?</p>
              <p className="text-xs text-red-600 mb-3">This will permanently delete this cohort. Teachers in it will be unassigned.</p>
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
            {cohort && !confirmDelete && (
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
              {saving ? 'Saving...' : cohort ? 'Save Changes' : 'Create Cohort'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
