const express = require('express');
const { getBalance, getTransactions, depositStripe, depositMpesa, withdrawMpesa } = require('../controllers/walletController');

const router = express.Router();

router.get('/balance', getBalance);
router.get('/transactions', getTransactions);
router.post('/deposit/stripe', depositStripe);
router.post('/deposit/mpesa', depositMpesa);
router.post('/withdraw/mpesa', withdrawMpesa);

module.exports = router;