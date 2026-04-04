const db = require('../database/db');

/**
 * GigShield Score = composite disruption index per zone (0–100)
 * Higher score = MORE PROTECTED / safer for workers
 * Lower score = higher disruption risk
 *
 * Formula:
 *   gigShieldScore = 100 - [ (riskScore * 0.4) + (claimRate * 0.3) + (lowDemandPenalty * 0.2) + (lowWorkerCount * 0.1) ]
 */
exports.computeGigShieldScore = (zone) => {
    const claimRate = Math.min(100, zone.claimsToday * 15); // normalize
    const demandBonus = Math.max(0, (10 - zone.demand) * 4); // penalty for low demand
    const workerBonus = zone.workerCount < 5 ? 10 : 0;   // penalty for low worker density

    const disruptionIndex = (zone.riskScore * 0.45) + (claimRate * 0.3) + (demandBonus * 0.15) + (workerBonus * 0.1);
    const gigShieldScore = Math.max(0, Math.min(100, Math.round(100 - disruptionIndex)));

    return gigShieldScore;
};

// Compute and refresh GigShield scores for all zones
exports.refreshAllScores = () => {
    db.zones.forEach(zone => {
        zone.gigShieldScore = exports.computeGigShieldScore(zone);
    });
    return db.zones.map(z => ({ id: z.id, name: z.name, gigShieldScore: z.gigShieldScore }));
};

// Get overall city-wide GigShield index (0-100)
exports.getCityDisruptionIndex = () => {
    const avg = db.zones.reduce((sum, z) => sum + z.riskScore, 0) / db.zones.length;
    return Math.round(avg);
};
