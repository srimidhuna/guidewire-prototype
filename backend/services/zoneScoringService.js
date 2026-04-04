const db = require('../database/db');

// Get all zones with computed color codes
exports.getAllZones = () => {
    return db.zones.map(zone => ({
        ...zone,
        color: getZoneColor(zone.riskScore),
        colorHex: getZoneColorHex(zone.riskScore),
        riskLabel: zone.riskScore >= 70 ? 'HIGH' : zone.riskScore >= 45 ? 'MODERATE' : zone.riskScore >= 25 ? 'LOW' : 'SAFE'
    }));
};

// Get top recommended zones for a worker (low risk + high demand)
exports.getRankedZones = (currentArea, dailyEarnings, city = 'Bengaluru') => {
    const successRates = db.learningFeedback.successRates;

    const scoredZones = db.zones
        .filter(z => z.city === city || !z.city) // fallback to all if city missing
        .map(zone => {
        const successRate = successRates[zone.id] || 0.80;
        const expectedEarnings = Math.round(dailyEarnings * 0.05 * zone.demand);
        const penaltyFactor = zone.riskScore / 100;
        // Score: high demand + high success rate + low risk
        const score = (expectedEarnings * successRate) - (zone.riskScore * penaltyFactor * 2);

        return {
            ...zone,
            score,
            successRate: Math.round(successRate * 100),
            expectedEarnings,
            weatherStatus: zone.riskScore >= 65 ? 'CRITICAL' : zone.riskScore >= 40 ? 'RISK' : 'SAFE',
            color: getZoneColor(zone.riskScore),
            colorHex: getZoneColorHex(zone.riskScore)
        };
    });

    // Return top 3 low-risk zones sorted by score
    scoredZones.sort((a, b) => b.score - a.score);
    return scoredZones.filter(z => z.riskScore < 55).slice(0, 3);
};

// Update a zone's risk score after weather data refresh
exports.updateZoneRisk = (zoneId, newRiskScore) => {
    const zone = db.zones.find(z => z.id === zoneId);
    if (zone) {
        zone.riskScore = newRiskScore;
        zone.gigShieldScore = Math.max(0, 100 - newRiskScore);
        zone.weatherStatus = newRiskScore >= 70 ? 'CRITICAL' : newRiskScore >= 40 ? 'RISK' : newRiskScore >= 25 ? 'MODERATE' : 'SAFE';
        // Update heatmap history
        if (db.heatmapHistory[zoneId]) {
            db.heatmapHistory[zoneId][db.heatmapHistory[zoneId].length - 1].riskScore = newRiskScore;
        }
    }
};

function getZoneColor(riskScore) {
    if (riskScore >= 70) return 'critical';
    if (riskScore >= 50) return 'high';
    if (riskScore >= 30) return 'moderate';
    return 'safe';
}

function getZoneColorHex(riskScore) {
    if (riskScore >= 70) return '#ef4444';
    if (riskScore >= 50) return '#f97316';
    if (riskScore >= 30) return '#eab308';
    return '#22c55e';
}
