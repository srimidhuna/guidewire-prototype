import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Map, Wallet, Zap, Activity, LogOut
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/map',       icon: Map,             label: 'Zone Map'  },
  { to: '/wallet',    icon: Wallet,          label: 'Wallet'    },
];

// Session helper (uses new key)
const getSession = () => {
  try { return JSON.parse(localStorage.getItem('gigshield_session') || 'null'); } 
  catch { return null; }
};

export default function Navbar() {
  const navigate = useNavigate();
  const session = getSession();
  const user = session?.user;

  // Only render for worker sessions
  if (!session || session.isAdmin) return null;

  const logout = () => {
    localStorage.removeItem('gigshield_session');
    navigate('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-64 flex flex-col z-50"
      style={{ background: 'linear-gradient(180deg, #0a0e1a 0%, #050810 100%)', borderRight: '1px solid #1f2937' }}>

      {/* Logo */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', boxShadow: '0 0 20px rgba(99,102,241,0.3)' }}>
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-black text-white text-base tracking-tight">GigShield AI</p>
            <p className="text-xs text-gray-500 font-medium">Worker Portal</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      {user && (
        <div className="mx-4 mt-4 p-3 rounded-xl"
          style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-black text-white flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
              {user.name ? user.name[0].toUpperCase() : 'W'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-white truncate">{user.name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="status-dot-green"></div>
                <p className="text-xs text-gray-400 truncate">{user.platform || 'Worker'} · {user.location}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Nav Links */}
      <nav className="flex-1 px-4 mt-6 space-y-1">
        <p className="text-xs font-bold uppercase tracking-widest text-gray-600 mb-3 px-2">Navigation</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Icon className="w-4 h-4 flex-shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Live Status */}
      <div className="mx-4 mb-3 p-3 rounded-xl"
        style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.15)' }}>
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold text-emerald-400">AI Engine Active</span>
          <div className="ml-auto status-dot-green"></div>
        </div>
      </div>

      {/* Logout */}
      <div className="p-4 border-t border-gray-800">
        <button onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-gray-400 hover:text-red-400 transition-all duration-200"
          style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.1)' }}>
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
