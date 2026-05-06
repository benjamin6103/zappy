const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  goal: { type: String, required: true },
  amount: { type: Number, required: true },
  target: { type: Number, required: true },
  date: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Goal', goalSchema);