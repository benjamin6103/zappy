const Chama = require('../models/Chama');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const Joi = require('joi');

exports.createChama = async (req, res) => {
  const schema = Joi.object({ name: Joi.string().required() });
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { name } = req.body;
    const chama = new Chama({ name, members: [req.auth.userId] });
    await chama.save();
    res.json(chama);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.contribute = async (req, res) => {
  const schema = Joi.object({ chamaId: Joi.string().required(), amount: Joi.number().min(1).required() });
  const { error } = schema.validate(req.body);
  if (error) return res.status(400).json({ message: error.details[0].message });

  try {
    const { chamaId, amount } = req.body;
    const session = await mongoose.startSession();
    let chama;
    try {
      await session.withTransaction(async () => {
        chama = await Chama.findById(chamaId).session(session);
        if (!chama) {
          throw new Error('Chama not found');
        }
        if (!chama.members.includes(req.auth.userId)) {
          throw new Error('Not a member');
        }

        const wallet = await Wallet.findOne({ userId: req.auth.userId }).session(session);
        if (!wallet || wallet.balance < amount) {
          throw new Error('Insufficient balance');
        }

        wallet.balance -= amount;
        await wallet.save({ session });

        chama.contributions.push({ userId: req.auth.userId, amount, date: new Date() });
        chama.total += amount;
        await chama.save({ session });

        await Transaction.create(
          [{ userId: req.auth.userId, type: 'chama-contribution', amount: -amount, description: `Contribution to ${chama.name}` }],
          { session }
        );
      });
    } catch (error) {
      if (error.message === 'Not a member') {
        return res.status(403).json({ message: 'Not a member' });
      }
      if (error.message === 'Insufficient balance') {
        return res.status(400).json({ message: 'Insufficient balance' });
      }
      if (error.message === 'Chama not found') {
        return res.status(404).json({ message: 'Chama not found' });
      }
      throw error;
    } finally {
      await session.endSession();
    }

    res.json(chama);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getChamas = async (req, res) => {
  try {
    const chamas = await Chama.find({ members: req.auth.userId });
    res.json(chamas);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};