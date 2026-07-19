const mongoose = require('mongoose');

const historyItemSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['letter', 'chat', 'export', 'ai', 'clipboard'],
    required: true,
  },
  title: {
    type: String,
    trim: true,
    default: '',
  },
  content: {
    type: String,
    default: '',
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },
  archived: {
    type: Boolean,
    default: false,
    index: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('HistoryItem', historyItemSchema);
