const mongoose = require('mongoose');

const fundAllocationSchema = new mongoose.Schema(
  {
    villageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Village',
      required: [true, 'Village is required'],
      index: true
    },
    projectName: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      maxlength: [160, 'Project name cannot exceed 160 characters']
    },
    financialYear: {
      type: String,
      required: [true, 'Financial year is required'],
      trim: true
    },
    allocatedAmount: {
      type: Number,
      required: [true, 'Allocated amount is required'],
      min: [1, 'Allocated amount must be positive']
    },
    allocationDate: {
      type: Date,
      required: [true, 'Allocation date is required'],
      default: Date.now
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    allocatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
  },
  { timestamps: true }
);

fundAllocationSchema.index({ villageId: 1, financialYear: 1 });

module.exports = mongoose.model('FundAllocation', fundAllocationSchema);
