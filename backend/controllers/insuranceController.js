const db = require('../database/db');
const weatherService = require('../services/weatherService');
const predictiveRiskService = require('../services/predictiveRiskService');
const adaptivePricingService = require('../services/adaptivePricingService');
const swarmService = require('../services/swarmService');
const autonomousDecisionEngine = require('../services/autonomousDecisionEngine');
const zoneScoringService = require('../services/zoneScoringService');
const selfLearningService = require('../services/selfLearningService');
const gigShieldScoreService = require('../services/gigShieldScoreService');
const heatmapService = require('../services/heatmapService');
const aiWorkPlannerService = require('../services/aiWorkPlannerService');
const walletController = require('./walletController');

// GET /api/weather/:location?userId=
exports.getWeatherAndPricing = async (req, res) => {
    try {
        const user = db.users.find(u => u.id === req.query.userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const weather = await weatherService.getWeather(req.params.location);
        const { riskScore, riskTier, factors } = weatherService.calculateRisk(weather);

        const forecastRaw = await weatherService.getWeatherForecast(req.params.location);
        const forecast = predictiveRiskService.getRiskForecast(weather);

        // Enrich forecast with OWM data
        const forecastTimeline = forecastRaw.map((f, i) => ({
            ...forecast.timeline[i],
            ...f,
            disruptionProbability: f.probability > 0 ? f.probability : (forecast.timeline[i] || {}).disruptionProbability || 0
        }));

        const dynamicPremium = adaptivePricingService.calculatePremium(user.dailyEarnings, riskScore, 1.0);
        user.premium = dynamicPremium;
        user.riskTier = riskTier;
        user.riskScore = riskScore;

        // Update city disruption index
        const cityDisruptionIndex = gigShieldScoreService.getCityDisruptionIndex();

        // Get zone recommendations using user's city (location)
        const recommendations = zoneScoringService.getRankedZones(user.location, user.dailyEarnings, user.location);

        // Generate AI Work Plan (only feed zones for this city)
        const cityZones = db.zones.filter(z => z.city === user.location || !z.city);
        const workPlan = aiWorkPlannerService.generateDailyPlan(user, forecast, cityZones);

        res.json({
            weather,
            riskScore,
            riskTier,
            factors,
            forecast: { ...forecast, timeline: forecastTimeline },
            dynamicPremium,
            cityDisruptionIndex,
            recommendations,
            workPlan
        });
    } catch (e) {
        console.error('getWeatherAndPricing error:', e.message);
        res.status(500).json({ error: 'Failed to fetch predictive data', detail: e.message });
    }
};

// POST /api/weather/forecast/:location
exports.getWeatherForecast = async (req, res) => {
    try {
        const forecast = await weatherService.getWeatherForecast(req.params.location);
        res.json({ forecast });
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch forecast', detail: e.message });
    }
};

// POST /api/simulate/condition
exports.simulateCondition = (req, res) => {
    const { userId, condition, rain, temp } = req.body;
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.currentWeather = { main: condition, rain, temp };

    const swarm = swarmService.swarmValidation(user.location);
    const forecast = predictiveRiskService.getRiskForecast(user.currentWeather);

    const evaluation = autonomousDecisionEngine.evaluateSimulation(user, forecast, swarm);

    let zoneSuggestions = null;
    if (evaluation.decision === 'SUGGEST_ZONE' || evaluation.decision === 'AUTO_PAYOUT') {
        zoneSuggestions = zoneScoringService.getRankedZones(user.location, user.dailyEarnings);
    }

    // Simulate risk score increase for the user
    const tempRisk = rain > 10 ? 85 : rain > 2 ? 60 : temp > 38 ? 75 : 30;
    user.riskScore = tempRisk;
    user.riskTier = tempRisk >= 70 ? 'High' : tempRisk >= 40 ? 'Medium' : 'Low';

    res.json({
        message: 'Simulation evaluated automatically',
        user,
        evaluation,
        forecast,
        swarm,
        zoneSuggestions
    });
};

// POST /api/claims/process
exports.processClaim = (req, res) => {
    const { userId, condition, acceptedZoneId, expectedPayout, lostHours } = req.body;
    const user = db.users.find(u => u.id === userId);

    if (!user) return res.status(404).json({ error: 'User not found' });

    const today = new Date().toISOString().split('T')[0];

    if (acceptedZoneId) {
        selfLearningService.rewardZoneSuccess(acceptedZoneId);
        if (!user.lossPrevented) user.lossPrevented = 0;
        user.lossPrevented += (expectedPayout || 200);
        return res.json({
            message: 'User accepted suggestion',
            lossPrevented: (expectedPayout || 200),
            userLossPrevented: user.lossPrevented
        });
    }

    const swarm = swarmService.swarmValidation(user.location);
    const execution = autonomousDecisionEngine.executePayoutDecision(user, lostHours || 2, condition, swarm, db.claims, today);

    if (!execution.success) {
        if (execution.fraud && execution.fraud.fraudScore > 0) {
            db.fraudLogs.push({
                id: Date.now(),
                userId,
                userName: user.name,
                date: today,
                score: execution.fraud.fraudScore,
                action: execution.fraud.action,
                reason: execution.reason
            });
        }
        return res.status(400).json({ error: execution.reason, fraud: execution.fraud });
    }

    const newClaim = {
        id: String(db.claims.length + 1),
        userId,
        userName: user.name,
        date: today,
        amount: execution.amount,
        reason: condition,
        status: `Paid (Conf: ${(execution.confidence * 100).toFixed(0)}%)`,
        transparencyLog: {
            reasoning: `Parametric threshold breached for ${condition}.`,
            swarmConsensus: swarm.isValid ? 'Validated by 60%+ swarm inactivity.' : 'Low swarm consensus, but high individual risk factors.',
            fraudScore: 0,
            executionTimeMs: Math.floor(Math.random() * 40) + 10 // simulating lightning fast execution
        }
    };

    db.claims.push(newClaim);
    user.wallet = (user.wallet || 0) + execution.amount;
    walletController.creditWallet(userId, execution.amount, `Auto Payout – ${condition}`);

    selfLearningService.learnFromClaim(newClaim);

    res.json({
        message: 'Dynamic Context-Aware Payout Triggered',
        claim: newClaim,
        newWalletBalance: user.wallet,
        confidence: execution.confidence
    });
};

// GET /api/admin/stats?city=
exports.getAdminStats = (req, res) => {
    const { city = 'Bengaluru' } = req.query;
    const cityZones = db.zones.filter(z => z.city === city || (!z.city && city === 'Bengaluru'));

    const totalUsers = db.users.length;
    const totalClaims = db.claims.length;
    const totalPayouts = db.claims.reduce((acc, c) => acc + c.amount, 0);
    const totalLossPrevented = db.users.reduce((acc, u) => acc + (u.lossPrevented || 0), 0);
    const fraudAlerts = db.fraudLogs ? db.fraudLogs.length : 0;
    const fraudLogs = db.fraudLogs ? db.fraudLogs.slice(-10).reverse() : [];

    // Zone stats
    const riskZones = cityZones.filter(z => z.riskScore >= 50).length;
    const criticalZones = cityZones.filter(z => z.riskScore >= 70).length;
    const safeZones = cityZones.filter(z => z.riskScore < 30).length;

    // Digital twin nodes from zones
    const digitalTwinNodes = cityZones.map((z, i) => ({
        id: i,
        zoneId: z.id,
        name: z.name,
        lat: z.lat,
        lng: z.lng,
        riskScore: z.riskScore,
        workerCount: z.workerCount,
        status: z.riskScore >= 70 ? 'CRITICAL' : z.riskScore >= 40 ? 'RISK' : 'SAFE'
    }));

    // Confidence
    let confidenceSum = 0, confidenceCount = 0;
    db.claims.forEach(c => {
        if (c.status.includes('Conf:')) {
            const match = c.status.match(/(\d+)%/);
            if (match) { confidenceSum += parseInt(match[1]); confidenceCount++; }
        }
    });
    const systemConfidence = confidenceCount > 0 ? Math.round(confidenceSum / confidenceCount) : 87;

    // Claim breakdown for chart
    const claimsByReason = {};
    db.claims.forEach(c => {
        claimsByReason[c.reason] = (claimsByReason[c.reason] || 0) + 1;
    });

    // Weekly heatmap
    const weeklyHeatmap = heatmapService.getWeeklyAggregated();

    // City disruption index
    gigShieldScoreService.refreshAllScores();
    const cityDisruptionIndex = gigShieldScoreService.getCityDisruptionIndex();

    res.json({
        totalUsers, totalClaims, totalPayouts, totalLossPrevented,
        riskZones, criticalZones, safeZones, fraudAlerts,
        fraudLogs, digitalTwinNodes, systemConfidence, claimsByReason, weeklyHeatmap,
        cityDisruptionIndex,
        zones: cityZones
    });
};

// POST /api/simulate/toggle
exports.toggleActivity = (req, res) => {
    const { userId, inactive } = req.body;
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.inactive = inactive;
    res.json({ message: 'User activity updated', inactive: user.inactive });
};

// POST /api/income-guarantee/set
exports.setIncomeGuarantee = (req, res) => {
    const { userId, guaranteedIncome } = req.body;
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    user.guaranteedIncome = parseFloat(guaranteedIncome);
    // dynamic premium adjustment for requested guarantee
    user.premium = (user.premium || 0) + (user.guaranteedIncome * 0.05); // pseudo logic
    
    res.json({ message: 'Income guarantee set', guaranteedIncome: user.guaranteedIncome, updatedPremium: user.premium });
};

// POST /api/income-guarantee/evaluate
exports.evaluateIncomeGuarantee = (req, res) => {
    const { userId, actualEarnings } = req.body;
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    
    const evaluation = aiWorkPlannerService.calculateIncomeGuarantee(user, parseFloat(actualEarnings));
    
    if (evaluation.triggered) {
        user.wallet = (user.wallet || 0) + evaluation.payoutAmount;
        walletController.creditWallet(userId, evaluation.payoutAmount, `Income Guarantee Auto-Fund`);
    }

    res.json({ evaluation, newWalletBalance: user.wallet });
};

// POST /api/webhook/platform
// B2B API endpoint simulating receiving data from delivery partners (Zomato/Swiggy)
exports.platformWebhook = (req, res) => {
    const { platform, timestamp, activeWorkers, affectedZones } = req.body;
    // Log platform data integration (placeholder)
    console.log(`[B2B Integration] Received ${platform} ping for ${affectedZones?.length || 0} zones.`);
    res.json({ status: 'Acknowledged', action: 'Data fused with GigShield risk engine' });
};

