const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(auth);

// Default limits per plan
const PLAN_LIMITS = {
  free: { letters: 5, aiRequests: 10, exports: 3, storage: 50 },
  basic: { letters: 50, aiRequests: 100, exports: 20, storage: 500 },
  pro: { letters: 500, aiRequests: 1000, exports: 100, storage: 5000 },
  enterprise: { letters: -1, aiRequests: -1, exports: -1, storage: -1 },
};

// Ensure the user has a subscription document
async function getOrCreateSubscription(userId) {
  let subscription = await Subscription.findOne({ user: userId });

  if (!subscription) {
    subscription = new Subscription({
      user: userId,
      plan: 'free',
      limits: PLAN_LIMITS.free,
    });
    await subscription.save();
  }

  return subscription;
}

// Get current subscription details
router.get('/', asyncHandler(async (req, res) => {
  const subscription = await getOrCreateSubscription(req.userId);
  res.json({ subscription });
}));

// Get usage stats
router.get('/usage', asyncHandler(async (req, res) => {
  const subscription = await getOrCreateSubscription(req.userId);

  const usagePercentages = {};
  for (const key of Object.keys(subscription.usage.toObject())) {
    const limit = subscription.limits[key];
    const used = subscription.usage[key];
    usagePercentages[key] = limit === -1 ? 0 : Math.min(100, Math.round((used / limit) * 100));
  }

  res.json({
    subscription,
    usagePercentages,
  });
}));

// Upgrade subscription plan
router.post('/upgrade', asyncHandler(async (req, res) => {
  const { plan } = req.body;

  if (!plan || !PLAN_LIMITS[plan]) {
    return res.status(400).json({ error: 'Valid plan is required' });
  }

  const subscription = await Subscription.findOneAndUpdate(
    { user: req.userId },
    {
      plan,
      limits: PLAN_LIMITS[plan],
      status: 'active',
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    { new: true, upsert: true }
  );

  res.json({ message: `Subscription upgraded to ${plan}`, subscription });
}));

module.exports = router;
