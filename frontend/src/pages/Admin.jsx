import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import {
  Users, FileText, ShieldCheck, ShieldAlert, Activity,
  AlertTriangle, TrendingUp, Globe2, Ban, Flame, BarChart3
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';

const RISK_COLORS = { SAFE: '#10b981', RISK: '#f97316', CRITICAL: '#ef4444' };

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: '#111827', border: '1px solid #374151', borderRadius: 10, padding: '10px 14px' }}>
        <p style={{ color: '#9ca3af', fontSize: 11, fontWeight: 700, marginBottom: 4 }}>{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color, fontSize: 14, fontWeight: 900, margin: 0 }}>{p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Admin() {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [activeZone, setActiveZone] = useState(null);
  const [adminCity, setAdminCity] = useState('Bengaluru');

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [adminCity]); // re-fetch when city changes

  const fetchStats = async () => {
    try {
      const res = await api.get(`/admin/stats?city=${adminCity}`);
      setStats(res.data);
    } catch (e) { console.error(e); }
  };

  if (!stats) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#030712' }}>
      <div className="text-center">
        <div style={{ width: 48, height: 48, border: '3px solid #1f2937', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
        <p className="text-indigo-400 font-black text-sm uppercase tracking-widest animate-pulse">Initializing Admin Console...</p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  const pieData = Object.entries(stats.claimsByReason || {}).map(([name, value]) => ({ name, value }));
  const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  const criticalZones = (stats.zones || []).filter(z => z.riskScore >= 70);
  const safeZones = (stats.zones || []).filter(z => z.riskScore < 30);
  const riskZonesList = (stats.zones || []).filter(z => z.riskScore >= 40 && z.riskScore < 70);

  return (
    <div className="min-h-screen font-sans" style={{ background: '#030712' }}>
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* ── Header ── */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
          style={{ borderBottom: '1px solid #1f2937', paddingBottom: 24 }}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
              <Globe2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-white tracking-tight">GigShield Admin</h1>
              <p className="text-gray-500 text-sm mt-0.5 font-mono">v3.0 Core · Autonomous Decision Engine</p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            {/* City Switcher */}
            <select value={adminCity} onChange={(e) => setAdminCity(e.target.value)}
              className="px-4 py-2.5 rounded-xl text-white text-sm font-bold transition-all"
              style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}>
              <option value="Bengaluru">Bengaluru Node</option>
              <option value="Chennai">Chennai Node</option>
            </select>
            
            <div className="px-4 py-2.5 rounded-xl flex items-center gap-3"
              style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">System Confidence</p>
                <p className="text-xl font-black text-emerald-400">{stats.systemConfidence}%</p>
              </div>
            </div>
            <div className="px-4 py-2.5 rounded-xl flex items-center gap-3"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <Activity className="w-5 h-5 text-indigo-400" />
              <div>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">City Risk Index</p>
                <p className="text-xl font-black text-indigo-400">{stats.cityDisruptionIndex}/100</p>
              </div>
            </div>
            <button onClick={() => { localStorage.removeItem('gigshield_session'); navigate('/login'); }}
              className="px-4 py-2.5 rounded-xl text-sm font-bold text-red-400 transition-all"
              style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
              Logout
            </button>
          </div>
        </div>

        {/* ── KPI Row ── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Active Workers', value: stats.totalUsers, icon: Users, color: '#60a5fa', iconBg: 'rgba(59,130,246,0.12)' },
            { label: 'Auto Claims', value: stats.totalClaims, icon: FileText, color: '#818cf8', iconBg: 'rgba(99,102,241,0.12)' },
            { label: 'Total Payouts', value: `₹${stats.totalPayouts.toFixed(0)}`, icon: TrendingUp, color: '#34d399', iconBg: 'rgba(16,185,129,0.12)', large: true },
            { label: 'Fraud Blocked', value: stats.fraudAlerts, icon: ShieldAlert, color: '#f87171', iconBg: 'rgba(239,68,68,0.12)' },
          ].map(({ label, value, icon: Icon, color, iconBg }) => (
            <div key={label} className="kpi-card animate-fade-in">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: iconBg }}>
                  <Icon className="w-4 h-4" style={{ color }} />
                </div>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</span>
              </div>
              <p className="text-3xl font-black" style={{ color }}>{value}</p>
            </div>
          ))}
        </div>

        {/* ── Zone Summary Row ── */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Critical Zones', count: stats.criticalZones, color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', icon: Flame },
            { label: 'Risk Zones', count: stats.riskZones - stats.criticalZones, color: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.2)', icon: AlertTriangle },
            { label: 'Safe Zones', count: stats.safeZones, color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', icon: ShieldCheck },
          ].map(({ label, count, color, bg, border, icon: Icon }) => (
            <div key={label} className="rounded-xl p-4 flex items-center gap-4" style={{ background: bg, border: `1px solid ${border}` }}>
              <Icon className="w-6 h-6" style={{ color }} />
              <div>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</p>
                <p className="text-2xl font-black" style={{ color }}>{count ?? 0}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── Main Content: Digital Twin Map + Charts ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Zone Grid Map (digital twin) */}
          <div className="lg:col-span-8 glass-card p-6 relative overflow-hidden">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-white flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping-slow" />
                Live Zone Activity Grid
              </h2>
              <span className="text-xs font-mono text-gray-500 px-3 py-1 rounded"
                style={{ background: '#0f172a', border: '1px solid #1f2937' }}>
                Bengaluru · 16 Zones
              </span>
            </div>
            {/* Scan line effect */}
            <div className="absolute left-0 right-0 h-0.5 pointer-events-none scan-line" style={{ top: 0 }} />

            <div className="grid grid-cols-4 gap-3">
              {(stats.zones || []).map((zone, i) => {
                const isActive = activeZone?.id === zone.id;
                const statusColor = zone.riskScore >= 70 ? '#ef4444' : zone.riskScore >= 40 ? '#f97316' : '#10b981';
                const statusBg = zone.riskScore >= 70 ? 'rgba(239,68,68,0.08)' : zone.riskScore >= 40 ? 'rgba(249,115,22,0.08)' : 'rgba(16,185,129,0.06)';
                return (
                  <div key={zone.id} onClick={() => setActiveZone(isActive ? null : zone)}
                    className="p-3 rounded-xl cursor-pointer transition-all duration-200 relative"
                    style={{
                      background: isActive ? `${statusColor}18` : statusBg,
                      border: isActive ? `2px solid ${statusColor}` : `1px solid ${statusColor}25`,
                      transform: isActive ? 'scale(1.03)' : 'scale(1)'
                    }}>
                    {zone.riskScore >= 70 && (
                      <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full animate-ping-slow" style={{ background: '#ef4444' }} />
                    )}
                    <p className="text-xs font-black text-white truncate">{zone.name}</p>
                    <p className="text-lg font-black mt-1" style={{ color: statusColor }}>{zone.riskScore}</p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-600">{zone.workerCount}w</span>
                      <span className="text-xs font-bold uppercase" style={{ color: statusColor }}>
                        {zone.riskScore >= 70 ? 'CRIT' : zone.riskScore >= 40 ? 'RISK' : 'SAFE'}
                      </span>
                    </div>
                    {/* Risk bar */}
                    <div className="h-1 rounded-full mt-2" style={{ background: '#1f2937' }}>
                      <div className="h-1 rounded-full" style={{ width: `${zone.riskScore}%`, background: statusColor, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected zone detail */}
            {activeZone && (
              <div className="mt-4 p-4 rounded-xl animate-fade-in"
                style={{ background: '#0f172a', border: '1px solid #374151' }}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-white">{activeZone.name} — Zone Detail</h3>
                  <span className="text-xs font-bold text-gray-500">{activeZone.id}</span>
                </div>
                <div className="grid grid-cols-4 gap-3 text-center">
                  {[
                    { label: 'Risk Score', value: activeZone.riskScore, color: activeZone.riskScore >= 70 ? '#ef4444' : activeZone.riskScore >= 40 ? '#f97316' : '#10b981' },
                    { label: 'GigShield', value: activeZone.gigShieldScore, color: '#6366f1' },
                    { label: 'Workers', value: activeZone.workerCount, color: '#60a5fa' },
                    { label: 'Claims Today', value: activeZone.claimsToday, color: '#f59e0b' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="p-2 rounded-lg" style={{ background: '#111827' }}>
                      <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">{label}</p>
                      <p className="text-xl font-black mt-1" style={{ color }}>{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right panel: System Learning + Fraud Engine */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="glass-card p-6">
              <h2 className="text-lg font-black text-white mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-400" /> Learning Status
              </h2>
              <div className="space-y-3">
                {[
                  { label: 'Prediction Accuracy', value: '92.4%', color: '#6366f1', pct: 92 },
                  { label: 'Fraud Detection Rate', value: '97.1%', color: '#10b981', pct: 97 },
                  { label: 'Payout Confidence', value: `${stats.systemConfidence}%`, color: '#f59e0b', pct: stats.systemConfidence },
                ].map(({ label, value, color, pct }) => (
                  <div key={label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-xs font-bold text-gray-500">{label}</span>
                      <span className="text-xs font-black" style={{ color }}>{value}</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: '#1f2937' }}>
                      <div className="h-1.5 rounded-full transition-all duration-1000"
                        style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}80)`, boxShadow: `0 0 6px ${color}60` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-card p-6 flex-1 relative overflow-hidden"
              style={{ background: 'linear-gradient(135deg, rgba(239,68,68,0.06), rgba(3,7,18,0.8))' }}>
              <div className="absolute -bottom-8 -right-8 opacity-5">
                <Ban className="w-40 h-40 text-red-500" />
              </div>
              <h2 className="text-lg font-black text-white mb-4 flex items-center gap-2 relative z-10">
                <Ban className="w-5 h-5 text-red-400" /> Fraud Engine
              </h2>
              {stats.fraudAlerts > 0 ? (
                <div className="relative z-10 space-y-2">
                  <p className="text-3xl font-black text-red-400">{stats.fraudAlerts}<span className="text-lg ml-2">blocked</span></p>
                  <p className="text-xs text-red-400/70 font-bold uppercase tracking-wider">Anomalies halted natively</p>
                  <div className="mt-4 space-y-2 max-h-48 overflow-y-auto">
                    {(stats.fraudLogs || []).map((log, i) => (
                      <div key={i} className="p-2.5 rounded-lg" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)' }}>
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-bold text-red-300">{log.userName || `User ${log.userId}`}</span>
                          <span className="text-xs text-red-500 font-black px-1.5 py-0.5 rounded" style={{ background: 'rgba(239,68,68,0.15)' }}>{log.action}</span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">{log.reason} · Score: {log.score?.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 relative z-10">
                  <ShieldCheck className="w-12 h-12 text-gray-700 mb-3" />
                  <p className="font-bold text-gray-500">Zero Anomalies Detected</p>
                  <p className="text-xs text-gray-600 mt-1">All transactions verified</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Charts Row  ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Weekly Risk Heatmap */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-black text-white mb-6 flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-400" /> Weekly Risk Trend
            </h2>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={stats.weeklyHeatmap || []} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="riskGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="claimGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: '#6b7280', fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#4b5563', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(v) => <span style={{ color: '#9ca3af', fontSize: 11 }}>{v}</span>} />
                <Area type="monotone" dataKey="avgRisk" name="Avg Risk" stroke="#6366f1" strokeWidth={2.5} fill="url(#riskGrad)" dot={{ fill: '#6366f1', r: 3 }} />
                <Area type="monotone" dataKey="totalClaims" name="Claims" stroke="#10b981" strokeWidth={2} fill="url(#claimGrad)" dot={{ fill: '#10b981', r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Claims by Reason Pie Chart */}
          <div className="glass-card p-6">
            <h2 className="text-lg font-black text-white mb-6 flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-400" /> Claims by Reason
            </h2>
            {pieData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-600">
                <BarChart3 className="w-10 h-10 mb-3 opacity-30" />
                <p className="font-bold text-sm">No claims processed yet</p>
                <p className="text-xs mt-1">Run simulations to see data</p>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="55%" height={180}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={70}
                      paddingAngle={4} dataKey="value">
                      {pieData.map((entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]}
                          style={{ filter: `drop-shadow(0 0 4px ${PIE_COLORS[index % PIE_COLORS.length]}60)` }} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {pieData.map((entry, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-xs font-medium text-gray-400 truncate max-w-24">{entry.name}</span>
                      </div>
                      <span className="text-xs font-black text-white">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Loss Prevention Summary ── */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" /> Income Protection Summary
            </h2>
            <p className="text-xl font-black text-emerald-400">₹{stats.totalLossPrevented.toFixed(2)} saved</p>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Total Payout', value: `₹${stats.totalPayouts.toFixed(0)}`, color: '#10b981' },
              { label: 'Loss Prevented', value: `₹${stats.totalLossPrevented.toFixed(0)}`, color: '#6366f1' },
              { label: 'Workers Covered', value: stats.totalUsers, color: '#f59e0b' },
            ].map(({ label, value, color }) => (
              <div key={label} className="p-4 rounded-xl text-center" style={{ background: '#0f172a', border: '1px solid #1f2937' }}>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">{label}</p>
                <p className="text-2xl font-black" style={{ color }}>{value}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
    </div>
  );
}
