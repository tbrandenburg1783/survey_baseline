import { ReactNode, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen, LayoutDashboard, Users, GraduationCap,
  ClipboardList, Calendar, LogOut, Menu, X, ChevronRight,
  Bell, Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface LayoutProps { children: ReactNode }

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/modules', label: 'Modules', icon: BookOpen },
  { to: '/teachers', label: 'Teachers', icon: GraduationCap },
  { to: '/cohorts', label: 'Cohorts', icon: Users },
  { to: '/workshops', label: 'Workshop Log', icon: Calendar },
  { to: '/baseline', label: 'Baseline Surveys', icon: ClipboardList },
  { to: '/observations', label: 'Observations', icon: Eye },
];

export default function Layout({ children }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const roleLabel = profile?.role === 'lead_trainer' ? 'Lead Trainer'
    : profile?.role === 'admin' ? 'Admin'
    : 'National Trainer';

  const initials = profile?.full_name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? 'NT';

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 flex flex-col w-64 bg-slate-900 transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-white/10">
          <div className="flex items-center justify-center w-9 h-9 bg-teal-500 rounded-xl shadow-lg shadow-teal-500/30">
            <BookOpen className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">CODEUS</p>
            <p className="text-teal-400 text-xs">Teachers Come First</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto text-slate-400 hover:text-white lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group
                ${isActive
                  ? 'bg-teal-500/20 text-teal-300'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
                }
              `}
            >
              <Icon className="w-4.5 h-4.5 w-[18px] h-[18px] shrink-0" />
              {label}
              <ChevronRight className={`w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-60 transition-opacity ${
                location.pathname === to ? 'opacity-60' : ''
              }`} />
            </NavLink>
          ))}
        </nav>

        {/* User card */}
        <div className="px-3 py-4 border-t border-white/10">
          <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/5">
            <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{profile?.full_name ?? 'User'}</p>
              <p className="text-slate-400 text-xs truncate">{roleLabel}</p>
            </div>
            <button
              onClick={signOut}
              className="text-slate-400 hover:text-red-400 transition-colors"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          {profile?.region && (
            <p className="text-slate-500 text-xs text-center mt-2">{profile.region} Region</p>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3.5 flex items-center gap-4 shrink-0">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-slate-500 hover:text-slate-800 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex-1" />
          <button className="relative text-slate-400 hover:text-slate-700 transition-colors">
            <Bell className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-teal-500 flex items-center justify-center text-white text-xs font-bold">
              {initials}
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-slate-800 leading-tight">{profile?.full_name ?? 'User'}</p>
              <p className="text-xs text-slate-400">{roleLabel}</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
