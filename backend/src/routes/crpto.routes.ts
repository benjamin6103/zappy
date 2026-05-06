const express = require('express');
const {
  getCryptoHoldings,
  getCryptoPrices,
  executeTrade,
  getTradeHistory,
  getWalletBalance,
} = require('../controllers/cryptocontroller');
const { authMiddleware } = require('../middleware/auth.middleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * GET /api/crypto/holdings
 * Get user's crypto holdings with current prices and portfolio stats
 */
router.get('/holdings', getCryptoHoldings);

/**
 * GET /api/crypto/prices?symbols=BTC,ETH,MATIC
 * Get current prices for specified crypto symbols
 */
router.get('/prices', getCryptoPrices);

/**
 * POST /api/crypto/trade
 * Execute a cryptocurrency trade/swap
 * Body: { from: string, to: string, amount: number }
 */
router.post('/trade', executeTrade);

/**
 * GET /api/crypto/trades?limit=10
 * Get trade history
 */
router.get('/trades', getTradeHistory);

/**
 * GET /api/crypto/balance/:symbol
 * Get balance for specific crypto
 */
router.get('/balance/:symbol', getWalletBalance);

module.exports = router;
