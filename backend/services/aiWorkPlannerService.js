const db = require('../database/db');

exports.generateDailyPlan = (user, forecast, zones) => {
    // Generate a smart daily plan based on forecast and zones
    const highRiskHours = forecast.timeline.filter(t => t.disruptionProbability >= 50);
    
    let strategy = "Weather looks stable. Stick to normal delivery routines.";
    let bestWorkingHours = "9:00 AM - 6:00 PM";
    let earningsAtRisk = 0;
    
    if (highRiskHours.length > 0) {
        const riskStart = highRiskHours[0].hourOffset || 3;
        strategy = `Action Required: High disruption risk expected in ${riskStart} hours due to ${highRiskHours[0].main || 'weather'}. Suggest shifting to high-demand Safe Zones before the event.`;
        bestWorkingHours = `Shift focus to before +${riskStart}h`;
        
        // Calculate earnings at risk roughly: 15% of daily target per risky hour blocked
        const blockedHours = highRiskHours.length * 3; // each block is ~3h
        earningsAtRisk = Math.min(user.dailyEarnings || 800, blockedHours * ((user.dailyEarnings || 800) / 8)); // Assuming 8hr workday
    }

    // Best zones (sort safe + high demand)
    const bestZones = zones
        .filter(z => z.riskScore < 50)
        .sort((a, b) => b.demand - a.demand)
        .slice(0, 3)
        .map(z => z.name);

    return {
        strategy,
        bestWorkingHours,
        bestZones,
        earningsAtRisk: parseFloat(earningsAtRisk.toFixed(2))
    };
};

exports.calculateIncomeGuarantee = (user, actualEarnings) => {
    const target = user.guaranteedIncome || 0;
    if (target === 0) return { triggered: false, amount: 0 };
    
    if (actualEarnings < target) {
        return {
            triggered: true,
            payoutAmount: parseFloat((target - actualEarnings).toFixed(2)),
            message: "Earnings fell below daily guarantee floor."
        };
    }
    
    return { triggered: false, amount: 0 };
};
