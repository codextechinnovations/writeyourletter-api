const express = require('express');
const router = express.Router();
const Chat = require('../models/Chat');
const Message = require('../models/Message');
const { auth } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const aiService = require('../services/aiService');
const { stripThinkTags } = require('../services/providers/opencode');

router.use(auth);

// List conversations for the authenticated user
router.get('/', asyncHandler(async (req, res) => {
  const chats = await Chat.find({ user: req.userId })
    .sort({ pinned: -1, updatedAt: -1 });
  res.json({ chats });
}));

// Get a single conversation with its messages
router.get('/:id', asyncHandler(async (req, res) => {
  const chat = await Chat.findOne({ _id: req.params.id, user: req.userId });
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' });
  }

  const messages = await Message.find({ chat: chat._id })
    .sort({ createdAt: 1 })
    .select('role content createdAt');

  res.json({ chat, messages });
}));

// Create a new conversation
router.post('/', asyncHandler(async (req, res) => {
  const { title = 'New Chat', pinned = false, folder = 'inbox' } = req.body;

  const chat = new Chat({
    user: req.userId,
    title,
    pinned,
    folder,
  });

  await chat.save();
  res.status(201).json({ message: 'Chat created', chat });
}));

// Update conversation title, pinned or folder
router.put('/:id', asyncHandler(async (req, res) => {
  const { title, pinned, folder } = req.body;
  const updateData = {};

  if (title !== undefined) updateData.title = title;
  if (pinned !== undefined) updateData.pinned = pinned;
  if (folder !== undefined) updateData.folder = folder;

  const chat = await Chat.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    updateData,
    { new: true }
  );

  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' });
  }

  res.json({ message: 'Chat updated', chat });
}));

// Delete a conversation and all its messages
router.delete('/:id', asyncHandler(async (req, res) => {
  const chat = await Chat.findOneAndDelete({ _id: req.params.id, user: req.userId });

  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' });
  }

  await Message.deleteMany({ chat: chat._id });
  res.json({ message: 'Chat deleted' });
}));

// Add a message to a conversation
router.post('/:id/messages', asyncHandler(async (req, res) => {
  const { role, content } = req.body;

  if (!role || !content) {
    return res.status(400).json({ error: 'Role and content are required' });
  }

  if (!['user', 'assistant'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }

  const chat = await Chat.findOne({ _id: req.params.id, user: req.userId });
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' });
  }

  const message = new Message({
    chat: chat._id,
    role,
    content,
  });

  await message.save();
  res.status(201).json({ message: 'Message added', chatMessage: message });
}));

// Stream an AI response for a conversation
router.post('/:id/stream', asyncHandler(async (req, res) => {
  const { content, letterContent } = req.body;

  if (!content || typeof content !== 'string') {
    return res.status(400).json({ error: 'Message content is required' });
  }

  const chat = await Chat.findOne({ _id: req.params.id, user: req.userId });
  if (!chat) {
    return res.status(404).json({ error: 'Chat not found' });
  }

  // The user's message is already saved by the frontend before streaming starts.
  // Fetch full conversation history
  const history = await Message.find({ chat: chat._id })
    .sort({ createdAt: 1 })
    .select('role content -_id')
    .lean();

  const messages = history.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  // Set up SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let fullResponse = '';

  try {
    const stream = aiService.chatStream(messages, letterContent || '');

    for await (const chunk of stream) {
      const cleanChunk = stripThinkTags(chunk);
      if (!cleanChunk) continue;
      fullResponse += cleanChunk;
      res.write(`data: ${JSON.stringify({ chunk: cleanChunk })}\n\n`);
    }

    // Save the assistant's complete response (strip any remaining think tags)
    const assistantMessage = new Message({
      chat: chat._id,
      role: 'assistant',
      content: stripThinkTags(fullResponse),
    });
    await assistantMessage.save();

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Chat stream error:', error);
    res.write(`data: ${JSON.stringify({ error: error.message || 'Streaming failed' })}\n\n`);
    res.end();
  }
}));

module.exports = router;
