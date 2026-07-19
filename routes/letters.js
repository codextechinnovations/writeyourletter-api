const express = require('express');
const router = express.Router();
const Letter = require('../models/Letter');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

router.use(auth);

// Get all letters for user
router.get('/', asyncHandler(async (req, res) => {
  const letters = await Letter.find({ user: req.userId })
    .sort({ createdAt: -1 })
    .select('-responses');
  res.json(letters);
}));

// Get single letter
router.get('/:id', asyncHandler(async (req, res) => {
  const letter = await Letter.findOne({ _id: req.params.id, user: req.userId });
  if (!letter) {
    return res.status(404).json({ error: 'Letter not found' });
  }
  res.json(letter);
}));

// Save a new letter
router.post('/', asyncHandler(async (req, res) => {
  const { prompt, letterType, language, content, responses } = req.body;

  const letter = new Letter({
    user: req.userId,
    prompt,
    letterType,
    language,
    content,
    responses,
  });

  await letter.save();
  res.status(201).json({ message: 'Letter saved', letter });
}));

// Update a letter
router.put('/:id', asyncHandler(async (req, res) => {
  const letter = await Letter.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    req.body,
    { new: true }
  );

  if (!letter) {
    return res.status(404).json({ error: 'Letter not found' });
  }

  res.json({ message: 'Letter updated', letter });
}));

// Delete a letter
router.delete('/:id', asyncHandler(async (req, res) => {
  const letter = await Letter.findOneAndDelete({ _id: req.params.id, user: req.userId });

  if (!letter) {
    return res.status(404).json({ error: 'Letter not found' });
  }

  res.json({ message: 'Letter deleted' });
}));

// Delete all letters
router.delete('/', asyncHandler(async (req, res) => {
  await Letter.deleteMany({ user: req.userId });
  res.json({ message: 'All letters deleted' });
}));

module.exports = router;
