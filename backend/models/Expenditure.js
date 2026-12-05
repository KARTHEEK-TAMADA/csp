const mongoose = require('mongoose');

const supportingDocSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    originalName: { type: String, default: '' },
    mimeType: { type: String, default: '' }
  },
  { _id: false }
);

const expenditureSchema = new mongoose.Schema(
  {
    issueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      default: null,
      index: true
    },
    fundAllocationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FundAllocation',
      required: [true, 'Fund project allocation is required'],
      index: true
    },
    villageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Village',
      required: [true, 'Village is required'],
      index: true
    },
    projectName: {
      type: String,
      trim: true,
      default: ''
    },
    estimatedCost: {
      type: Number,
      required: [true, 'Estimated cost is required'],
      min: [0, 'Estimated cost cannot be negative']
    },
    actualCost: {
      type: Number,
      required: [true, 'Actual cost is required'],
      min: [0, 'Actual cost cannot be negative']
    },
    description: {
      type: String,
      required: [true, 'Expenditure description is required'],
      trim: true
    },
    supportingDocuments: {
      type: [supportingDocSchema],
      default: []
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    expenditureDate: {
      type: Date,
      required: [true, 'Expenditure date is required'],
      default: Date.now
    },
    adminExceptionApproved: {
      type: Boolean,
      default: false
    },
    exceptionNote: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

expenditureSchema.index({ villageId: 1, expenditureDate: -1 });

module.exports = mongoose.model('Expenditure', expenditureSchema);
