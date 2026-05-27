import { useEffect, useState } from 'react';
import { BookOpen, Clock, ChevronDown, ChevronUp, Target } from 'lucide-react';
import { supabase, Module } from '../lib/supabase';

export default function ModulesPage() {
  const [modules, setModules] = useState<Module[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from('modules').select('*').order('sequence_order').then(({ data }) => {
      setModules(data ?? []);
      setLoading(false);
    });
  }, []);

  const totalWeeks = modules.reduce((sum, m) => sum + m.duration_weeks, 0);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Programme Modules</h1>
        <p className="text-slate-500 text-sm mt-1">
          9 modules across {totalWeeks} weeks &mdash; Ghana ECE Transformation Programme
        </p>
      </div>

      {/* Overview bar */}
      <div className="bg-gradient-to-r from-teal-600 to-teal-500 rounded-2xl p-5 text-white shadow-lg shadow-teal-500/20">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-3xl font-bold">{modules.length}</p>
            <p className="text-teal-100 text-xs mt-0.5">Modules</p>
          </div>
          <div className="border-x border-teal-400/40">
            <p className="text-3xl font-bold">{totalWeeks}</p>
            <p className="text-teal-100 text-xs mt-0.5">Total Weeks</p>
          </div>
          <div>
            <p className="text-3xl font-bold">12</p>
            <p className="text-teal-100 text-xs mt-0.5">Engagement Window</p>
          </div>
        </div>
      </div>

      {/* Timeline + module cards */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-200 hidden sm:block" />

          <div className="space-y-3">
            {modules.map((mod, index) => {
              const isOpen = expanded === mod.id;
              const colorIndex = index % 5;
              const colors = [
                { bg: 'bg-teal-500', light: 'bg-teal-50', badge: 'bg-teal-100 text-teal-700', border: 'border-teal-200' },
                { bg: 'bg-amber-500', light: 'bg-amber-50', badge: 'bg-amber-100 text-amber-700', border: 'border-amber-200' },
                { bg: 'bg-sky-500', light: 'bg-sky-50', badge: 'bg-sky-100 text-sky-700', border: 'border-sky-200' },
                { bg: 'bg-rose-500', light: 'bg-rose-50', badge: 'bg-rose-100 text-rose-700', border: 'border-rose-200' },
                { bg: 'bg-emerald-500', light: 'bg-emerald-50', badge: 'bg-emerald-100 text-emerald-700', border: 'border-emerald-200' },
              ];
              const c = colors[colorIndex];

              return (
                <div key={mod.id} className="sm:pl-16 relative">
                  {/* Dot on timeline */}
                  <div className={`absolute left-4 top-5 w-5 h-5 rounded-full ${c.bg} border-2 border-white shadow-sm hidden sm:flex items-center justify-center`}>
                    <span className="text-white text-[9px] font-bold">{mod.sequence_order}</span>
                  </div>

                  <div
                    className={`bg-white rounded-2xl border ${isOpen ? c.border : 'border-slate-100'} shadow-sm overflow-hidden transition-all duration-200`}
                  >
                    <button
                      onClick={() => setExpanded(isOpen ? null : mod.id)}
                      className="w-full flex items-center gap-4 p-4 text-left hover:bg-slate-50 transition-colors"
                    >
                      <div className={`sm:hidden w-8 h-8 rounded-full ${c.bg} flex items-center justify-center text-white text-xs font-bold shrink-0`}>
                        {mod.sequence_order}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-slate-800 text-sm">{mod.title}</h3>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${c.badge}`}>
                            Module {mod.sequence_order}
                          </span>
                        </div>
                        <p className="text-slate-400 text-xs mt-0.5 truncate">{mod.description}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex items-center gap-1 text-slate-400 text-xs">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{mod.duration_weeks}w</span>
                        </div>
                        {isOpen
                          ? <ChevronUp className="w-4 h-4 text-slate-400" />
                          : <ChevronDown className="w-4 h-4 text-slate-400" />
                        }
                      </div>
                    </button>

                    {isOpen && (
                      <div className={`${c.light} border-t ${c.border} px-4 py-4`}>
                        <p className="text-slate-600 text-sm mb-3">{mod.description}</p>

                        <div className="flex items-center gap-2 mb-2">
                          <Target className="w-3.5 h-3.5 text-slate-500" />
                          <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Learning Objectives</p>
                        </div>
                        <ul className="space-y-1.5">
                          {mod.learning_objectives.map((obj, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                              <div className={`w-1.5 h-1.5 rounded-full ${c.bg} mt-1.5 shrink-0`} />
                              {obj}
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Duration: {mod.duration_weeks} week{mod.duration_weeks > 1 ? 's' : ''}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4">
        <div className="flex items-start gap-3">
          <BookOpen className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-amber-800 font-medium text-sm">About this sequence</p>
            <p className="text-amber-700 text-xs mt-1 leading-relaxed">
              These 9 modules are delivered over a 12-week engagement window. National Trainers work through
              the sequence with each teacher cohort, combining workshop sessions with in-classroom support and
              ongoing data collection at three tiers.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
