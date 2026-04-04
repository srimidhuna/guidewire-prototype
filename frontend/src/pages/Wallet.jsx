import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import api from '../api';
import Navbar from '../components/Navbar';
import { Wallet, ArrowDownRight, ArrowUpRight, PiggyBank, Clock, TrendingUp, CheckCircle } from 'lucide-react';

const getSession = () => {
  try { return JSON.parse(localStorage.getItem('gigshield_session') || 'null'); } catch { return null; }
};


export default function WalletPage() {
  const [walletData, setWalletData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [transferAmount, setTransferAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const session = getSession();
  const user = session?.user;

  useEffect(() => { if (user) fetchWallet(); }, []);

  const fetchWallet = async () => {
    try {
      const res = await api.get(`/wallet/${user.id}`);
      setWalletData(res.data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const showFeedback = (msg, type = 'success') => {
    setFeedback({ msg, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    const amount = parseFloat(transferAmount);
    if (!amount || amount <= 0) return;
    setSaving(true);
    try {
      const res = await api.post('/wallet/transfer-to-savings', { userId: user.id, amount });
      setWalletData(d => ({ ...d, balance: res.data.balance, savings: res.data.savings }));
      setTransferAmount('');
      showFeedback(`₹${amount.toFixed(2)} moved to savings!`);
      fetchWallet();
    } catch (e) { showFeedback(e.response?.data?.error || 'Transfer failed', 'error'); }
    finally { setSaving(false); }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) return;
    setWithdrawing(true);
    try {
      const res = await api.post('/wallet/withdraw-savings', { userId: user.id, amount });
      setWalletData(d => ({ ...d, balance: res.data.balance, savings: res.data.savings }));
      setWithdrawAmount('');
      showFeedback(`₹${amount.toFixed(2)} withdrawn to wallet!`);
      fetchWallet();
    } catch (e) { showFeedback(e.response?.data?.error || 'Withdrawal failed', 'error'); }
    finally { setWithdrawing(false); }
  };

  const txTypeConfig = {
    CLAIM_PAYOUT:     { icon: ArrowDownRight, color: '#10b981', label: 'Payout Received', bg: 'rgba(16,185,129,0.08)' },
    SAVINGS_DEPOSIT:  { icon: PiggyBank,      color: '#6366f1', label: 'Saved',           bg: 'rgba(99,102,241,0.08)' },
    SAVINGS_WITHDRAW: { icon: ArrowUpRight,   color: '#f59e0b', label: 'Withdrew',        bg: 'rgba(245,158,11,0.08)' },
  };

  if (!session?.user) return <Navigate to="/login" replace />;

  if (loading) return (
    <div className="flex min-h-screen" style={{ background: '#030712' }}>
      <Navbar />
      <div className="ml-64 flex-1 flex items-center justify-center">
        <p className="text-gray-400 font-bold animate-pulse">Loading wallet...</p>
      </div>
    </div>
  );

  const balance = walletData?.balance || 0;
  const savings = walletData?.savings || 0;
  const totalProtected = walletData?.totalProtected || 0;
  const transactions = walletData?.transactions || [];

  return (
    <div className="flex min-h-screen" style={{ background: '#030712' }}>
      <Navbar />

      <main className="flex-1 ml-64 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Header */}
          <div>
            <h1 className="text-2xl font-black text-white">Savings Wallet</h1>
            <p className="text-gray-500 text-sm mt-1">Manage your payout balance and savings bucket</p>
          </div>

          {/* Feedback */}
          {feedback && (
            <div className="animate-fade-in flex items-center gap-3 p-4 rounded-xl"
              style={{
                background: feedback.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${feedback.type === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`
              }}>
              <CheckCircle className="w-5 h-5" style={{ color: feedback.type === 'success' ? '#34d399' : '#f87171' }} />
              <p className="font-bold text-sm" style={{ color: feedback.type === 'success' ? '#34d399' : '#f87171' }}>{feedback.msg}</p>
            </div>
          )}

          {/* Balance Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Wallet Balance', value: balance, icon: Wallet, color: '#10b981', iconBg: 'rgba(16,185,129,0.12)', desc: 'Available for withdrawal' },
              { label: 'Savings Bucket', value: savings, icon: PiggyBank, color: '#6366f1', iconBg: 'rgba(99,102,241,0.12)', desc: 'Earning protection reserve' },
              { label: 'Total Protected', value: totalProtected, icon: TrendingUp, color: '#f59e0b', iconBg: 'rgba(245,158,11,0.12)', desc: 'Cumulative payouts received' },
            ].map(({ label, value, icon: Icon, color, iconBg, desc }) => (
              <div key={label} className="kpi-card">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: iconBg }}>
                    <Icon className="w-5 h-5" style={{ color }} />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">{label}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{desc}</p>
                  </div>
                </div>
                <p className="text-3xl font-black" style={{ color }}>₹{value.toFixed(2)}</p>
              </div>
            ))}
          </div>

          {/* Visual balance bar */}
          {(balance + savings) > 0 && (
            <div className="glass-card p-5">
              <p className="text-xs font-black uppercase tracking-wider text-gray-500 mb-3">Fund Allocation</p>
              <div className="h-3 rounded-full overflow-hidden flex" style={{ background: '#1f2937' }}>
                <div className="h-full rounded-l-full transition-all duration-1000"
                  style={{ width: `${(balance / (balance + savings)) * 100}%`, background: 'linear-gradient(90deg, #10b981, #059669)' }} />
                <div className="h-full rounded-r-full transition-all duration-1000"
                  style={{ width: `${(savings / (balance + savings)) * 100}%`, background: 'linear-gradient(90deg, #6366f1, #8b5cf6)' }} />
              </div>
              <div className="flex justify-between mt-2">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="text-xs text-gray-400">Wallet ({(balance / (balance + savings) * 100).toFixed(0)}%)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-indigo-500" />
                  <span className="text-xs text-gray-400">Savings ({(savings / (balance + savings) * 100).toFixed(0)}%)</span>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Transfer to Savings */}
            <div className="glass-card p-6">
              <h2 className="font-black text-white text-lg mb-2 flex items-center gap-2">
                <PiggyBank className="w-5 h-5 text-indigo-400" /> Move to Savings
              </h2>
              <p className="text-gray-500 text-sm mb-5">Transfer earnings from your wallet to the savings bucket</p>
              <form onSubmit={handleTransfer} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Amount (₹)</label>
                  <input type="number" min="1" max={balance} step="0.01" value={transferAmount}
                    onChange={e => setTransferAmount(e.target.value)}
                    placeholder={`Max: ₹${balance.toFixed(2)}`}
                    className="w-full px-4 py-3 rounded-xl text-white text-sm font-medium"
                    style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                    onFocus={e => e.target.style.borderColor = '#6366f1'}
                    onBlur={e => e.target.style.borderColor = '#374151'}
                  />
                </div>
                {/* Quick amounts */}
                <div className="flex gap-2">
                  {[100, 250, 500].map(amt => (
                    <button key={amt} type="button" onClick={() => setTransferAmount(String(Math.min(amt, balance)))}
                      className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                      style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}>
                      ₹{amt}
                    </button>
                  ))}
                </div>
                <button type="submit" disabled={saving || !transferAmount || parseFloat(transferAmount) <= 0}
                  className="w-full py-3 rounded-xl font-black text-white text-sm transition-all"
                  style={{ background: saving ? '#374151' : 'linear-gradient(135deg, #4f46e5, #7c3aed)', cursor: saving ? 'not-allowed' : 'pointer' }}>
                  {saving ? 'Saving...' : 'Transfer to Savings →'}
                </button>
              </form>
            </div>

            {/* Withdraw from Savings */}
            <div className="glass-card p-6">
              <h2 className="font-black text-white text-lg mb-2 flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-emerald-400" /> Withdraw Savings
              </h2>
              <p className="text-gray-500 text-sm mb-5">Pull funds from savings back to your main wallet</p>
              <form onSubmit={handleWithdraw} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Amount (₹)</label>
                  <input type="number" min="1" max={savings} step="0.01" value={withdrawAmount}
                    onChange={e => setWithdrawAmount(e.target.value)}
                    placeholder={`Max: ₹${savings.toFixed(2)}`}
                    className="w-full px-4 py-3 rounded-xl text-white text-sm font-medium"
                    style={{ background: '#0f172a', border: '1px solid #374151', outline: 'none' }}
                    onFocus={e => e.target.style.borderColor = '#10b981'}
                    onBlur={e => e.target.style.borderColor = '#374151'}
                  />
                </div>
                <div className="flex gap-2">
                  {[50, 100, 200].map(amt => (
                    <button key={amt} type="button" onClick={() => setWithdrawAmount(String(Math.min(amt, savings)))}
                      className="flex-1 py-2 rounded-lg text-xs font-bold transition-all"
                      style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', color: '#34d399' }}>
                      ₹{amt}
                    </button>
                  ))}
                </div>
                <button type="submit" disabled={withdrawing || !withdrawAmount || parseFloat(withdrawAmount) <= 0 || savings <= 0}
                  className="w-full py-3 rounded-xl font-black text-white text-sm transition-all"
                  style={{ background: withdrawing || savings <= 0 ? '#374151' : 'linear-gradient(135deg, #059669, #10b981)', cursor: (withdrawing || savings <= 0) ? 'not-allowed' : 'pointer' }}>
                  {withdrawing ? 'Withdrawing...' : '← Withdraw to Wallet'}
                </button>
              </form>
            </div>
          </div>

          {/* Transaction History */}
          <div className="glass-card p-6">
            <h2 className="font-black text-white text-lg mb-5 flex items-center gap-2">
              <Clock className="w-5 h-5 text-gray-400" /> Transaction History
            </h2>
            {transactions.length === 0 ? (
              <div className="py-10 text-center text-gray-600">
                <Wallet className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="font-bold">No transactions yet</p>
                <p className="text-sm mt-1">Transactions will appear after you receive payouts</p>
              </div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx, i) => {
                  const cfg = txTypeConfig[tx.type] || { icon: Clock, color: '#9ca3af', label: tx.type, bg: 'rgba(255,255,255,0.03)' };
                  const Icon = cfg.icon;
                  return (
                    <div key={i} className="flex items-center justify-between p-4 rounded-xl transition-all"
                      style={{ background: cfg.bg, border: '1px solid rgba(255,255,255,0.04)' }}>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: `${cfg.color}15` }}>
                          <Icon className="w-4 h-4" style={{ color: cfg.color }} />
                        </div>
                        <div>
                          <p className="font-bold text-white text-sm">{tx.description}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {new Date(tx.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                          </p>
                        </div>
                      </div>
                      <p className="text-lg font-black" style={{ color: cfg.color }}>
                        {tx.type === 'SAVINGS_WITHDRAW' ? '' : '+'}₹{tx.amount.toFixed(2)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
}
