const express = require('express');
const router = express.Router();
const adminWalletTransactionsController = require('../controllers/adminWalletTransactionsController');
const adminMiddleware = require('../middleware/adminMiddleware');

// Apply admin middleware to all routes
router.use(adminMiddleware);

// Get all wallet transactions
router.get('/wallet-transactions', adminWalletTransactionsController.getAllWalletTransactions);

// Update wallet transaction status
router.put('/wallet-transactions/:id', adminWalletTransactionsController.updateWalletTransactionStatus);

module.exports = router;
