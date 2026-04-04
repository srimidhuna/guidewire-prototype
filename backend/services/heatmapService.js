const db = require('../database/db');

// Get the full weekly heatmap data for all zones
exports.getWeeklyHeatmap = () => {
    const result = db.zones.map(zone => {
        const history = db.heatmapHistory[zone.id] || [];
        const avgRisk = history.length > 0
            ? Math.round(history.reduce((sum, d) => sum + d.riskScore, 0) / history.length)
            : zone.riskScore;
        return {
            zoneId: zone.id,
            zoneName: zone.name,
            area: zone.area,
            history,
            avgRisk,
            trend: computeTrend(history)
        };
    });
    return result;
};

// Get heatmap for a single zone
exports.getZoneHeatmap = (zoneId) => {
    return db.heatmapHistory[zoneId] || [];
};

// Aggregate weekly heatmap into chart-friendly format (day → avg risk across all zones)
exports.getWeeklyAggregated = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map(day => {
        let totalRisk = 0;
        let totalClaims = 0;
        let count = 0;
        Object.values(db.heatmapHistory).forEach(zoneHistory => {
            const dayData = zoneHistory.find(d => d.day === day);
            if (dayData) {
                totalRisk += dayData.riskScore;
                totalClaims += dayData.claims;
                count++;
            }
        });
        return {
            day,
            avgRisk: count > 0 ? Math.round(totalRisk / count) : 0,
            totalClaims
        };
    });
};

// Record a new risk observation (called after each weather refresh)
exports.recordRiskForToday = (zoneId, riskScore) => {
    const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    if (db.heatmapHistory[zoneId]) {
        const todayEntry = db.heatmapHistory[zoneId].find(d => d.day === today);
        if (todayEntry) {
            todayEntry.riskScore = riskScore;
        }
    }
};

function computeTrend(history) {
    if (history.length < 2) return 'stable';
    const recent = history.slice(-3).reduce((s, d) => s + d.riskScore, 0) / 3;
    const earlier = history.slice(0, 3).reduce((s, d) => s + d.riskScore, 0) / 3;
    if (recent > earlier + 10) return 'worsening';
    if (recent < earlier - 10) return 'improving';
    return 'stable';
}
