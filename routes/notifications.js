const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const PushToken = require('../models/PushToken');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(auth);

// List notifications for the authenticated user
router.get('/', asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, unreadOnly = false } = req.query;

  const query = { user: req.userId };
  if (unreadOnly === 'true') {
    query.read = false;
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Notification.countDocuments(query),
    Notification.countDocuments({ user: req.userId, read: false }),
  ]);

  res.json({
    notifications,
    unreadCount,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
}));

// Mark all notifications as read
// NOTE: this route must be defined before '/:id/read' to avoid being treated as an ID
router.patch('/read-all', asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { user: req.userId, read: false },
    { read: true }
  );

  res.json({ message: 'All notifications marked as read', modified: result.modifiedCount });
}));

// Mark a single notification as read
router.patch('/:id/read', asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { read: true },
    { new: true }
  );

  if (!notification) {
    return res.status(404).json({ error: 'Notification not found' });
  }

  res.json({ message: 'Notification marked as read', notification });
}));

// Register a push token for the authenticated user
router.post('/push-token', asyncHandler(async (req, res) => {
  const { token, platform = 'android' } = req.body;

  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'Push token is required' });
  }

  const pushToken = await PushToken.findOneAndUpdate(
    { user: req.userId, token },
    { user: req.userId, token, platform },
    { new: true, upsert: true }
  );

  res.status(201).json({ message: 'Push token registered', pushToken });
}));

module.exports = router;
