const mongoose = require('mongoose');

const ISSUE_CATEGORIES = [
  'Damaged Roads',
  'Streetlight Problems',
  'Drainage Problems',
  'Waste Management',
  'Drinking Water Problems',
  'Electricity Problems',
  'Public Sanitation',
  'Other'
];

const ISSUE_PRIORITIES = ['Normal', 'Emergency'];
const ISSUE_STATUSES = ['Not Started', 'Pending', 'Completed'];

const fileItemSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    originalName: { type: String, default: '' }
  },
  { _id: false }
);

const progressNoteSchema = new mongoose.Schema(
  {
    note: { type: String, required: true, trim: true },
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    statusAtTime: { type: String, enum: ISSUE_STATUSES, required: true },
    images: [fileItemSchema],
    createdAt: { type: Date, default: Date.now }
  },
  { _id: true }
);

const issueSchema = new mongoose.Schema(
  {
    complaintCode: {
      type: String,
      unique: true,
      index: true
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters']
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters']
    },
    category: {
      type: String,
      enum: ISSUE_CATEGORIES,
      required: [true, 'Issue category is required'],
      index: true
    },
    images: {
      type: [fileItemSchema],
      default: []
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITIES,
      default: 'Normal',
      index: true
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: -180,
      max: 180
    },
    villageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Village',
      required: [true, 'Village is required'],
      index: true
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required'],
      index: true
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true
    },
    status: {
      type: String,
      enum: ISSUE_STATUSES,
      default: 'Not Started',
      index: true
    },
    progressNotes: {
      type: [progressNoteSchema],
      default: []
    },
    completionDescription: {
      type: String,
      trim: true,
      default: ''
    },
    completionImages: {
      type: [fileItemSchema],
      default: []
    },
    completedAt: {
      type: Date,
      default: null
    },
    estimatedCost: {
      type: Number,
      default: 0,
      min: 0
    },
    actualCost: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  { timestamps: true }
);

issueSchema.index({ villageId: 1, status: 1, priority: 1 });
issueSchema.index({ reportedBy: 1, createdAt: -1 });
issueSchema.index({ priority: 1, createdAt: 1 });

issueSchema.pre('save', async function generateComplaintCode(next) {
  if (this.complaintCode) return next();
  const year = new Date().getFullYear();
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  const count = await this.constructor.countDocuments();
  this.complaintCode = `CIR-${year}-${String(count + 1).padStart(4, '0')}-${randomSuffix}`;
  next();
});

module.exports = mongoose.model('Issue', issueSchema);
module.exports.ISSUE_CATEGORIES = ISSUE_CATEGORIES;
module.exports.ISSUE_PRIORITIES = ISSUE_PRIORITIES;
module.exports.ISSUE_STATUSES = ISSUE_STATUSES;
