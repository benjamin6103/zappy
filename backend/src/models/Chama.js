const mongoose = require('mongoose');

const chamaSchema = new mongoose.Schema({
  name: { type: String, required: true },
  members: [{ type: String }], // Clerk userIds
  contributions: [{ userId: String, amount: Number, date: Date }],
  total: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Chama', chamaSchema);