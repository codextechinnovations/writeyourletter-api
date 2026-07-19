const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const aiService = require('../services/aiService');
const extractionService = require('../services/extractionService');

const router = express.Router();

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  next();
};

// Multer config for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/jpg',
      'image/webp',
      'image/gif',
      'application/pdf',
      'text/plain',
      'text/csv',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type'), false);
    }
  },
});

router.get('/languages', (req, res) => {
  res.json({
    languages: aiService.INDIAN_LANGUAGES,
    letterTypes: aiService.LETTER_TYPES,
  });
});

router.use(auth);

router.post('/generate', [
  body('prompt').trim().notEmpty().withMessage('Prompt is required'),
  body('language').trim().notEmpty().withMessage('Language is required'),
  body('letterType').trim().notEmpty().withMessage('Letter type is required'),
], validate, asyncHandler(async (req, res) => {
  const { prompt, language, letterType } = req.body;
  const content = await aiService.generateLetter(prompt, language, letterType);
  res.json({ content, language, letterType });
}));

router.post('/generate-all', [
  body('prompt').trim().notEmpty().withMessage('Prompt is required'),
  body('letterType').trim().notEmpty().withMessage('Letter type is required'),
], validate, asyncHandler(async (req, res) => {
  const { prompt, letterType } = req.body;
  const responses = await aiService.generateAllLanguages(prompt, letterType);
  res.json({ responses, letterType });
}));

router.post('/analyze', [
  body('letterText').trim().notEmpty().withMessage('Letter text is required'),
], validate, asyncHandler(async (req, res) => {
  const { letterText } = req.body;
  const analysis = await aiService.analyzeLetter(letterText);
  res.json({ analysis });
}));

router.post('/refine', [
  body('existingLetter').trim().notEmpty().withMessage('Existing letter is required'),
  body('changeRequest').trim().notEmpty().withMessage('Change request is required'),
  body('language').trim().notEmpty().withMessage('Language is required'),
  body('letterType').trim().notEmpty().withMessage('Letter type is required'),
], validate, asyncHandler(async (req, res) => {
  const { existingLetter, changeRequest, language, letterType } = req.body;
  const content = await aiService.refineLetter(existingLetter, changeRequest, language, letterType);
  res.json({ content, language, letterType });
}));

router.post('/reply', [
  body('analyzedLetter').isObject().withMessage('Analyzed letter is required'),
  body('language').trim().notEmpty().withMessage('Language is required'),
  body('replyType').trim().notEmpty().withMessage('Reply type is required'),
], validate, asyncHandler(async (req, res) => {
  const { analyzedLetter, language, replyType, customReplyType, useOriginalFormat } = req.body;
  const content = await aiService.generateReply(
    analyzedLetter,
    language,
    replyType,
    customReplyType,
    useOriginalFormat
  );
  res.json({ content, language, replyType });
}));

router.post('/reply-all', [
  body('analyzedLetter').isObject().withMessage('Analyzed letter is required'),
  body('replyType').trim().notEmpty().withMessage('Reply type is required'),
], validate, asyncHandler(async (req, res) => {
  const { analyzedLetter, replyType } = req.body;
  const responses = await aiService.generateAllReplies(analyzedLetter, replyType);
  res.json({ responses, replyType });
}));

router.post('/translate', [
  body('text').trim().notEmpty().withMessage('Text is required'),
  body('targetLanguage').trim().notEmpty().withMessage('Target language is required'),
], validate, asyncHandler(async (req, res) => {
  const { text, targetLanguage } = req.body;
  const content = await aiService.translateLetter(text, targetLanguage);
  res.json({ content, targetLanguage });
}));

router.post('/extract', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const extractedText = await extractionService.extractText(req.file);
  res.json({ extractedText });
}));

router.post('/extract-and-analyze', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const extractedText = await extractionService.extractText(req.file);
  const analysis = await aiService.analyzeLetter(extractedText);

  res.json({ extractedText, analysis });
}));

router.post('/ask', [
  body('question').trim().notEmpty().withMessage('Question is required'),
], validate, asyncHandler(async (req, res) => {
  const { letterText, question } = req.body;
  const answer = await aiService.askDoubt(letterText || '', question);
  res.json({ answer });
}));

router.post('/chat', [
  body('messages').isArray({ min: 1 }).withMessage('Messages array is required'),
], validate, asyncHandler(async (req, res) => {
  const { messages, letterContent } = req.body;
  const content = await aiService.chat(messages, letterContent || '');
  res.json({ content });
}));

module.exports = router;
