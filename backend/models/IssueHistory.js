const mongoose = require('mongoose');

const issueHistorySchema = new mongoose.Schema({
  issueId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue',
    required: true,
    index: true
  },
  previousStatus: {
    type: String,
    default: null
  },
  newStatus: {
    type: String,
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  remarks: {
    type: String,
    trim: true,
    default: ''
  },
  images: [
    {
      url: String,
      publicId: String
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

issueHistorySchema.index({ issueId: 1, createdAt: 1 });

module.exports = mongoose.model('IssueHistory', issueHistorySchema);
