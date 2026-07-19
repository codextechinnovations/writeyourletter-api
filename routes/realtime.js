const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { getIO } = require('../services/realtime');

router.use(auth);

// Return realtime/Socket.io connection status
router.get('/', (req, res) => {
  const io = getIO();
  res.json({
    realtime: true,
    socketEnabled: Boolean(io),
    namespace: '/',
    events: ['clipboard_sync', 'chat_message', 'history_update', 'notification'],
  });
});

module.exports = router;
