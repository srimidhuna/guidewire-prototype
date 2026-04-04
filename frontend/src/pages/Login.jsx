import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { Shield, Zap, Eye, EyeOff, ChevronRight, AlertCircle } from 'lucide-react';

const platforms = ['Swiggy', 'Zomato', 'Zepto', 'Blinkit', 'Porter'];
const cities = ['Mumbai', 'Bengaluru', 'Delhi', 'Chennai', 'Hyderabad', 'Pune', 'Kolkata'];

export default function Login() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '', password: '', platform: 'Swiggy',
    location: 'Bengaluru', dailyEarnings: 800, workingHours: 8
  });

  const set = (field, val) => setFormData(p => ({ ...p, [field]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Admin shortcut — store admin session and redirect
    if (isLogin && formData.name === 'admin' && formData.password === 'admin@1234') {
      localStorage.setItem('gigshield_session', JSON.stringify({ isAdmin: true, name: 'admin' }));
      navigate('/admin');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const res = await api.post('/login', { name: formData.name });
        localStorage.setItem('gigshield_session', JSON.stringify({ isAdmin: false, user: res.data.user }));
        navigate('/dashboard');
      } else {
        const res = await api.post('/register', formData);
        localStorage.setItem('gigshield_session', JSON.stringify({ isAdmin: false, user: res.data.user }));
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #030712 0%, #0f172a 50%, #1e1b4b 100%)' }}>

      {/* Animated background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div style={{ position: 'absolute', top: '10%', left: '5%', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', bottom: '15%', right: '10%', width: 350, height: 350, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%)', filter: 'blur(40px)' }} />
        <div style={{ position: 'absolute', top: '50%', left: '40%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,92,246,0.07) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        {/* Grid pattern */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)', backgroundSize: '50px 50px' }} />
      </div>

      {/* Left hero panel */}
      <div className="hidden lg:flex flex-col justify-center px-16 flex-1 relative z-10">
        <div className="animate-float">
          <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-8 animate-pulse-glow"
            style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)', boxShadow: '0 0 60px rgba(99,102,241,0.3)' }}>
            <Zap className="w-10 h-10 text-white" />
          </div>
        </div>
        <h1 className="text-6xl font-black text-white mb-4 leading-tight">
          GigShield<br />
          <span className="gradient-text-blue">AI</span>
        </h1>
        <p className="text-gray-400 text-xl max-w-md leading-relaxed mb-12">
          AI-powered parametric insurance for gig economy delivery workers. Predict. Prevent. Protect.
        </p>

        {/* Feature list */}
        {[
          { icon: '🔮', label: 'Predicts disruptions 1–3 hours ahead' },
          { icon: '🗺️', label: 'Color-coded micro-zone risk map (Bengaluru)' },
          { icon: '⚡', label: 'Zero-touch autonomous claim payouts' },
          { icon: '🛡️', label: 'AI fraud detection with swarm validation' },
        ].map((f, i) => (
          <div key={i} className="flex items-center gap-4 mb-4 animate-slide-in" style={{ animationDelay: `${i * 0.1}s` }}>
            <span className="text-2xl">{f.icon}</span>
            <span className="text-gray-300 font-medium">{f.label}</span>
          </div>
        ))}

        {/* Demo badge */}
        <div className="mt-10 inline-flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
          <div className="status-dot-green"></div>
          <span className="text-sm text-gray-300 font-medium">
            Admin: <span className="text-indigo-400 font-mono">admin</span> /
            <span className="text-indigo-400 font-mono"> admin@1234</span>
          </span>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center w-full lg:w-auto lg:min-w-[520px] px-6 py-12 relative z-10">
        <div className="w-full max-w-md animate-fade-in">
          <div className="glass-card p-8" style={{ boxShadow: '0 32px 80px rgba(0,0,0,0.5)' }}>

            {/* Header */}
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center lg:hidden"
                style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-black text-white">
                  {isLogin ? 'Welcome back' : 'Get Protected'}
                </h2>
                <p className="text-gray-500 text-sm mt-0.5">
                  {isLogin ? 'Sign in to your GigShield account' : 'Register as a gig worker'}
                </p>
              </div>
            </div>

            {/* Toggle */}
            <div className="flex p-1 rounded-xl mb-6" style={{ background: '#0f172a', border: '1px solid #1f2937' }}>
              {['Login', 'Register'].map((tab, idx) => (
                <button key={tab} onClick={() => { setIsLogin(idx === 0); setError(''); }}
                  className="flex-1 py-2.5 rounded-lg text-sm font-bold transition-all duration-200"
                  style={{
                    background: (isLogin && idx === 0) || (!isLogin && idx === 1)
                      ? 'linear-gradient(135deg, #4f46e5, #7c3aed)' : 'transparent',
                    color: (isLogin && idx === 0) || (!isLogin && idx === 1) ? '#fff' : '#6b7280'
                  }}>
                  {tab}
                </button>
              ))}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl mb-4"
                style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)' }}>
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                  {isLogin ? 'Username' : 'Full Name'}
                </label>
                <input required value={formData.name} onChange={e => set('name', e.target.value)}
                  placeholder={isLogin ? "e.g., Rahul Kumar or 'admin'" : "e.g., Rahul Kumar"}
                  className="w-full px-4 py-3 rounded-xl text-white text-sm font-medium transition-all duration-200"
                  style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                  onFocus={e => e.target.style.borderColor = '#6366f1'}
                  onBlur={e => e.target.style.borderColor = '#374151'}
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Password</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} value={formData.password}
                    onChange={e => set('password', e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-4 py-3 rounded-xl text-white text-sm font-medium pr-11 transition-all duration-200"
                    style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                    onFocus={e => e.target.style.borderColor = '#6366f1'}
                    onBlur={e => e.target.style.borderColor = '#374151'}
                  />
                  <button type="button" onClick={() => setShowPassword(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Register fields */}
              {!isLogin && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Platform</label>
                      <select value={formData.platform} onChange={e => set('platform', e.target.value)}
                        className="w-full px-3 py-3 rounded-xl text-white text-sm font-medium transition-all"
                        style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none', appearance: 'none' }}>
                        {platforms.map(p => <option key={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">City</label>
                      <select value={formData.location} onChange={e => set('location', e.target.value)}
                        className="w-full px-3 py-3 rounded-xl text-white text-sm font-medium transition-all"
                        style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none', appearance: 'none' }}>
                        {cities.map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Daily Earnings (₹)</label>
                      <input type="number" min="1" value={formData.dailyEarnings} onChange={e => set('dailyEarnings', e.target.value)}
                        className="w-full px-3 py-3 rounded-xl text-white text-sm font-medium transition-all"
                        style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                        onFocus={e => e.target.style.borderColor = '#6366f1'}
                        onBlur={e => e.target.style.borderColor = '#374151'}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Working Hours</label>
                      <input type="number" min="1" max="16" value={formData.workingHours} onChange={e => set('workingHours', e.target.value)}
                        className="w-full px-3 py-3 rounded-xl text-white text-sm font-medium transition-all"
                        style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                        onFocus={e => e.target.style.borderColor = '#6366f1'}
                        onBlur={e => e.target.style.borderColor = '#374151'}
                      />
                    </div>
                  </div>
                </>
              )}

              {/* Submit */}
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-black text-white text-sm transition-all duration-200 mt-2"
                style={{
                  background: loading ? '#374151' : 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                  boxShadow: loading ? 'none' : '0 8px 32px rgba(99,102,241,0.35)',
                  cursor: loading ? 'not-allowed' : 'pointer'
                }}>
                {loading ? (
                  <><div style={{ width: 16, height: 16, border: '2px solid #6b7280', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} /> Processing...</>
                ) : (
                  <>{isLogin ? 'Sign In' : 'Create Account'} <ChevronRight className="w-4 h-4" /></>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
