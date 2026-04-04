import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const val = payload[0].value;
    const color = val >= 70 ? '#ef4444' : val >= 40 ? '#f97316' : '#10b981';
    return (
      <div style={{
        background: '#111827', border: '1px solid #374151',
        borderRadius: 10, padding: '10px 14px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)'
      }}>
        <p style={{ color: '#9ca3af', fontSize: 11, marginBottom: 4, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </p>
        <p style={{ color, fontSize: 20, fontWeight: 900, margin: 0 }}>{val.toFixed(1)}%</p>
        <p style={{ color: '#6b7280', fontSize: 11, marginTop: 2 }}>disruption probability</p>
      </div>
    );
  }
  return null;
};

export default function RiskForecastChart({ forecast }) {
  if (!forecast || !forecast.timeline) return (
    <div className="flex items-center justify-center h-full text-gray-600 text-sm font-bold">
      Loading forecast...
    </div>
  );

  const data = forecast.timeline.map((pt, i) => ({
    hour: `+${pt.hourOffset || (i + 1) * 3}h`,
    risk: parseFloat((pt.disruptionProbability || pt.probability || 0).toFixed(1)),
    main: pt.main || 'Unknown'
  }));

  const getBarColor = (val) => {
    if (val >= 70) return '#ef4444';
    if (val >= 40) return '#f97316';
    if (val >= 20) return '#eab308';
    return '#10b981';
  };

  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
        <XAxis dataKey="hour" tick={{ fill: '#6b7280', fontSize: 11, fontWeight: 700 }}
          axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fill: '#4b5563', fontSize: 10 }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.05)' }} />
        <Bar dataKey="risk" radius={[6, 6, 0, 0]}>
          {data.map((entry, index) => (
            <Cell key={index} fill={getBarColor(entry.risk)}
              style={{ filter: `drop-shadow(0 0 4px ${getBarColor(entry.risk)}60)` }} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
