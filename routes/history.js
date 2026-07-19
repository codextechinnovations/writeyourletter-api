const express = require('express');
const router = express.Router();
const HistoryItem = require('../models/HistoryItem');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(auth);

// List history items with filters
router.get('/', asyncHandler(async (req, res) => {
  const {
    type,
    archived,
    search,
    page = 1,
    limit = 20,
  } = req.query;

  const query = { user: req.userId };

  if (type) {
    query.type = type;
  }
  if (archived !== undefined) {
    query.archived = archived === 'true';
  }
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    HistoryItem.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    HistoryItem.countDocuments(query),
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

// Archive a history item
router.patch('/:id/archive', asyncHandler(async (req, res) => {
  const item = await HistoryItem.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { archived: true },
    { new: true }
  );

  if (!item) {
    return res.status(404).json({ error: 'History item not found' });
  }

  res.json({ message: 'History item archived', item });
}));

// Restore an archived history item
router.patch('/:id/restore', asyncHandler(async (req, res) => {
  const item = await HistoryItem.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { archived: false },
    { new: true }
  );

  if (!item) {
    return res.status(404).json({ error: 'History item not found' });
  }

  res.json({ message: 'History item restored', item });
}));

module.exports = router;
