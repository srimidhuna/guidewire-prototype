import React, { useEffect, useRef } from 'react';

/**
 * Animated SVG ring gauge showing a score from 0–100
 * Props: score (number), label (string), size (number), color (string)
 */
export default function GigShieldGauge({ score = 0, label = 'GigShield Score', size = 180, showDetails = true }) {
  const ringRef = useRef(null);
  const circumference = 2 * Math.PI * 45; // r=45
  const offset = circumference - (score / 100) * circumference;

  const getColor = () => {
    if (score >= 75) return '#10b981'; // green
    if (score >= 50) return '#6366f1'; // indigo
    if (score >= 30) return '#f59e0b'; // amber
    return '#ef4444'; // red
  };

  const getLabel = () => {
    if (score >= 75) return 'WELL PROTECTED';
    if (score >= 50) return 'MODERATE RISK';
    if (score >= 30) return 'HIGH RISK';
    return 'CRITICAL';
  };

  const color = getColor();

  useEffect(() => {
    if (ringRef.current) {
      ringRef.current.style.setProperty('--target-offset', offset);
      ringRef.current.style.strokeDashoffset = circumference;
      // Trigger animation
      setTimeout(() => {
        if (ringRef.current) {
          ringRef.current.style.transition = 'stroke-dashoffset 1.4s cubic-bezier(0.4, 0, 0.2, 1)';
          ringRef.current.style.strokeDashoffset = offset;
        }
      }, 100);
    }
  }, [score, offset, circumference]);

  return (
    <div className="flex flex-col items-center gap-3">
      <div style={{ position: 'relative', width: size, height: size }}>
        {/* Background glow */}
        <div style={{
          position: 'absolute', inset: '10%', borderRadius: '50%',
          background: `radial-gradient(circle, ${color}15 0%, transparent 70%)`,
          filter: 'blur(8px)', transition: 'all 1s ease'
        }} />

        <svg width={size} height={size} viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
          {/* Track */}
          <circle cx="50" cy="50" r="45"
            fill="none" stroke="#1f2937" strokeWidth="7" strokeLinecap="round" />
          {/* Filled ring */}
          <circle ref={ringRef} cx="50" cy="50" r="45"
            fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
            style={{ filter: `drop-shadow(0 0 6px ${color}80)` }}
          />
          {/* Tick marks */}
          {[0, 25, 50, 75].map(pct => {
            const angle = (pct / 100) * 360 - 90;
            const rad = (angle * Math.PI) / 180;
            const x1 = 50 + 38 * Math.cos(rad);
            const y1 = 50 + 38 * Math.sin(rad);
            const x2 = 50 + 44 * Math.cos(rad);
            const y2 = 50 + 44 * Math.sin(rad);
            return <line key={pct} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#374151" strokeWidth="1.5" />;
          })}
        </svg>

        {/* Center content */}
        <div style={{
          position: 'absolute', inset: 0, display: 'flex',
          flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
          <span style={{
            fontSize: size * 0.22, fontWeight: 900, color,
            lineHeight: 1, letterSpacing: '-0.02em',
            textShadow: `0 0 20px ${color}50`
          }}>{score}</span>
          <span style={{ fontSize: size * 0.07, color: '#6b7280', fontWeight: 700, marginTop: 2 }}>
            / 100
          </span>
        </div>
      </div>

      {showDetails && (
        <div className="text-center">
          <p className="text-xs font-black uppercase tracking-widest" style={{ color: '#6b7280' }}>{label}</p>
          <p className="text-xs font-bold mt-1 px-3 py-1 rounded-full"
            style={{ color, background: `${color}15`, border: `1px solid ${color}30` }}>
            {getLabel()}
          </p>
        </div>
      )}
    </div>
  );
}
