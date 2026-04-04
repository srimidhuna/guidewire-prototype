const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const insuranceController = require('../controllers/insuranceController');
const zoneController = require('../controllers/zoneController');
const walletController = require('../controllers/walletController');

// ── User Auth ──────────────────────────────────────────────────────────
router.post('/register', userController.register);
router.post('/login', userController.login);
router.get('/user/:id', userController.getUser);

// ── Insurance, Weather & Simulation ───────────────────────────────────
router.get('/weather/:location', insuranceController.getWeatherAndPricing);
router.get('/weather/forecast/:location', insuranceController.getWeatherForecast);
router.post('/simulate/condition', insuranceController.simulateCondition);
router.post('/simulate/toggle', insuranceController.toggleActivity);
router.post('/claims/process', insuranceController.processClaim);

// ── Guarantee & B2B ───────────────────────────────────────────────────
router.post('/income-guarantee/set', insuranceController.setIncomeGuarantee);
router.post('/income-guarantee/evaluate', insuranceController.evaluateIncomeGuarantee);
router.post('/webhook/platform', insuranceController.platformWebhook);

// ── Admin ──────────────────────────────────────────────────────────────
router.get('/admin/stats', insuranceController.getAdminStats);

// ── Zones & Micro-Zone Intelligence ───────────────────────────────────
router.get('/zones', zoneController.getAllZones);
router.get('/zones/heatmap', zoneController.getHeatmap);
router.get('/zones/recommendations', zoneController.getRecommendations);
router.get('/zones/gigshield-scores', zoneController.getGigShieldScores);

// ── Wallet & Savings ──────────────────────────────────────────────────
router.get('/wallet/:userId', walletController.getWallet);
router.post('/wallet/transfer-to-savings', walletController.transferToSavings);
router.post('/wallet/withdraw-savings', walletController.withdrawSavings);

module.exports = router;
