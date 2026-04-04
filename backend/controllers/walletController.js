const db = require('../database/db');

// Initialize wallet for a user if not exists
const initWallet = (userId) => {
    if (!db.wallets[userId]) {
        db.wallets[userId] = {
            balance: 0,
            savings: 0,
            transactions: []
        };
    }
    return db.wallets[userId];
};

// GET /api/wallet/:userId
exports.getWallet = (req, res) => {
    const { userId } = req.params;
    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const wallet = initWallet(userId);
    // Sync with user's wallet field
    wallet.balance = user.wallet || 0;

    res.json({
        userId,
        balance: wallet.balance,
        savings: wallet.savings,
        transactions: wallet.transactions.slice().reverse().slice(0, 20),
        totalProtected: db.claims.filter(c => c.userId === userId).reduce((acc, c) => acc + c.amount, 0)
    });
};

// POST /api/wallet/transfer-to-savings
exports.transferToSavings = (req, res) => {
    const { userId, amount } = req.body;
    if (!userId || !amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid transfer request' });
    }

    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const wallet = initWallet(userId);
    wallet.balance = user.wallet || 0;

    if (amount > wallet.balance) {
        return res.status(400).json({ error: 'Insufficient wallet balance' });
    }

    // Perform transfer
    wallet.balance -= amount;
    wallet.savings += amount;
    user.wallet = wallet.balance;

    wallet.transactions.push({
        id: Date.now(),
        type: 'SAVINGS_DEPOSIT',
        amount,
        timestamp: new Date().toISOString(),
        description: 'Transferred to Savings Bucket'
    });

    res.json({
        message: 'Transfer successful',
        balance: wallet.balance,
        savings: wallet.savings
    });
};

// POST /api/wallet/withdraw-savings
exports.withdrawSavings = (req, res) => {
    const { userId, amount } = req.body;
    if (!userId || !amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid withdrawal request' });
    }

    const user = db.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const wallet = initWallet(userId);
    if (amount > wallet.savings) {
        return res.status(400).json({ error: 'Insufficient savings balance' });
    }

    wallet.savings -= amount;
    wallet.balance += amount;
    user.wallet = wallet.balance;

    wallet.transactions.push({
        id: Date.now(),
        type: 'SAVINGS_WITHDRAW',
        amount,
        timestamp: new Date().toISOString(),
        description: 'Withdrawn from Savings Bucket'
    });

    res.json({
        message: 'Withdrawal successful',
        balance: wallet.balance,
        savings: wallet.savings
    });
};

// Utility: credit amount to user wallet (called from claims)
exports.creditWallet = (userId, amount, description) => {
    const wallet = initWallet(userId);
    wallet.balance += amount;
    wallet.transactions.push({
        id: Date.now(),
        type: 'CLAIM_PAYOUT',
        amount,
        timestamp: new Date().toISOString(),
        description: description || 'Auto Claim Payout'
    });
};
