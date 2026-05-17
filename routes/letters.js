const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Letter = require('../models/Letter');
const User = require('../models/User');

// Middleware to verify token
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default_secret');
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    
    req.user = user;
    req.userId = decoded.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// Get all letters for user
router.get('/', auth, async (req, res) => {
  try {
    const letters = await Letter.find({ user: req.userId })
      .sort({ createdAt: -1 })
      .select('-responses');
    res.json(letters);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching letters' });
  }
});

// Get single letter
router.get('/:id', auth, async (req, res) => {
  try {
    const letter = await Letter.findOne({ _id: req.params.id, user: req.userId });
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    res.json(letter);
  } catch (error) {
    res.status(500).json({ error: 'Error fetching letter' });
  }
});

// Save a new letter
router.post('/', auth, async (req, res) => {
  try {
    const { prompt, letterType, language, content, responses } = req.body;

    const letter = new Letter({
      user: req.userId,
      prompt,
      letterType,
      language,
      content,
      responses
    });

    await letter.save();
    res.status(201).json({ message: 'Letter saved', letter });
  } catch (error) {
    res.status(500).json({ error: 'Error saving letter' });
  }
});

// Update a letter
router.put('/:id', auth, async (req, res) => {
  try {
    const letter = await Letter.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      req.body,
      { new: true }
    );
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    res.json({ message: 'Letter updated', letter });
  } catch (error) {
    res.status(500).json({ error: 'Error updating letter' });
  }
});

// Delete a letter
router.delete('/:id', auth, async (req, res) => {
  try {
    const letter = await Letter.findOneAndDelete({ _id: req.params.id, user: req.userId });
    
    if (!letter) {
      return res.status(404).json({ error: 'Letter not found' });
    }
    
    res.json({ message: 'Letter deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting letter' });
  }
});

// Delete all letters
router.delete('/', auth, async (req, res) => {
  try {
    await Letter.deleteMany({ user: req.userId });
    res.json({ message: 'All letters deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Error deleting letters' });
  }
});

module.exports = router;