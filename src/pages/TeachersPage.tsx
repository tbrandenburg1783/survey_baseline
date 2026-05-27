import { useEffect, useState } from 'react';
import {
  GraduationCap, Plus, Search, Filter, X, CheckCircle2,
  AlertCircle, School, Phone, MapPin, Calendar, Trash2
} from 'lucide-react';
import { supabase, Teacher, Cohort } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const REGIONS = [
  'Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra',
  'North East','Northern','Oti','Savannah','Upper East','Upper West','Volta',
  'Western','Western North',
];

export default function TeachersPage() {
  const { profile, user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Teacher | null>(null);

  useEffect(() => {
    if (user) loadData();
  }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    const [teachersRes, cohortsRes] = await Promise.all([
      supabase.from('teachers').select('*').order('full_name'),
      supabase.from('cohorts').select('*').eq('status', 'active'),
    ]);
    setTeachers(teachersRes.data ?? []);
    setCohorts(cohortsRes.data ?? []);
    setLoading(false);
  };

  const filtered = teachers.filter(t => {
    const matchesSearch = search === '' ||
      t.full_name.toLowerCase().includes(search.toLowerCase()) ||
      t.school_name.toLowerCase().includes(search.toLowerCase()) ||
      t.district.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teachers</h1>
          <p className="text-slate-500 text-sm mt-1">{teachers.length} enrolled in your programme</p>
        </div>
        <button
          onClick={() => { setSelected(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-teal-500 hover:bg-teal-400 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-sm shadow-teal-500/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Add Teacher</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, school, district..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition-colors"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="withdrawn">Withdrawn</option>
          </select>
        </div>
      </div>

      {/* Teacher grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-40 bg-slate-100 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <GraduationCap className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium">No teachers found</p>
          <p className="text-sm mt-1">{search ? 'Try a different search' : 'Add your first teacher to get started'}</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(t => (
            <div
              key={t.id}
              onClick={() => { setSelected(t); setShowForm(true); }}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 cursor-pointer hover:shadow-md hover:border-teal-200 transition-all group"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-sm shrink-0">
                  {t.full_name.split(' ').map(n => n[0]).join('').slice(0,2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-800 text-sm truncate">{t.full_name}</p>
                  <StatusBadge status={t.status} />
                </div>
              </div>
              <div className="space-y-1.5 text-xs text-slate-500">
                {t.school_name && (
                  <div className="flex items-center gap-1.5">
                    <School className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t.school_name}</span>
                  </div>
                )}
                {(t.region || t.district) && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{[t.district, t.region].filter(Boolean).join(', ')}</span>
                  </div>
                )}
                {t.phone && (
                  <div className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>Enrolled {new Date(t.enrolment_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <TeacherForm
          teacher={selected}
          cohorts={cohorts}
          onClose={() => setShowForm(false)}
          onSaved={loadData}
          onDeleted={() => { loadData(); setShowForm(false); }}
        />
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'active') return (
    <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium mt-0.5">
      <CheckCircle2 className="w-3 h-3" /> Active
    </span>
  );
  if (status === 'completed') return (
    <span className="inline-flex items-center gap-1 text-xs bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full font-medium mt-0.5">
      <CheckCircle2 className="w-3 h-3" /> Completed
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium mt-0.5">
      <AlertCircle className="w-3 h-3" /> {status}
    </span>
  );
}

interface TeacherFormProps {
  teacher: Teacher | null;
  cohorts: Cohort[];
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

function TeacherForm({ teacher, cohorts, onClose, onSaved, onDeleted }: TeacherFormProps) {
  const { profile } = useAuth();
  const [form, setForm] = useState({
    full_name: teacher?.full_name ?? '',
    school_name: teacher?.school_name ?? '',
    region: teacher?.region ?? '',
    district: teacher?.district ?? '',
    phone: teacher?.phone ?? '',
    email: teacher?.email ?? '',
    cohort_id: teacher?.cohort_id ?? '',
    status: teacher?.status ?? 'active',
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim()) { setError('Full name is required'); return; }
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
      cohort_id: form.cohort_id || null,
      national_trainer_id: trainerId,
    };

    const { error: err } = teacher
      ? await supabase.from('teachers').update(payload).eq('id', teacher.id)
      : await supabase.from('teachers').insert(payload);

    if (err) { setError(err.message); setSaving(false); return; }
    onSaved();
    onClose();
  };

  const handleDelete = async () => {
    if (!teacher) return;
    setDeleting(true);
    const { error: err } = await supabase.from('teachers').delete().eq('id', teacher.id);
    if (err) { setError(err.message); setDeleting(false); setConfirmDelete(false); return; }
    onDeleted();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">{teacher ? 'Edit Teacher' : 'Add Teacher'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Full Name *</label>
              <input type="text" name="full_name" value={form.full_name} onChange={handleChange} className="field" placeholder="Ama Owusu" required />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1.5">School Name</label>
              <input type="text" name="school_name" value={form.school_name} onChange={handleChange} className="field" placeholder="Kpone Community School" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Region</label>
              <select name="region" value={form.region} onChange={handleChange} className="field">
                <option value="">Select...</option>
                {REGIONS.map(r => <option key={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">District</label>
              <input type="text" name="district" value={form.district} onChange={handleChange} className="field" placeholder="Kpone-Katamanso" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Phone</label>
              <input type="tel" name="phone" value={form.phone} onChange={handleChange} className="field" placeholder="0244 000 000" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} className="field" placeholder="ama@example.com" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Cohort</label>
              <select name="cohort_id" value={form.cohort_id} onChange={handleChange} className="field">
                <option value="">No cohort</option>
                {cohorts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1.5">Status</label>
              <select name="status" value={form.status} onChange={handleChange} className="field">
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="withdrawn">Withdrawn</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 text-red-600 text-xs px-3 py-2.5 rounded-xl border border-red-100">
              <AlertCircle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}

          {teacher && confirmDelete && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              <p className="font-semibold mb-2">Remove {teacher.full_name}?</p>
              <p className="text-xs text-red-600 mb-3">This will permanently delete this teacher and all associated records.</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => setConfirmDelete(false)} className="flex-1 py-2 border border-red-200 bg-white rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors">
                  Cancel
                </button>
                <button type="button" onClick={handleDelete} disabled={deleting} className="flex-1 py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-xs font-medium transition-colors">
                  {deleting ? 'Removing...' : 'Yes, remove'}
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            {teacher && !confirmDelete && (
              <button type="button" onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 px-3 py-2.5 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-xl text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Remove
              </button>
            )}
            <button type="button" onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-white rounded-xl text-sm font-medium transition-colors">
              {saving ? 'Saving...' : teacher ? 'Save Changes' : 'Add Teacher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
