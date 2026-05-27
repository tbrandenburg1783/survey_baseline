import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import ModulesPage from './pages/ModulesPage';
import TeachersPage from './pages/TeachersPage';
import CohortsPage from './pages/CohortsPage';
import WorkshopsPage from './pages/WorkshopsPage';
import BaselinePage from './pages/BaselinePage';
import ObservationsPage from './pages/ObservationsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-500 animate-pulse" />
          <p className="text-slate-400 text-sm">Loading CODEUS...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/modules" element={<ModulesPage />} />
        <Route path="/teachers" element={<TeachersPage />} />
        <Route path="/cohorts" element={<CohortsPage />} />
        <Route path="/workshops" element={<WorkshopsPage />} />
        <Route path="/baseline" element={<BaselinePage />} />
        <Route path="/observations" element={<ObservationsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
