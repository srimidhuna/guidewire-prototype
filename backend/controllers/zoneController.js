const zoneScoringService = require('../services/zoneScoringService');
const gigShieldScoreService = require('../services/gigShieldScoreService');
const heatmapService = require('../services/heatmapService');

// GET /api/zones?city=
exports.getAllZones = (req, res) => {
    try {
        const { city = 'Bengaluru' } = req.query;
        gigShieldScoreService.refreshAllScores();
        const zones = zoneScoringService.getAllZones().filter(z => z.city === city);
        const cityIndex = gigShieldScoreService.getCityDisruptionIndex();
        res.json({ zones, cityDisruptionIndex: cityIndex });
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch zones', detail: e.message });
    }
};

// GET /api/zones/heatmap — weekly aggregated risk heatmap
exports.getHeatmap = (req, res) => {
    try {
        const weekly = heatmapService.getWeeklyAggregated();
        const fullHeatmap = heatmapService.getWeeklyHeatmap();
        res.json({ weekly, fullHeatmap });
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch heatmap', detail: e.message });
    }
};

// GET /api/zones/recommendations?userId=&dailyEarnings=&city=
exports.getRecommendations = (req, res) => {
    try {
        const { dailyEarnings = 800, location = 'Central', city = 'Bengaluru' } = req.query;
        const zones = zoneScoringService.getRankedZones(location, Number(dailyEarnings), city);
        res.json({ recommendations: zones });
    } catch (e) {
        res.status(500).json({ error: 'Failed to get recommendations', detail: e.message });
    }
};

// GET /api/zones/gigshield-scores — all zone GigShield scores
exports.getGigShieldScores = (req, res) => {
    try {
        const scores = gigShieldScoreService.refreshAllScores();
        const cityIndex = gigShieldScoreService.getCityDisruptionIndex();
        res.json({ scores, cityDisruptionIndex: cityIndex });
    } catch (e) {
        res.status(500).json({ error: 'Failed to compute GigShield scores', detail: e.message });
    }
};
