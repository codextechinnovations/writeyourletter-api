const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  plan: {
    type: String,
    enum: ['free', 'basic', 'pro', 'enterprise'],
    default: 'free',
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'cancelled', 'past_due'],
    default: 'active',
  },
  currentPeriodStart: {
    type: Date,
    default: Date.now,
  },
  currentPeriodEnd: {
    type: Date,
    default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  },
  usage: {
    letters: { type: Number, default: 0 },
    aiRequests: { type: Number, default: 0 },
    exports: { type: Number, default: 0 },
    storage: { type: Number, default: 0 }, // in MB
  },
  limits: {
    letters: { type: Number, default: 5 },
    aiRequests: { type: Number, default: 10 },
    exports: { type: Number, default: 3 },
    storage: { type: Number, default: 50 }, // in MB
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
