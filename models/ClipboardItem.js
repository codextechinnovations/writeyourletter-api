const mongoose = require('mongoose');

const clipboardItemSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  content: {
    type: String,
    required: true,
    trim: true,
  },
  labels: [{
    type: String,
    trim: true,
  }],
  collections: [{
    type: String,
    trim: true,
  }],
  pinned: {
    type: Boolean,
    default: false,
  },
  source: {
    type: String,
    default: 'mobile',
    trim: true,
  },
  deviceName: {
    type: String,
    default: 'Unknown',
    trim: true,
  },
  platform: {
    type: String,
    default: 'ios',
    trim: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('ClipboardItem', clipboardItemSchema);
