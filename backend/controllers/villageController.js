const Village = require('../models/Village');
const Issue = require('../models/Issue');
const User = require('../models/User');
const FundAllocation = require('../models/FundAllocation');
const Expenditure = require('../models/Expenditure');
const { logActivity } = require('../utils/logger');

exports.getVillages = async (req, res, next) => {
  try {
    const { includeStats } = req.query;
    const villages = await Village.find()
      .populate('assignedStaff', 'fullName email mobileNumber designation isActive')
      .sort({ name: 1 })
      .lean();

    if (includeStats === 'true') {
      const [issueCounts, citizenCounts, fundTotals, expTotals] = await Promise.all([
        Issue.aggregate([
          {
            $group: {
              _id: '$villageId',
              totalIssues: { $sum: 1 },
              completedIssues: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
              emergencyIssues: { $sum: { $cond: [{ $eq: ['$priority', 'Emergency'] }, 1, 0] } }
            }
          }
        ]),
        User.aggregate([
          { $match: { role: 'citizen' } },
          { $group: { _id: '$villageId', count: { $sum: 1 } } }
        ]),
        FundAllocation.aggregate([{ $group: { _id: '$villageId', total: { $sum: '$allocatedAmount' } } }]),
        Expenditure.aggregate([{ $group: { _id: '$villageId', total: { $sum: '$actualCost' } } }])
      ]);

      const mapById = (arr) =>
        arr.reduce((acc, cur) => {
          if (cur._id) acc[String(cur._id)] = cur;
          return acc;
        }, {});

      const issuesMap = mapById(issueCounts);
      const citizensMap = mapById(citizenCounts);
      const fundsMap = mapById(fundTotals);
      const expMap = mapById(expTotals);

      const enriched = villages.map((v) => {
        const id = String(v._id);
        return {
          ...v,
          stats: {
            totalIssues: issuesMap[id]?.totalIssues || 0,
            completedIssues: issuesMap[id]?.completedIssues || 0,
            emergencyIssues: issuesMap[id]?.emergencyIssues || 0,
            totalCitizens: citizensMap[id]?.count || 0,
            allocatedFunds: fundsMap[id]?.total || 0,
            recordedExpenditure: expMap[id]?.total || 0
          }
        };
      });

      return res.json({ success: true, data: enriched });
    }

    res.json({ success: true, data: villages });
  } catch (err) {
    next(err);
  }
};

exports.createVillage = async (req, res, next) => {
  try {
    const { name, code, mandal, district, state, pincode, population, latitude, longitude, staffIds } =
      req.body;

    const village = await Village.create({
      name,
      code,
      mandal,
      district,
      state: state || 'Andhra Pradesh',
      pincode: pincode || '',
      population: Number(population) || 0,
      latitude: Number(latitude) || 16.5062,
      longitude: Number(longitude) || 80.648,
      assignedStaff: Array.isArray(staffIds) ? staffIds : []
    });

    if (Array.isArray(staffIds) && staffIds.length > 0) {
      await User.updateMany(
        { _id: { $in: staffIds }, role: 'staff' },
        { $set: { villageId: village._id } }
      );
    }

    await village.populate('assignedStaff', 'fullName email mobileNumber designation');

    await logActivity({
      actor: req.user,
      action: 'CREATE_VILLAGE',
      entityType: 'Village',
      entityId: village._id,
      details: `Added village ${village.name} (${village.code})`
    });

    res.status(201).json({
      success: true,
      message: 'Village added successfully.',
      data: village
    });
  } catch (err) {
    next(err);
  }
};

exports.updateVillage = async (req, res, next) => {
  try {
    const { name, code, mandal, district, state, pincode, population, latitude, longitude, staffIds, isActive } =
      req.body;

    const village = await Village.findById(req.params.id);
    if (!village) {
      return res.status(404).json({ success: false, message: 'Village not found.' });
    }

    if (name) village.name = name;
    if (code) village.code = code;
    if (mandal) village.mandal = mandal;
    if (district) village.district = district;
    if (typeof state !== 'undefined') village.state = state;
    if (typeof pincode !== 'undefined') village.pincode = pincode;
    if (typeof population !== 'undefined') village.population = Number(population) || 0;
    if (typeof latitude !== 'undefined') village.latitude = Number(latitude);
    if (typeof longitude !== 'undefined') village.longitude = Number(longitude);
    if (typeof isActive === 'boolean') village.isActive = isActive;

    if (Array.isArray(staffIds)) {
      // Unassign previous staff from this village if removed
      await User.updateMany(
        { villageId: village._id, role: 'staff', _id: { $nin: staffIds } },
        { $set: { villageId: null } }
      );
      await User.updateMany(
        { _id: { $in: staffIds }, role: 'staff' },
        { $set: { villageId: village._id } }
      );
      village.assignedStaff = staffIds;
    }

    await village.save();
    await village.populate('assignedStaff', 'fullName email mobileNumber designation');

    await logActivity({
      actor: req.user,
      action: 'UPDATE_VILLAGE',
      entityType: 'Village',
      entityId: village._id,
      details: `Updated village ${village.name}`
    });

    res.json({
      success: true,
      message: 'Village updated successfully.',
      data: village
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteVillage = async (req, res, next) => {
  try {
    const village = await Village.findById(req.params.id);
    if (!village) {
      return res.status(404).json({ success: false, message: 'Village not found.' });
    }

    const issueCount = await Issue.countDocuments({ villageId: village._id });
    if (issueCount > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete a village that has existing complaints. Deactivate it instead.'
      });
    }

    await User.updateMany({ villageId: village._id }, { $set: { villageId: null } });
    await village.deleteOne();

    await logActivity({
      actor: req.user,
      action: 'DELETE_VILLAGE',
      entityType: 'Village',
      entityId: village._id,
      details: `Deleted village ${village.name}`
    });

    res.json({ success: true, message: 'Village deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
