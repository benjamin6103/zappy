const express = require('express');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const crypto = require('crypto');
const logger = require('../config/logger');

const router = express.Router();

router.post('/callback', async (req, res) => {
  try {
    const webhookSecret = process.env.MPESA_WEBHOOK_SECRET;
    if (webhookSecret) {
      const signature = req.headers['x-mpesa-signature'];
      const computed = crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(req.body)).digest('hex');
      if (!signature || signature !== computed) {
        return res.status(401).json({ ResultCode: 1, ResultDesc: 'Invalid webhook signature' });
      }
    }

    const { Body } = req.body;
    if (Body?.stkCallback?.ResultCode === 0) {
      const metadata = Body.stkCallback.CallbackMetadata?.Item || [];
      const amount = Number(metadata.find((item) => item.Name === 'Amount')?.Value || 0);
      const receipt = metadata.find((item) => item.Name === 'MpesaReceiptNumber')?.Value;
      const userId =
        metadata.find((item) => item.Name === 'AccountReference')?.Value ||
        Body.stkCallback.AccountReference;

      if (!userId || !receipt || amount <= 0) {
        return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid callback payload' });
      }

      const existing = await Transaction.findOne({ referenceId: receipt });
      if (existing) {
        return res.json({ ResultCode: 0, ResultDesc: 'Already processed' });
      }

      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          const wallet = await Wallet.findOne({ userId }).session(session);
          if (!wallet) {
            throw new Error('Wallet not found');
          }

          wallet.balance += amount;
          await wallet.save({ session });
          await Transaction.create(
            [{ userId, type: 'deposit', amount, referenceId: receipt, description: `M-Pesa ${receipt}` }],
            { session }
          );
        });
      } finally {
        await session.endSession();
      }
    }

    res.json({ ResultCode: 0 });
  } catch (error) {
    logger.error('M-Pesa callback processing failed', error);
    res.status(500).json({ ResultCode: 1, ResultDesc: 'Internal error' });
  }
});

router.post('/timeout', (req, res) => {
  logger.warn('M-Pesa Timeout', { body: req.body });
  res.json({ ResultCode: 0 });
});

module.exports = router;