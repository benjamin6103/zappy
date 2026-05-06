const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const Stripe = require('stripe');
const axios = require('axios');
const Joi = require('joi');

const getStripeClient = () => {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('Stripe is not configured');
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
};

const getAccessToken = async () => {
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString('base64');
  const { data } = await axios.get('https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: `Basic ${auth}` },
  });
  return data.access_token;
};

exports.getBalance = async (req, res) => {
  try {
    let wallet = await Wallet.findOne({ userId: req.auth.userId });
    if (!wallet) wallet = new Wallet({ userId: req.auth.userId });
    await wallet.save();
    res.json({ amount: wallet.balance });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.depositStripe = async (req, res) => {
  const schema = Joi.object({ amount: Joi.number().min(1).required() });
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const stripe = getStripeClient();
    const { amount } = req.body;
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amount * 100,
      currency: 'usd', // Adjust as needed
      metadata: { userId: req.auth.userId },
    });
    res.json({ clientSecret: paymentIntent.client_secret });
  } catch (err) {
    res.status(500).json({ message: 'Stripe error' });
  }
};

exports.depositMpesa = async (req, res) => {
  const schema = Joi.object({ amount: Joi.number().min(1).required(), phone: Joi.string().required() });
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { amount, phone } = req.body;
    const idempotencyKey = req.headers['x-idempotency-key'];
    if (idempotencyKey) {
      const existing = await Transaction.findOne({ referenceId: idempotencyKey, userId: req.auth.userId });
      if (existing) {
        return res.json({ message: 'M-Pesa STK Push already initiated', referenceId: idempotencyKey });
      }
    }
    const token = await getAccessToken();
    const timestamp = new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
    const password = Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`).toString('base64');

    const payload = {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: `${process.env.BASE_URL}/api/mpesa/callback`,
      AccountReference: req.auth.userId, // Use for mapping
      TransactionDesc: 'Deposit to Branes Wallet',
    };

    await axios.post('https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest', payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (idempotencyKey) {
      await new Transaction({
        userId: req.auth.userId,
        type: 'deposit-pending',
        amount,
        referenceId: idempotencyKey,
        description: 'M-Pesa deposit initiated',
      }).save();
    }
    res.json({ message: 'M-Pesa STK Push initiated', referenceId: idempotencyKey || undefined });
  } catch (err) {
    res.status(500).json({ message: 'M-Pesa error' });
  }
};

exports.withdrawMpesa = async (req, res) => {
  const schema = Joi.object({ amount: Joi.number().min(1).required(), phone: Joi.string().required() });
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { amount, phone } = req.body;
    const idempotencyKey = req.headers['x-idempotency-key'];
    if (idempotencyKey) {
      const existing = await Transaction.findOne({ referenceId: idempotencyKey, userId: req.auth.userId });
      if (existing) {
        return res.json({ message: 'Withdrawal already initiated', referenceId: idempotencyKey });
      }
    }

    const token = await getAccessToken();
    const securityCredential = Buffer.from(process.env.MPESA_INITIATOR_PASSWORD).toString('base64'); // Encrypt in prod

    const payload = {
      InitiatorName: process.env.MPESA_INITIATOR_NAME,
      SecurityCredential: securityCredential,
      CommandID: 'BusinessPayment',
      Amount: amount,
      PartyA: process.env.MPESA_SHORTCODE,
      PartyB: phone,
      Remarks: 'Withdrawal from Branes',
      QueueTimeOutURL: `${process.env.BASE_URL}/api/mpesa/timeout`,
      ResultURL: `${process.env.BASE_URL}/api/mpesa/callback`,
      Occasion: req.auth.userId, // For mapping
    };

    await axios.post('https://sandbox.safaricom.co.ke/mpesa/b2c/v1/paymentrequest', payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const wallet = await Wallet.findOne({ userId: req.auth.userId }).session(session);
        if (!wallet || wallet.balance < amount) {
          throw new Error('Insufficient balance');
        }

        wallet.balance -= amount;
        await wallet.save({ session });
        await Transaction.create(
          [{
            userId: req.auth.userId,
            type: 'withdraw',
            amount: -amount,
            referenceId: idempotencyKey || undefined,
            description: 'M-Pesa Withdrawal',
          }],
          { session }
        );
      });
    } catch (error) {
      if (error.message === 'Insufficient balance') {
        return res.status(400).json({ message: 'Insufficient balance' });
      }
      throw error;
    } finally {
      await session.endSession();
    }

    res.json({ message: 'Withdrawal initiated', referenceId: idempotencyKey || undefined });
  } catch (err) {
    res.status(500).json({ message: 'M-Pesa error' });
  }
};

exports.getTransactions = async (req, res) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const transactions = await Transaction.find({ userId: req.auth.userId }).sort({ date: -1 }).limit(limit);
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};