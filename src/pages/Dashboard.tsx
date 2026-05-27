import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap, Users, BookOpen, ClipboardList,
  TrendingUp, Calendar, ArrowRight, CheckCircle2,
  Clock, AlertCircle
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface Stats {
  totalTeachers: number;
  activeCohorts: number;
  completedModules: number;
  baselineSurveyed: number;
  upcomingWorkshops: number;
}

interface RecentTeacher {
  id: string;
  full_name: string;
  school_name: string;
  enrolment_date: string;
  status: string;
}

interface UpcomingWorkshop {
  id: string;
  session_date: string;
  week_number: number;
  status: string;
  cohorts: { name: string } | null;
  modules: { title: string } | null;
}

export default function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats>({
    totalTeachers: 0, activeCohorts: 0, completedModules: 0, baselineSurveyed: 0, upcomingWorkshops: 0
  });
  const [recentTeachers, setRecentTeachers] = useState<RecentTeacher[]>([]);
  const [upcomingWorkshops, setUpcomingWorkshops] = useState<UpcomingWorkshop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    loadDashboard();
  }, [profile]);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const [teachersRes, cohortsRes, workshopsRes, baselineRes] = await Promise.all([
        supabase.from('teachers').select('id, full_name, school_name, enrolment_date, status').order('created_at', { ascending: false }).limit(5),
        supabase.from('cohorts').select('id, status').eq('status', 'active'),
        supabase.from('workshop_sessions').select('id, session_date, week_number, status, cohorts(name), modules(title)').gte('session_date', new Date().toISOString().split('T')[0]).order('session_date').limit(5),
        supabase.from('baseline_surveys').select('id', { count: 'exact', head: true }),
      ]);

      const totalTeachersRes = await supabase.from('teachers').select('id', { count: 'exact', head: true });

      setStats({
        totalTeachers: totalTeachersRes.count ?? 0,
        activeCohorts: cohortsRes.data?.length ?? 0,
        completedModules: 0,
        baselineSurveyed: baselineRes.count ?? 0,
        upcomingWorkshops: workshopsRes.data?.filter(w => w.status === 'planned').length ?? 0,
      });

      setRecentTeachers((teachersRes.data ?? []) as RecentTeacher[]);
      setUpcomingWorkshops((workshopsRes.data ?? []) as unknown as UpcomingWorkshop[]);
    } finally {
      setLoading(false);
    }
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const firstName = profile?.full_name?.split(' ')[0] ?? 'Trainer';

  const statCards = [
    { label: 'Total Teachers', value: stats.totalTeachers, icon: GraduationCap, color: 'bg-teal-500', href: '/teachers' },
    { label: 'Active Cohorts', value: stats.activeCohorts, icon: Users, color: 'bg-amber-500', href: '/cohorts' },
    { label: 'Baseline Surveys', value: stats.baselineSurveyed, icon: ClipboardList, color: 'bg-sky-500', href: '/baseline' },
    { label: 'Upcoming Sessions', value: stats.upcomingWorkshops, icon: Calendar, color: 'bg-rose-500', href: '/workshops' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {greeting()}, {firstName}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Ghana ECE Transformation Programme &mdash; {profile?.region} Region
          </p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-teal-50 border border-teal-100 rounded-xl px-4 py-2.5">
          <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
          <span className="text-teal-700 text-xs font-medium">Programme Active</span>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, href }) => (
          <Link key={label} to={href} className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between mb-3">
              <div className={`${color} rounded-xl p-2.5 shadow-sm`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 group-hover:translate-x-0.5 transition-all" />
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {loading ? '—' : value}
            </p>
            <p className="text-slate-500 text-xs mt-1">{label}</p>
          </Link>
        ))}
      </div>

      {/* Two column layout */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Programme progress */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-600" />
              <h2 className="font-semibold text-slate-800 text-sm">Programme Modules</h2>
            </div>
            <Link to="/modules" className="text-teal-600 text-xs font-medium hover:underline">View all</Link>
          </div>
          <ModuleProgressList />
        </div>

        {/* Upcoming workshops */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              <h2 className="font-semibold text-slate-800 text-sm">Upcoming Sessions</h2>
            </div>
            <Link to="/workshops" className="text-teal-600 text-xs font-medium hover:underline">View all</Link>
          </div>
          {upcomingWorkshops.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No upcoming sessions</p>
              <Link to="/workshops" className="text-teal-600 text-xs font-medium hover:underline mt-1 block">
                Schedule a session
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingWorkshops.map(w => (
                <div key={w.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  <div className="text-center bg-amber-100 rounded-lg p-2 min-w-[48px]">
                    <p className="text-amber-700 font-bold text-sm leading-tight">
                      {new Date(w.session_date).getDate()}
                    </p>
                    <p className="text-amber-600 text-xs">
                      {new Date(w.session_date).toLocaleString('default', { month: 'short' })}
                    </p>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-800 text-sm font-medium truncate">
                      {w.modules?.title ?? 'General Session'}
                    </p>
                    <p className="text-slate-400 text-xs">{w.cohorts?.name ?? 'Cohort'} &bull; Week {w.week_number}</p>
                  </div>
                  <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">Planned</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent teachers */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-600" />
            <h2 className="font-semibold text-slate-800 text-sm">Recently Enrolled Teachers</h2>
          </div>
          <Link to="/teachers" className="text-teal-600 text-xs font-medium hover:underline">View all</Link>
        </div>
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="h-14 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : recentTeachers.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <GraduationCap className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No teachers enrolled yet</p>
            <Link to="/teachers" className="text-teal-600 text-xs font-medium hover:underline mt-1 block">
              Add your first teacher
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left text-xs font-medium text-slate-400 pb-2">Name</th>
                  <th className="text-left text-xs font-medium text-slate-400 pb-2 hidden sm:table-cell">School</th>
                  <th className="text-left text-xs font-medium text-slate-400 pb-2 hidden md:table-cell">Enrolled</th>
                  <th className="text-left text-xs font-medium text-slate-400 pb-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {recentTeachers.map(t => (
                  <tr key={t.id} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 text-xs font-bold shrink-0">
                          {t.full_name.split(' ').map(n => n[0]).join('').slice(0,2)}
                        </div>
                        <span className="font-medium text-slate-800">{t.full_name}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-500 hidden sm:table-cell">{t.school_name}</td>
                    <td className="py-3 pr-4 text-slate-400 text-xs hidden md:table-cell">
                      {new Date(t.enrolment_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={t.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'active') return (
    <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
      <CheckCircle2 className="w-3 h-3" /> Active
    </span>
  );
  if (status === 'completed') return (
    <span className="inline-flex items-center gap-1 text-xs bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full font-medium">
      <CheckCircle2 className="w-3 h-3" /> Completed
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
      <AlertCircle className="w-3 h-3" /> {status}
    </span>
  );
}

function ModuleProgressList() {
  const [modules, setModules] = useState<Array<{ id: string; sequence_order: number; title: string; duration_weeks: number }>>([]);

  useEffect(() => {
    supabase.from('modules').select('id, sequence_order, title, duration_weeks').order('sequence_order').then(({ data }) => {
      setModules(data ?? []);
    });
  }, []);

  return (
    <div className="space-y-2">
      {modules.map((m, i) => (
        <div key={m.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors">
          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold shrink-0">
            {m.sequence_order}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-slate-700 text-xs font-medium truncate">{m.title}</p>
            <p className="text-slate-400 text-xs">{m.duration_weeks} week{m.duration_weeks > 1 ? 's' : ''}</p>
          </div>
          <div className="flex items-center gap-1 text-slate-300 text-xs">
            <Clock className="w-3 h-3" />
          </div>
        </div>
      ))}
    </div>
  );
}
