import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import api from '../api';
import Navbar from '../components/Navbar';
import GigShieldGauge from '../components/GigShieldGauge';
import { RefreshCw } from 'lucide-react';

const CITY_CENTERS = {
  'Bengaluru': [12.9716, 77.5946],
  'Chennai': [13.0827, 80.2707],
  'Mumbai': [19.0760, 72.8777],
  'Delhi': [28.7041, 77.1025]
};
const statusFilters = ['All', 'SAFE', 'MODERATE', 'RISK', 'CRITICAL'];

const getRiskColor = (risk) => {
  if (risk >= 70) return '#ef4444';
  if (risk >= 50) return '#f97316';
  if (risk >= 30) return '#eab308';
  return '#10b981';
};

const getZoneStatus = (riskScore) => {
  if (riskScore >= 70) return 'CRITICAL';
  if (riskScore >= 50) return 'RISK';
  if (riskScore >= 30) return 'MODERATE';
  return 'SAFE';
};

export default function ZoneMap() {
  // Auth guard — must be called before any early returns with hooks above it
  const [zones, setZones] = useState([]);
  const [cityIndex, setCityIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [selectedZone, setSelectedZone] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const session = (() => {
    try { return JSON.parse(localStorage.getItem('gigshield_session') || 'null'); } catch { return null; }
  })();

  const userLocation = session?.user?.location || 'Bengaluru';
  const MAP_CENTER = CITY_CENTERS[userLocation] || CITY_CENTERS['Bengaluru'];

  useEffect(() => {
    fetchZones();
    const interval = setInterval(fetchZones, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchZones = async () => {
    try {
      const res = await api.get(`/zones?city=${userLocation}`);
      setZones(res.data.zones || []);
      setCityIndex(res.data.cityDisruptionIndex || 0);
    } catch (e) { console.error('Failed to fetch zones:', e); }
    finally { setLoading(false); setRefreshing(false); }
  };

  const handleRefresh = () => { setRefreshing(true); fetchZones(); };

  // Auth redirect after all hooks
  if (!session?.user) return <Navigate to="/login" replace />;

  const filteredZones = filter === 'All'
    ? zones
    : zones.filter(z => getZoneStatus(z.riskScore) === filter);

  if (loading) return (
    <div className="flex min-h-screen" style={{ background: '#030712' }}>
      <Navbar />
      <div className="ml-64 flex-1 flex items-center justify-center">
        <p className="text-indigo-400 font-black uppercase tracking-widest animate-pulse">Loading Zone Map...</p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen" style={{ background: '#030712' }}>
      <Navbar />

      <main className="flex-1 ml-64 flex flex-col" style={{ minHeight: '100vh' }}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 flex-shrink-0"
          style={{ borderBottom: '1px solid #1f2937' }}>
          <div>
            <h1 className="text-2xl font-black text-white">Micro-Zone Risk Map</h1>
            <p className="text-gray-500 text-sm mt-0.5">Live · {userLocation} · {zones.length} zones tracked</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-1 p-1 rounded-xl" style={{ background: '#0f172a', border: '1px solid #1f2937' }}>
              {statusFilters.map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
                  style={{ background: filter === f ? '#374151' : 'transparent', color: filter === f ? '#fff' : '#6b7280' }}>
                  {f}
                </button>
              ))}
            </div>
            <button onClick={handleRefresh}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', color: '#818cf8' }}>
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Content: Map + Side Panel */}
        <div className="flex flex-1" style={{ height: 'calc(100vh - 73px)' }}>

          {/* Leaflet Map */}
          <div className="flex-1 relative">
            <MapContainer key={userLocation} center={MAP_CENTER} zoom={12}
              style={{ height: '100%', width: '100%', minHeight: 500 }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              {filteredZones.map(zone => {
                const color = getRiskColor(zone.riskScore);
                const radius = Math.max(10, 6 + zone.workerCount * 0.5);
                return (
                  <CircleMarker key={zone.id}
                    center={[zone.lat, zone.lng]}
                    radius={radius}
                    pathOptions={{ color, fillColor: color, fillOpacity: 0.5, weight: 2, opacity: 0.9 }}
                    eventHandlers={{ click: () => setSelectedZone(s => s?.id === zone.id ? null : zone) }}>
                    <Tooltip direction="top" offset={[0, -6]}>
                      <div style={{ fontFamily: 'Inter,sans-serif', minWidth: 140 }}>
                        <p style={{ fontWeight: 900, marginBottom: 4, color: '#f9fafb', fontSize: 13 }}>{zone.name}</p>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                          <span style={{ color: '#9ca3af', fontSize: 11 }}>Risk Score</span>
                          <span style={{ color, fontWeight: 900, fontSize: 11 }}>{zone.riskScore}/100</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                          <span style={{ color: '#9ca3af', fontSize: 11 }}>GigShield</span>
                          <span style={{ color: '#818cf8', fontWeight: 900, fontSize: 11 }}>{zone.gigShieldScore}/100</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                          <span style={{ color: '#9ca3af', fontSize: 11 }}>Workers</span>
                          <span style={{ color: '#60a5fa', fontWeight: 700, fontSize: 11 }}>{zone.workerCount}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: '#9ca3af', fontSize: 11 }}>Area</span>
                          <span style={{ color: '#d1d5db', fontWeight: 700, fontSize: 11 }}>{zone.area}</span>
                        </div>
                      </div>
                    </Tooltip>
                  </CircleMarker>
                );
              })}
            </MapContainer>

            {/* Legend */}
            <div className="absolute bottom-4 left-4 z-[1000] p-3 rounded-xl"
              style={{ background: 'rgba(3,7,18,0.92)', border: '1px solid #374151', backdropFilter: 'blur(8px)' }}>
              <p className="text-xs font-black text-gray-500 uppercase tracking-wider mb-2">Risk Level</p>
              {[
                { label: 'SAFE (0–29)',      color: '#10b981' },
                { label: 'MODERATE (30–49)', color: '#eab308' },
                { label: 'RISK (50–69)',     color: '#f97316' },
                { label: 'CRITICAL (70+)',   color: '#ef4444' },
              ].map(({ label, color }) => (
                <div key={label} className="flex items-center gap-2 mb-1.5">
                  <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}` }} />
                  <span className="text-xs font-medium text-gray-400">{label}</span>
                </div>
              ))}
              <div className="mt-2 pt-2 border-t border-gray-800">
                <p className="text-xs text-gray-600">Circle size = worker density</p>
              </div>
            </div>
          </div>

          {/* Side Panel */}
          <div className="w-72 flex flex-col overflow-y-auto flex-shrink-0"
            style={{ background: '#0a0e1a', borderLeft: '1px solid #1f2937' }}>
            {/* City Score */}
            <div className="p-5 border-b border-gray-800 flex flex-col items-center">
              <GigShieldGauge score={Math.max(0, 100 - cityIndex)} label="City Protection" size={140} />
              <p className="text-gray-500 text-xs mt-2 text-center">
                Disruption Index: <span className="text-amber-400 font-bold">{cityIndex}/100</span>
              </p>
            </div>

            {/* Zone List */}
            <div className="p-4 space-y-2 flex-1">
              <p className="text-xs font-black text-gray-600 uppercase tracking-wider mb-3">
                {filter === 'All' ? 'All Zones' : `${filter} Zones`} ({filteredZones.length})
              </p>
              {filteredZones.map(zone => {
                const color = getRiskColor(zone.riskScore);
                const isSelected = selectedZone?.id === zone.id;
                return (
                  <div key={zone.id}
                    onClick={() => setSelectedZone(s => s?.id === zone.id ? null : zone)}
                    className="p-3 rounded-xl cursor-pointer transition-all duration-200"
                    style={{
                      background: isSelected ? `${color}12` : 'rgba(255,255,255,0.02)',
                      border: isSelected ? `1px solid ${color}50` : '1px solid #1f2937',
                    }}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-sm font-bold text-white truncate">{zone.name}</span>
                      <span className="text-sm font-black" style={{ color }}>{zone.riskScore}</span>
                    </div>
                    <div className="h-1 rounded-full mb-2" style={{ background: '#1f2937' }}>
                      <div className="h-1 rounded-full transition-all" style={{ width: `${zone.riskScore}%`, background: color }} />
                    </div>
                    {isSelected && (
                      <div className="grid grid-cols-2 gap-1.5 mt-2 animate-fade-in">
                        {[
                          { label: 'GigShield', value: zone.gigShieldScore, color: '#6366f1' },
                          { label: 'Workers',   value: zone.workerCount,    color: '#60a5fa' },
                          { label: 'Demand',    value: `${zone.demand}/10`, color: '#10b981' },
                          { label: 'Claims',    value: zone.claimsToday,    color: '#f59e0b' },
                        ].map(({ label, value, color: c }) => (
                          <div key={label} className="p-2 rounded-lg text-center" style={{ background: '#111827' }}>
                            <p className="text-xs text-gray-600 font-bold">{label}</p>
                            <p className="text-sm font-black mt-0.5" style={{ color: c }}>{value}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
