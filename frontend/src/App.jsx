import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import ZoneMap from './pages/ZoneMap';
import Wallet from './pages/Wallet';

// ── Auth helpers ───────────────────────────────────────────────────────────
const getSession = () => {
  try { return JSON.parse(localStorage.getItem('gigshield_session') || 'null'); }
  catch { return null; }
};

// Worker route: must be logged in as a regular worker (not admin)
function WorkerRoute({ children }) {
  const session = getSession();
  if (!session) return <Navigate to="/login" replace />;
  if (session.isAdmin) return <Navigate to="/admin" replace />;
  return children;
}

// Admin route: must be logged in as admin
function AdminRoute({ children }) {
  const session = getSession();
  if (!session) return <Navigate to="/login" replace />;
  if (!session.isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

// Public route: if already logged in, redirect to appropriate page
function PublicRoute({ children }) {
  const session = getSession();
  if (session?.isAdmin) return <Navigate to="/admin" replace />;
  if (session?.user) return <Navigate to="/dashboard" replace />;
  return children;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={
          <PublicRoute><Login /></PublicRoute>
        } />

        <Route path="/dashboard" element={
          <WorkerRoute><Dashboard /></WorkerRoute>
        } />

        <Route path="/map" element={
          <WorkerRoute><ZoneMap /></WorkerRoute>
        } />

        <Route path="/wallet" element={
          <WorkerRoute><Wallet /></WorkerRoute>
        } />

        <Route path="/admin" element={
          <AdminRoute><Admin /></AdminRoute>
        } />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
