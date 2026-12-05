const User = require('../models/User');
const Village = require('../models/Village');
const { createNotification } = require('../services/notificationService');
const { logActivity } = require('../utils/logger');

exports.getUsers = async (req, res, next) => {
  try {
    const { role, search, villageId, isActive, page = 1, limit = 20 } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (villageId) filter.villageId = villageId;
    if (typeof isActive !== 'undefined' && isActive !== '') {
      filter.isActive = isActive === 'true';
    }
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { mobileNumber: regex }];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [users, total] = await Promise.all([
      User.find(filter)
        .populate('villageId', 'name code mandal district')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: users,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        pages: Math.ceil(total / Number(limit)) || 1
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.createUser = async (req, res, next) => {
  try {
    const { fullName, email, mobileNumber, password, role = 'staff', villageId, designation } = req.body;

    // Security: Prevent creating admin through API unless strictly allowed; staff is main use case
    if (!['staff', 'citizen'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Only staff or citizen accounts can be created via user management.'
      });
    }

    let village = null;
    if (villageId) {
      village = await Village.findById(villageId);
      if (!village) {
        return res.status(400).json({ success: false, message: 'Selected village not found.' });
      }
    } else if (role === 'staff') {
      return res.status(400).json({
        success: false,
        message: 'Please assign a village to the staff member.'
      });
    }

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      mobileNumber,
      password,
      role,
      villageId: village ? village._id : null,
      designation: designation || (role === 'staff' ? 'Grama Sachivalayam Staff' : '')
    });

    if (role === 'staff' && village) {
      await Village.findByIdAndUpdate(village._id, {
        $addToSet: { assignedStaff: user._id }
      });

      await createNotification({
        recipientId: user._id,
        title: 'Assigned to Village',
        message: `You have been assigned as staff for ${village.name}.`,
        type: 'assignment'
      });
    }

    await user.populate('villageId', 'name code mandal district');

    await logActivity({
      actor: req.user,
      action: 'CREATE_USER',
      entityType: 'User',
      entityId: user._id,
      details: `Created ${role} account for ${user.fullName}`
    });

    res.status(201).json({
      success: true,
      message: `${role === 'staff' ? 'Staff' : 'Citizen'} account created successfully.`,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { fullName, email, mobileNumber, villageId, designation, isActive } = req.body;
    const target = await User.findById(req.params.id);

    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Security: Prevent changing roles or modifying own admin role
    const previousVillageId = target.villageId ? String(target.villageId) : null;

    if (fullName) target.fullName = fullName.trim();
    if (email) target.email = email.toLowerCase().trim();
    if (mobileNumber) target.mobileNumber = mobileNumber.trim();
    if (typeof designation !== 'undefined') target.designation = designation.trim();
    if (typeof isActive === 'boolean' && String(target._id) !== String(req.user._id)) {
      target.isActive = isActive;
    }

    if (typeof villageId !== 'undefined') {
      if (villageId) {
        const village = await Village.findById(villageId);
        if (!village) {
          return res.status(400).json({ success: false, message: 'Assigned village not found.' });
        }
        target.villageId = village._id;
      } else {
        target.villageId = null;
      }
    }

    await target.save();

    // Update Village.assignedStaff references if staff village changed
    const newVillageId = target.villageId ? String(target.villageId) : null;
    if (target.role === 'staff' && previousVillageId !== newVillageId) {
      if (previousVillageId) {
        await Village.findByIdAndUpdate(previousVillageId, { $pull: { assignedStaff: target._id } });
      }
      if (newVillageId) {
        const newVillage = await Village.findByIdAndUpdate(
          newVillageId,
          { $addToSet: { assignedStaff: target._id } },
          { new: true }
        );
        await createNotification({
          recipientId: target._id,
          title: 'Village Assignment Updated',
          message: `Admin assigned you to ${newVillage.name}.`,
          type: 'assignment'
        });
      }
    }

    await target.populate('villageId', 'name code mandal district');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_USER',
      entityType: 'User',
      entityId: target._id,
      details: `Updated user ${target.fullName}`
    });

    res.json({
      success: true,
      message: 'User updated successfully.',
      data: target
    });
  } catch (err) {
    next(err);
  }
};

exports.toggleUserStatus = async (req, res, next) => {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(target._id) === String(req.user._id)) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own account.' });
    }

    target.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !target.isActive;
    await target.save();

    await logActivity({
      actor: req.user,
      action: target.isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
      entityType: 'User',
      entityId: target._id,
      details: `${target.isActive ? 'Activated' : 'Deactivated'} ${target.fullName}`
    });

    res.json({
      success: true,
      message: `Account ${target.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: target
    });
  } catch (err) {
    next(err);
  }
};
