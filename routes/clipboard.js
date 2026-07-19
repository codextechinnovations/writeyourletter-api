const express = require('express');
const router = express.Router();
const ClipboardItem = require('../models/ClipboardItem');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(auth);

// List clipboard items with pagination, search and pinned filter
router.get('/', asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    search = '',
    pinned,
    collection,
    label,
  } = req.query;

  const query = { user: req.userId };

  if (pinned !== undefined) {
    query.pinned = pinned === 'true';
  }
  if (collection) {
    query.collections = { $in: [collection] };
  }
  if (label) {
    query.labels = { $in: [label] };
  }
  if (search) {
    query.$or = [
      { content: { $regex: search, $options: 'i' } },
      { labels: { $in: [new RegExp(search, 'i')] } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    ClipboardItem.find(query)
      .sort({ pinned: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limitNum),
    ClipboardItem.countDocuments(query),
  ]);

  res.json({
    items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
}));

// Create a new clipboard item
router.post('/', asyncHandler(async (req, res) => {
  const { content, labels = [], collections = [], pinned = false, source, deviceName, platform } = req.body;

  if (!content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Content is required' });
  }

  const item = new ClipboardItem({
    user: req.userId,
    content,
    labels,
    collections,
    pinned,
    source,
    deviceName,
    platform,
  });

  await item.save();
  res.status(201).json({ message: 'Clipboard item created', item });

  // Emit real-time sync event
  const realtimeService = require('../services/realtime');
  realtimeService.emitToUser(req.userId, 'clipboard_sync', { item });
}));

// Update a clipboard item (labels, collections)
router.put('/:id', asyncHandler(async (req, res) => {
  const { content, labels, collections } = req.body;
  const updateData = {};

  if (content !== undefined) updateData.content = content;
  if (labels !== undefined) updateData.labels = labels;
  if (collections !== undefined) updateData.collections = collections;

  const item = await ClipboardItem.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    updateData,
    { new: true }
  );

  if (!item) {
    return res.status(404).json({ error: 'Clipboard item not found' });
  }

  res.json({ message: 'Clipboard item updated', item });
}));

// Delete a clipboard item
router.delete('/:id', asyncHandler(async (req, res) => {
  const item = await ClipboardItem.findOneAndDelete({ _id: req.params.id, user: req.userId });

  if (!item) {
    return res.status(404).json({ error: 'Clipboard item not found' });
  }

  res.json({ message: 'Clipboard item deleted' });
}));

// Pin or unpin a clipboard item
router.patch('/:id/pin', asyncHandler(async (req, res) => {
  const { pinned } = req.body;

  if (pinned === undefined) {
    return res.status(400).json({ error: 'Pinned status is required' });
  }

  const item = await ClipboardItem.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { pinned: Boolean(pinned) },
    { new: true }
  );

  if (!item) {
    return res.status(404).json({ error: 'Clipboard item not found' });
  }

  res.json({ message: `Clipboard item ${item.pinned ? 'pinned' : 'unpinned'}`, item });
}));

module.exports = router;
