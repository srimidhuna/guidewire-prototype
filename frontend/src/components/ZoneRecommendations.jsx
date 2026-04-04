import React from 'react';
import { MapPin, TrendingUp, Shield, ArrowRight } from 'lucide-react';

const riskColors = {
  SAFE:     { bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)', text: '#34d399', dot: '#10b981' },
  MODERATE: { bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)',  text: '#fbbf24', dot: '#f59e0b' },
  RISK:     { bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.3)',  text: '#fb923c', dot: '#f97316' },
  CRITICAL: { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.3)',   text: '#f87171', dot: '#ef4444' },
};

export default function ZoneRecommendations({ recommendations = [], onSelect }) {
  if (!recommendations.length) {
    return (
      <div className="flex flex-col items-center justify-center py-8 text-gray-600">
        <Shield className="w-8 h-8 mb-2 opacity-30" />
        <p className="text-sm font-bold">No recommendations yet</p>
        <p className="text-xs mt-1">Run a simulation to get zone suggestions</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {recommendations.map((zone, idx) => {
        const status = zone.weatherStatus || 'SAFE';
        const colors = riskColors[status] || riskColors.SAFE;
        const rankColors = ['#6366f1', '#8b5cf6', '#a78bfa'];

        return (
          <div key={zone.id || idx}
            onClick={() => onSelect && onSelect(zone)}
            className="group relative rounded-xl p-4 cursor-pointer transition-all duration-300"
            style={{
              background: 'rgba(255,255,255,0.02)',
              border: `1px solid #1f2937`,
            }}
            onMouseEnter={e => { e.currentTarget.style.border = `1px solid ${colors.border}`; e.currentTarget.style.background = colors.bg; }}
            onMouseLeave={e => { e.currentTarget.style.border = '1px solid #1f2937'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}>

            {/* Rank badge */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md text-xs font-black text-white"
                  style={{ background: rankColors[idx] || '#4b5563' }}>
                  #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: colors.dot, boxShadow: `0 0 6px ${colors.dot}` }} />
                  <span className="text-sm font-black text-white">{zone.name}</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-600 group-hover:text-gray-300 group-hover:translate-x-1 transition-all" />
            </div>

            <div className="flex items-end justify-between">
              <div className="space-y-1.5">
                {/* Zone area tag */}
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" style={{ color: '#6b7280' }} />
                  <span className="text-xs text-gray-500">{zone.area || 'Bengaluru'}</span>
                </div>
                {/* Success rate */}
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                  <span className="text-xs font-bold text-emerald-400">
                    {zone.successRate}% success rate
                  </span>
                </div>
                {/* Risk badge */}
                <span className="inline-flex text-xs font-bold px-2 py-0.5 rounded-full"
                  style={{ color: colors.text, background: colors.bg, border: `1px solid ${colors.border}` }}>
                  {status}
                </span>
              </div>

              {/* Expected earnings */}
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">Expected</p>
                <p className="text-2xl font-black" style={{ color: '#10b981' }}>
                  ₹{zone.expectedEarnings}
                </p>
              </div>
            </div>

            {/* Risk bar */}
            <div className="mt-3">
              <div className="h-1 rounded-full" style={{ background: '#1f2937' }}>
                <div className="h-1 rounded-full transition-all duration-700"
                  style={{
                    width: `${100 - zone.riskScore}%`,
                    background: `linear-gradient(90deg, ${colors.dot}, ${colors.dot}80)`
                  }} />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-gray-600">Safety</span>
                <span className="text-xs font-bold" style={{ color: colors.text }}>{100 - zone.riskScore}%</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
