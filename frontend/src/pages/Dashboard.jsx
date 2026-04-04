import React, { useState, useEffect, useRef } from 'react';
import api from '../api';
import Navbar from '../components/Navbar';
import GigShieldGauge from '../components/GigShieldGauge';
import RiskForecastChart from '../components/RiskForecastChart';
import ZoneRecommendations from '../components/ZoneRecommendations';
import {
  CloudRain, Sun, Zap, Clock, TrendingUp, CheckCircle,
  AlertTriangle, Activity, Shield, Wallet, ThermometerSun, Wind, Droplets,
  MessageSquare, ChevronDown, ChevronUp, Check, Info, Bell, Users
} from 'lucide-react';

const WeatherIcon = ({ main }) => {
  if (!main) return <Activity className="w-6 h-6 text-gray-400" />;
  if (main.includes('Rain') || main.includes('Drizzle')) return <CloudRain className="w-6 h-6 text-blue-400" />;
  if (main.includes('Thund')) return <Zap className="w-6 h-6 text-yellow-400" />;
  if (main.includes('Heat') || main.includes('Hot')) return <ThermometerSun className="w-6 h-6 text-orange-400" />;
  return <Sun className="w-6 h-6 text-yellow-400" />;
};

const getRiskColor = (tier) => {
  if (tier === 'High') return { text: '#f87171', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)' };
  if (tier === 'Medium') return { text: '#fbbf24', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' };
  return { text: '#34d399', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)' };
};

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [claims, setClaims] = useState([]);
  const [weatherData, setWeatherData] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [dynamicPremium, setDynamicPremium] = useState(0);
  const [cityDisruptionIndex, setCityDisruptionIndex] = useState(0);
  const [recommendations, setRecommendations] = useState([]);
  const [workPlan, setWorkPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Simulation & Flow State
  const [simWeather, setSimWeather] = useState('Heavy Rain');
  const [zoneAlerts, setZoneAlerts] = useState(null);
  const [payoutSuccess, setPayoutSuccess] = useState(null);
  const [autoClaimTimer, setAutoClaimTimer] = useState(10);
  const [engineDecision, setEngineDecision] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const timerRef = useRef(null);

  // New Feature States
  const [guaranteedIncome, setGuaranteedIncome] = useState('');
  const [guaranteeSettingStatus, setGuaranteeSettingStatus] = useState(null);
  const [smsAlerts, setSmsAlerts] = useState([]);
  const [expandedClaimId, setExpandedClaimId] = useState(null);

  useEffect(() => { fetchData(); }, []);

  useEffect(() => {
    if (zoneAlerts && autoClaimTimer > 0) {
      timerRef.current = setTimeout(() => setAutoClaimTimer(p => p - 1), 1000);
    } else if (zoneAlerts && autoClaimTimer === 0) {
      processClaim(null, true);
    }
    return () => clearTimeout(timerRef.current);
  }, [zoneAlerts, autoClaimTimer]);

  const fetchData = async () => {
    const session = JSON.parse(localStorage.getItem('gigshield_session') || 'null');
    const localUser = session?.user;
    if (!localUser || session?.isAdmin) { window.location.href = '/login'; return; }
    try {
      const [userRes, wRes] = await Promise.all([
        api.get(`/user/${localUser.id}`),
        api.get(`/weather/${localUser.location}?userId=${localUser.id}`)
      ]);
      setUser(userRes.data.user);
      setClaims(userRes.data.claims);
      setWeatherData(wRes.data.weather);
      setForecast(wRes.data.forecast);
      setDynamicPremium(wRes.data.dynamicPremium);
      setCityDisruptionIndex(wRes.data.cityDisruptionIndex || 0);
      setRecommendations(wRes.data.recommendations || []);
      setWorkPlan(wRes.data.workPlan || null);
      if (userRes.data.user.guaranteedIncome) {
        setGuaranteedIncome(userRes.data.user.guaranteedIncome.toString());
      }
    } catch (e) {
      if (e.response?.status === 404) { localStorage.removeItem('gigshield_session'); window.location.href = '/login'; }
    } finally { setLoading(false); }
  };

  const toggleInactive = async () => {
    if (!user?.id) return;
    await api.post('/simulate/toggle', { userId: user.id, inactive: !user.inactive });
    fetchData();
  };

  const handleSetGuarantee = async (e) => {
    e.preventDefault();
    if (!guaranteedIncome) return;
    setGuaranteeSettingStatus('Saving...');
    try {
      await api.post('/income-guarantee/set', { userId: user.id, guaranteedIncome });
      setGuaranteeSettingStatus('Saved!');
      setTimeout(() => setGuaranteeSettingStatus(null), 2000);
      fetchData();
    } catch {
      setGuaranteeSettingStatus('Error');
    }
  };

  const addSmsAlert = (msg) => {
    const id = Date.now();
    setSmsAlerts(prev => [...prev, { id, msg }]);
    setTimeout(() => {
      setSmsAlerts(prev => prev.filter(a => a.id !== id));
    }, 8000);
  };

  const simulateWeather = async () => {
    setSimulating(true);
    const payload = {
      userId: user.id, condition: simWeather,
      rain: simWeather.includes('Rain') ? 15 : 0,
      temp: simWeather.includes('Heat') ? 42 : 25
    };
    try {
      const res = await api.post('/simulate/condition', payload);
      setEngineDecision(res.data.evaluation);
      setForecast(res.data.forecast);
      setUser(res.data.user);
      
      if (simWeather.includes('Rain') || simWeather.includes('Thund') || simWeather.includes('Heat')) {
         addSmsAlert(`⚠️ SMS ALERT: ${simWeather} approaching. Your earnings are at risk. Relocate immediately to protected zones.`);
      }

      if (res.data.zoneSuggestions?.length > 0) {
        setZoneAlerts(res.data.zoneSuggestions);
        setAutoClaimTimer(10);
      } else { processClaim(false, false); }
    } catch { alert('Simulation error'); }
    finally { setSimulating(false); }
  };

  const processClaim = async (acceptedZone, isAutoSilent = false) => {
    setZoneAlerts(null);
    clearTimeout(timerRef.current);
    try {
      const res = await api.post('/claims/process', {
        userId: user.id, lostHours: 2, condition: simWeather,
        acceptedZoneId: acceptedZone ? acceptedZone.id : null,
        expectedPayout: acceptedZone ? acceptedZone.expectedEarnings : 0,
        isAutoSilent
      });
      if (res.data.claim || res.data.lossPrevented) {
        setPayoutSuccess(res.data);
        setTimeout(() => setPayoutSuccess(null), 8000);
      }

      // Check income guarantee after claim action
      if (!acceptedZone && user.guaranteedIncome) {
        // Simulate end of shift evaluation by passing a random low actual earning
        const simulatedActualEarnings = Math.max(0, user.guaranteedIncome - (Math.random() * 300 + 200));
        const guarRes = await api.post('/income-guarantee/evaluate', {
          userId: user.id, actualEarnings: simulatedActualEarnings
        });
        if (guarRes.data.evaluation?.triggered) {
          addSmsAlert(`✅ SMS ALERT: Shift ended. Earnings fell below ₹${user.guaranteedIncome}. GigShield auto-funded ₹${guarRes.data.evaluation.payoutAmount} to your wallet.`);
        }
      }

      fetchData();
    } catch (e) { alert(e.response?.data?.error || 'Error processing claim'); }
  };

  if (loading || !user) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#030712' }}>
      <div className="text-center">
        <div style={{ width: 48, height: 48, border: '3px solid #1f2937', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
        <p className="text-gray-400 font-bold text-sm uppercase tracking-widest animate-pulse">Booting Autonomous Engine...</p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  const totalProtected = claims.reduce((acc, c) => acc + c.amount, 0);
  const riskColors = getRiskColor(user.riskTier);
  const gigScore = Math.max(0, 100 - (user.riskScore || 0));
  const earningsAtRisk = workPlan?.earningsAtRisk || 0;

  return (
    <div className="flex min-h-screen relative" style={{ background: '#030712' }}>
      <Navbar />

      {/* SMS Alert Toasts Wrapper */}
      <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
        {smsAlerts.map(alert => (
          <div key={alert.id} className="animate-slide-in pointer-events-auto p-4 rounded-xl flex items-start gap-4"
            style={{ width: 340, background: 'rgba(30,27,75,0.95)', border: '1px solid #4f46e5', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', backdropFilter: 'blur(8px)' }}>
            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(99,102,241,0.2)' }}>
              <MessageSquare className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <p className="text-xs font-black uppercase text-indigo-400 tracking-wider mb-1">Incoming SMS</p>
              <p className="text-sm font-medium text-indigo-100 leading-snug">{alert.msg}</p>
            </div>
          </div>
        ))}
      </div>

      <main className="flex-1 ml-64 p-6 overflow-auto">
        <div className="max-w-7xl mx-auto space-y-6">

          {/* ── Header ── */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black text-white">
                Welcome back, <span className="gradient-text-blue">{user.name}</span>
              </h1>
              <p className="text-gray-500 text-sm mt-1 flex items-center gap-2">
                <span>{user.location}</span>
                <span className="text-gray-700">·</span>
                <span className="text-gray-400">{user.platform}</span>
                <span className="text-gray-700">·</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold`}
                  style={{ color: riskColors.text, background: riskColors.bg, border: `1px solid ${riskColors.border}` }}>
                  {user.riskTier} Risk
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={toggleInactive}
                className="flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all duration-200"
                style={{
                  background: user.inactive ? 'rgba(239,68,68,0.12)' : 'rgba(16,185,129,0.12)',
                  border: `1px solid ${user.inactive ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}`,
                  color: user.inactive ? '#f87171' : '#34d399'
                }}>
                <div className={user.inactive ? 'status-dot-red' : 'status-dot-green'} />
                {user.inactive ? 'Inactive' : 'Active'}
              </button>
            </div>
          </div>

          {/* ── Zone Alert / Simulation Results ── */}
          {zoneAlerts && (
            <div className="animate-fade-in rounded-2xl p-6" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.1), rgba(249,115,22,0.05))', border: '1px solid rgba(245,158,11,0.3)' }}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(245,158,11,0.15)' }}>
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-black text-white text-lg">Loss Prevention Triggered</h3>
                    <p className="text-amber-400 text-sm">Select a safer zone to protect income</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 rounded-xl text-2xl font-black"
                  style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171' }}>
                  <Clock className="w-5 h-5 animate-spin" style={{ animationDuration: '2s' }} />
                  {autoClaimTimer}s
                </div>
              </div>
              <ZoneRecommendations recommendations={zoneAlerts} onSelect={processClaim} />
              <button onClick={() => processClaim(null, false)} className="mt-4 text-sm text-amber-500 hover:text-amber-300 font-bold transition-colors underline">
                Ignore & trigger auto payout instead
              </button>
            </div>
          )}

          {payoutSuccess?.claim && (
            <div className="animate-fade-in rounded-2xl p-6 flex items-center justify-between"
              style={{ background: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(5,150,105,0.05))', border: '1px solid rgba(16,185,129,0.3)' }}>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(16,185,129,0.15)' }}>
                  <CheckCircle className="w-7 h-7 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-white font-black text-lg">Auto Payout Complete</h3>
                  <p className="text-emerald-400 text-sm">Confidence multiplier: <strong>{(payoutSuccess.confidence * 100).toFixed(0)}%</strong></p>
                </div>
              </div>
              <div className="text-3xl font-black text-emerald-400">+₹{payoutSuccess.claim.amount.toFixed(2)}</div>
            </div>
          )}
          
          {payoutSuccess?.lossPrevented && (
            <div className="animate-fade-in rounded-2xl p-6 flex items-center gap-4"
              style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <span className="text-3xl">🛡️</span>
              <div>
                <h3 className="text-white font-black">Income Protected via Smart Zone</h3>
                <p className="text-indigo-300 text-sm mt-0.5">Simulated earnings protected: <strong className="text-indigo-200">₹{payoutSuccess.lossPrevented.toFixed(2)}</strong></p>
              </div>
            </div>
          )}

          {/* ── Demo Controls ── */}
          <div className="rounded-2xl p-5 flex flex-wrap items-center gap-4"
            style={{ background: '#0f172a', border: '1px solid #1f2937' }}>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span className="text-sm font-black text-gray-300 uppercase tracking-wider">What-If Simulator</span>
            </div>
            <select value={simWeather} onChange={e => setSimWeather(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl text-white text-sm font-bold transition-all"
              style={{ background: '#111827', border: '1px solid #374151', outline: 'none', minWidth: 160 }}>
              <option>Heavy Rain</option>
              <option>Extreme Heat</option>
              <option>Thunderstorm</option>
              <option>Clear</option>
              <option>Fog</option>
            </select>
            <button onClick={simulateWeather} disabled={simulating}
              className="px-6 py-2.5 rounded-xl font-black text-white text-sm transition-all duration-200"
              style={{
                background: simulating ? '#374151' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                cursor: simulating ? 'not-allowed' : 'pointer'
              }}>
              {simulating ? 'Running AI...' : 'Run Simulation'}
            </button>
            {engineDecision && (
              <div className="flex items-center gap-3 ml-auto px-4 py-2 rounded-xl"
                style={{ background: '#111827', border: '1px solid #374151' }}>
                <span className={`text-xs font-black uppercase ${engineDecision.behavior?.isBehaviorValid ? 'text-emerald-400' : 'text-red-400'}`}>
                  Profile: {engineDecision.behavior?.isBehaviorValid ? 'VALID' : 'FLAGGED'}
                </span>
                <span className="text-gray-600">|</span>
                <span className="text-xs font-black text-emerald-400">
                  Confidence: {Math.round((engineDecision.confidence || 0) * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* ── KPI Row ── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="kpi-card relative overflow-hidden">
              {earningsAtRisk > 0 && <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/20 rounded-bl-[100px] blur-xl animate-pulse" />}
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(239,68,68,0.12)' }}>
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                </div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Earnings at Risk</span>
              </div>
              <p className={`text-2xl font-black ${earningsAtRisk > 0 ? 'text-red-400' : 'text-gray-300'}`}>₹{earningsAtRisk}</p>
            </div>
            {[
              { label: 'Wallet Balance', value: `₹${(user.wallet || 0).toFixed(2)}`, icon: Wallet, color: '#10b981', iconBg: 'rgba(16,185,129,0.12)' },
              { label: 'Weekly Premium', value: `₹${dynamicPremium.toFixed(2)}`, icon: Shield, color: '#6366f1', iconBg: 'rgba(99,102,241,0.12)' },
              { label: 'Income Saved', value: `₹${(user.lossPrevented || 0).toFixed(2)}`, icon: CheckCircle, color: '#3b82f6', iconBg: 'rgba(59,130,246,0.12)' },
            ].map(({ label, value, icon: Icon, color, iconBg }) => (
              <div key={label} className="kpi-card">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: iconBg }}>
                    <Icon className="w-4 h-4" style={{ color }} />
                  </div>
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</span>
                </div>
                <p className="text-2xl font-black text-white">{value}</p>
              </div>
            ))}
          </div>

          {/* ── Main Dashboard Grids ── */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* AI Work Planner / Income Guarantee */}
            <div className="flex flex-col gap-6">
              {/* AI Strategy */}
              {workPlan && (
                <div className="glass-card p-6 flex-1 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-bl-[150px] pointer-events-none" />
                  <h2 className="font-black text-white text-lg mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-indigo-400" /> AI Work Planner
                  </h2>
                  <div className="space-y-4 relative z-10">
                    <div>
                      <p className="text-xs text-indigo-300/70 font-bold uppercase tracking-wider mb-1">Strategy</p>
                      <p className="text-sm font-semibold text-indigo-100 leading-relaxed bg-indigo-500/10 p-3 rounded-lg border border-indigo-500/20">
                        {workPlan.strategy}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Optimal Hours</p>
                      <p className="text-sm font-black text-emerald-400 flex items-center gap-2">
                        <Clock className="w-4 h-4" /> {workPlan.bestWorkingHours}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-2">Recommended Zones</p>
                      <div className="flex flex-wrap gap-2">
                        {workPlan.bestZones.map((z, i) => (
                          <span key={i} className="text-xs font-bold px-2.5 py-1 rounded bg-gray-800 text-gray-300 border border-gray-700">
                            {z}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Income Guarantee Settings */}
              <div className="glass-card p-6">
                <h2 className="font-black text-white text-base mb-2 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-400" /> Income Guarantee Floor
                </h2>
                <p className="text-gray-500 text-xs mb-4">Set your daily target. Below this, GigShield pays the difference.</p>
                <form onSubmit={handleSetGuarantee} className="flex gap-2">
                  <input type="number" min="100" max="2500" value={guaranteedIncome} onChange={e => setGuaranteedIncome(e.target.value)}
                    placeholder="e.g., 800"
                    className="flex-1 px-4 py-2.5 rounded-xl text-white text-sm font-bold transition-all"
                    style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                    onFocus={e => e.target.style.borderColor = '#10b981'}
                    onBlur={e => e.target.style.borderColor = '#374151'}
                  />
                  <button type="submit" 
                    className="px-4 py-2 rounded-xl font-bold text-white text-sm transition-all"
                    style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}>
                    {guaranteeSettingStatus || 'Set'}
                  </button>
                </form>
              </div>
            </div>

            {/* Central Risk Radar */}
            <div className="glass-card p-6 flex flex-col items-center justify-center gap-4">
              <div className="text-center mb-2">
                <h2 className="font-black text-white text-lg">GigShield Score</h2>
                <p className="text-gray-500 text-xs mt-1">City disruption index: <span className="text-amber-400 font-bold">{cityDisruptionIndex}/100</span></p>
              </div>
              <GigShieldGauge score={gigScore} label="Protection Index" size={180} showDetails={true} />

              {weatherData && (
                <div className="w-full mt-2 p-3 rounded-xl grid grid-cols-3 gap-2" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid #1f2937' }}>
                  <div className="flex flex-col items-center gap-1">
                    <Droplets className="w-4 h-4 text-blue-400" />
                    <span className="text-xs text-gray-400">{weatherData.rain || 0}mm</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <ThermometerSun className="w-4 h-4 text-orange-400" />
                    <span className="text-xs text-gray-400">{weatherData.temp?.toFixed(1)}°C</span>
                  </div>
                  <div className="flex flex-col items-center gap-1">
                    <Wind className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-400">{weatherData.windSpeed || 0}m/s</span>
                  </div>
                </div>
              )}
            </div>

            {/* Risk Forecast Column */}
            <div className="glass-card p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-black text-white text-lg">Risk Forecast</h2>
                  <p className="text-gray-500 text-xs mt-0.5">Next 9 hours disruption probability</p>
                </div>
                <WeatherIcon main={weatherData?.main} />
              </div>
              {forecast && (
                <div className="mb-4 p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid #1f2937' }}>
                  <p className="text-xs font-bold uppercase tracking-wider" style={{
                    color: forecast.alertMessage?.includes('Stable') ? '#34d399' : '#f87171'
                  }}>{forecast.alertMessage}</p>
                </div>
              )}
              <div className="flex-1 min-h-[140px]">
                <RiskForecastChart forecast={forecast} />
              </div>
            </div>
            
          </div>

          {/* ── Claims History & Transparency Logs ── */}
          <div className="glass-card p-6">
            <h2 className="font-black text-white text-lg mb-1 flex items-center gap-2">
              <Bell className="w-5 h-5 text-gray-400" /> Trust & Logs
            </h2>
            <p className="text-gray-500 text-xs mb-5">Parametric execution explanations and swarm logic.</p>
            
            {claims.length === 0 ? (
              <div className="py-10 text-center text-gray-600 border border-dashed border-gray-800 rounded-xl">
                <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-bold">No claims generated yet</p>
                <p className="text-sm mt-1">Run a simulation to trigger extreme weather logic</p>
              </div>
            ) : (
              <div className="space-y-3">
                {claims.slice().reverse().map((c, i) => {
                  const isExpanded = expandedClaimId === c.id;
                  return (
                    <div key={i} className="rounded-xl transition-all overflow-hidden"
                      style={{ background: isExpanded ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)', border: '1px solid #1f2937' }}>
                      {/* Condensed Header */}
                      <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5"
                        onClick={() => setExpandedClaimId(isExpanded ? null : c.id)}>
                        <div className="flex items-center gap-4">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isExpanded ? 'bg-indigo-500/20 text-indigo-400' : 'bg-gray-800 text-gray-400'}`}>
                            {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className="font-bold text-white text-sm">Payout: {c.reason}</p>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full mt-1.5 inline-block"
                              style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}>
                              {c.status}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-black text-emerald-400">+₹{c.amount.toFixed(2)}</p>
                          <p className="text-xs text-gray-500">{c.date}</p>
                        </div>
                      </div>

                      {/* Expanded Transparency Data */}
                      {isExpanded && c.transparencyLog && (
                        <div className="p-5 border-t border-gray-800 bg-[#0a0e1a] animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-[10px] font-black uppercase text-gray-500 tracking-wider mb-1 flex items-center gap-1">
                              <Info className="w-3 h-3" /> Parametric Reasoning
                            </p>
                            <p className="text-sm text-gray-300 bg-gray-900 p-2.5 rounded border border-gray-800/50">
                              {c.transparencyLog.reasoning}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase text-gray-500 tracking-wider mb-1 flex items-center gap-1">
                              <Users className="w-3 h-3" /> Swarm Consensus
                            </p>
                            <p className="text-sm text-gray-300 bg-gray-900 p-2.5 rounded border border-gray-800/50">
                              {c.transparencyLog.swarmConsensus}
                            </p>
                          </div>
                          <div className="md:col-span-2 pt-2 mt-2 border-t border-gray-800 flex justify-between items-center">
                             <div className="flex gap-4">
                                <span className="text-xs text-gray-500">Execution Speed: <span className="text-emerald-400 font-mono">{c.transparencyLog.executionTimeMs}ms</span></span>
                                <span className="text-xs text-gray-500">Fraud Flag: <span className="text-emerald-400 font-mono">CLEARED</span></span>
                             </div>
                             <span className="text-xs font-black text-indigo-400 uppercase tracking-widest bg-indigo-500/10 px-2 py-1 rounded">Smart Contract Validated</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </main>

      <style>{`@keyframes spin{to{transform:rotate(360deg);}}`}</style>
    </div>
  );
}
