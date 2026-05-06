const Investment = require('../models/Investment');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const Joi = require('joi');

exports.createInvestment = async (req, res) => {
  const schema = Joi.object({ type: Joi.string().required(), amount: Joi.number().min(1).required() });
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { type, amount } = req.body;
    const session = await mongoose.startSession();
    let investment;

    try {
      await session.withTransaction(async () => {
        const wallet = await Wallet.findOne({ userId: req.auth.userId }).session(session);
        if (!wallet || wallet.balance < amount) {
          throw new Error('Insufficient balance');
        }

        wallet.balance -= amount;
        await wallet.save({ session });

        [investment] = await Investment.create([{ userId: req.auth.userId, type, amount }], { session });
        await Transaction.create([{ userId: req.auth.userId, type: 'investment', amount: -amount }], { session });
      });
    } catch (error) {
      if (error.message === 'Insufficient balance') {
        return res.status(400).json({ message: 'Insufficient balance' });
      }
      throw error;
    } finally {
      await session.endSession();
    }

    res.json(investment);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getInvestments = async (req, res) => {
  try {
    const investments = await Investment.find({ userId: req.auth.userId });
    res.json(investments);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};