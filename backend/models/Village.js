const mongoose = require('mongoose');

const villageSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Village name is required'],
      unique: true,
      trim: true
    },
    code: {
      type: String,
      required: [true, 'Village code is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    mandal: {
      type: String,
      required: [true, 'Mandal / Block is required'],
      trim: true
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true
    },
    state: {
      type: String,
      trim: true,
      default: 'Andhra Pradesh'
    },
    pincode: {
      type: String,
      trim: true,
      default: ''
    },
    population: {
      type: Number,
      default: 0,
      min: 0
    },
    latitude: {
      type: Number,
      default: 16.5062
    },
    longitude: {
      type: Number,
      default: 80.648
    },
    assignedStaff: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

villageSchema.index({ district: 1, mandal: 1 });

module.exports = mongoose.model('Village', villageSchema);
