const mongoose = require('mongoose');

const letterSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  prompt: {
    type: String,
    required: true
  },
  letterType: {
    type: String,
    default: 'Formal Letter'
  },
  language: {
    type: String,
    required: true
  },
  content: {
    type: String,
    required: true
  },
  responses: {
    type: Map,
    of: String
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Letter', letterSchema);