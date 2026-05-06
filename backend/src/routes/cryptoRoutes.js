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

router.get('/holdings', getCryptoHoldings);
router.get('/prices', getCryptoPrices);
router.post('/trade', executeTrade);
router.get('/trades', getTradeHistory);
router.get('/balance/:symbol', getWalletBalance);

module.exports = router;
