const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');

router.use(auth);

// Return app version information
router.get('/', (req, res) => {
  res.json({
    app: 'DocuGen India',
    version: process.env.APP_VERSION || '1.0.0',
    build: process.env.APP_BUILD || '1',
    environment: process.env.NODE_ENV || 'development',
    apiVersion: 'v1',
  });
});

module.exports = router;
