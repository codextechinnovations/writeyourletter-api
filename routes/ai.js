const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const aiService = require('../services/geminiService');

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

router.post('/generate', auth, async (req, res) => {
  try {
    const { prompt, language, letterType } = req.body;
    
    if (!prompt || !language || !letterType) {
      return res.status(400).json({ error: 'Missing required fields: prompt, language, letterType' });
    }

    const content = await aiService.generateLetter(prompt, language, letterType);
    res.json({ content, language, letterType });
  } catch (error) {
    console.error('Generate Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate letter' });
  }
});

router.post('/generate-all', auth, async (req, res) => {
  try {
    const { prompt, letterType } = req.body;
    
    if (!prompt || !letterType) {
      return res.status(400).json({ error: 'Missing required fields: prompt, letterType' });
    }

    const responses = await aiService.generateAllLanguages(prompt, letterType);
    res.json({ responses, letterType });
  } catch (error) {
    console.error('Generate All Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate letters' });
  }
});

router.post('/analyze', auth, async (req, res) => {
  try {
    const { letterText } = req.body;
    
    if (!letterText) {
      return res.status(400).json({ error: 'Missing required field: letterText' });
    }

    const analysis = await aiService.analyzeLetter(letterText);
    res.json({ analysis });
  } catch (error) {
    console.error('Analyze Error:', error);
    res.status(500).json({ error: error.message || 'Failed to analyze letter' });
  }
});

router.post('/reply', auth, async (req, res) => {
  try {
    const { analyzedLetter, language, replyType, customReplyType } = req.body;
    
    if (!analyzedLetter || !language || !replyType) {
      return res.status(400).json({ error: 'Missing required fields: analyzedLetter, language, replyType' });
    }

    const content = await aiService.generateReply(analyzedLetter, language, replyType, customReplyType);
    res.json({ content, language, replyType });
  } catch (error) {
    console.error('Reply Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate reply' });
  }
});

router.post('/reply-all', auth, async (req, res) => {
  try {
    const { analyzedLetter, replyType } = req.body;
    
    if (!analyzedLetter || !replyType) {
      return res.status(400).json({ error: 'Missing required fields: analyzedLetter, replyType' });
    }

    const responses = await aiService.generateAllReplies(analyzedLetter, replyType);
    res.json({ responses, replyType });
  } catch (error) {
    console.error('Reply All Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate replies' });
  }
});

router.post('/ask', auth, async (req, res) => {
  try {
    const { letterText, question } = req.body;
    
    if (!letterText || !question) {
      return res.status(400).json({ error: 'Missing required fields: letterText, question' });
    }

    const answer = await aiService.askDoubt(letterText, question);
    res.json({ answer });
  } catch (error) {
    console.error('Ask Doubt Error:', error);
    res.status(500).json({ error: error.message || 'Failed to answer question' });
  }
});

router.get('/languages', auth, (req, res) => {
  res.json({ languages: aiService.INDIAN_LANGUAGES, letterTypes: aiService.LETTER_TYPES });
});

module.exports = router;