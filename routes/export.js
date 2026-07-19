const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const aiService = require('../services/aiService');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  next();
};

router.use(auth);

// Export document as HTML/PDF-ready content
router.post('/', [
  body('content').trim().notEmpty().withMessage('Content is required'),
  body('format').optional().isIn(['html', 'pdf']).withMessage('Format must be html or pdf'),
  body('title').optional().trim(),
], validate, asyncHandler(async (req, res) => {
  const { content, format = 'html', title = 'Document' } = req.body;

  const messages = [
    {
      role: 'user',
      content: `Convert the following document content into a clean, print-ready HTML document.
Document title: ${title}
Output format: ${format.toUpperCase()}

Requirements:
- Use semantic HTML5 tags
- Keep inline styles minimal but ensure the document is readable
- Wrap the letter in proper margins and spacing
- Do NOT add any explanatory text outside the document
- The output should be ready for HTML display or PDF conversion

CONTENT:
${content}`,
    },
  ];

  const exportHtml = await aiService.chat(messages, '');

  // Build a styled HTML document from the returned content
  const htmlDocument = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: 'Georgia', serif; line-height: 1.6; max-width: 800px; margin: 40px auto; padding: 20px; color: #333; }
    h1 { font-size: 1.5rem; margin-bottom: 1rem; }
    .document { white-space: pre-wrap; }
  </style>
</head>
<body>
  <div class="document">${exportHtml.replace(/\n/g, '<br>')}</div>
</body>
</html>`;

  res.json({
    message: 'Document exported successfully',
    format,
    title,
    html: htmlDocument,
  });
}));

module.exports = router;
