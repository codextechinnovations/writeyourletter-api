const mongoose = require('mongoose');

const chatSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  title: {
    type: String,
    trim: true,
    default: 'New Chat',
  },
  pinned: {
    type: Boolean,
    default: false,
  },
  folder: {
    type: String,
    trim: true,
    default: 'inbox',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Chat', chatSchema);
