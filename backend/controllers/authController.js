const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Village = require('../models/Village');
const { logActivity } = require('../utils/logger');

function signToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

function sanitizeUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    email: user.email,
    mobileNumber: user.mobileNumber,
    role: user.role,
    villageId: user.villageId,
    designation: user.designation,
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}

exports.register = async (req, res, next) => {
  try {
    const { fullName, email, mobileNumber, password, villageId } = req.body;

    const village = await Village.findById(villageId);
    if (!village || !village.isActive) {
      return res.status(400).json({ success: false, message: 'Please select a valid active village.' });
    }

    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { mobileNumber }]
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or mobile number already exists.'
      });
    }

    // Security: Always force role to 'citizen' for public registration
    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      mobileNumber,
      password,
      role: 'citizen',
      villageId: village._id
    });

    await user.populate('villageId', 'name code mandal district latitude longitude');

    await logActivity({
      actor: user,
      action: 'CITIZEN_REGISTERED',
      entityType: 'User',
      entityId: user._id,
      details: `Citizen registered in ${village.name}`
    });

    const token = signToken(user._id);
    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    const normalized = String(identifier || '').trim();

    const user = await User.findOne({
      $or: [{ email: normalized.toLowerCase() }, { mobileNumber: normalized }]
    })
      .select('+password')
      .populate('villageId', 'name code mandal district latitude longitude');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email/mobile number or password.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently deactivated. Contact administrator.'
      });
    }

    await logActivity({
      actor: user,
      action: 'USER_LOGIN',
      entityType: 'User',
      entityId: user._id,
      details: `${user.role} logged in`
    });

    const token = signToken(user._id);
    res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user)
  });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, mobileNumber, villageId } = req.body;
    const user = await User.findById(req.user._id);

    if (fullName) user.fullName = fullName.trim();
    if (mobileNumber) user.mobileNumber = mobileNumber.trim();

    // Citizens can update their village; staff/admin village assignment is controlled by admin
    if (villageId && req.user.role === 'citizen') {
      const village = await Village.findById(villageId);
      if (!village) {
        return res.status(400).json({ success: false, message: 'Invalid village selected.' });
      }
      user.villageId = village._id;
    }

    await user.save();
    await user.populate('villageId', 'name code mandal district latitude longitude');

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: sanitizeUser(user)
    });
  } catch (err) {
    next(err);
  }
};
