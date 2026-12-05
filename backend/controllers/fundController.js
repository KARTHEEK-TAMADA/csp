const FundAllocation = require('../models/FundAllocation');
const Expenditure = require('../models/Expenditure');
const Village = require('../models/Village');
const { logActivity } = require('../utils/logger');

exports.getFunds = async (req, res, next) => {
  try {
    const { villageId, financialYear } = req.query;
    const filter = {};

    if (req.user.role === 'staff') {
      const staffVillageId = req.user.villageId?._id || req.user.villageId;
      if (!staffVillageId) {
        return res.json({
          success: true,
          data: [],
          summary: { totalAllocated: 0, totalExpenditure: 0, remainingBalance: 0 }
        });
      }
      filter.villageId = staffVillageId;
    } else if (villageId) {
      filter.villageId = villageId;
    }

    if (financialYear) filter.financialYear = financialYear;

    const allocations = await FundAllocation.find(filter)
      .populate('villageId', 'name code mandal district')
      .populate('allocatedBy', 'fullName')
      .sort({ allocationDate: -1 })
      .lean();

    const allocationIds = allocations.map((a) => a._id);
    const expByAllocation = await Expenditure.aggregate([
      { $match: { fundAllocationId: { $in: allocationIds } } },
      { $group: { _id: '$fundAllocationId', spent: { $sum: '$actualCost' } } }
    ]);

    const spentMap = expByAllocation.reduce((acc, row) => {
      acc[String(row._id)] = row.spent;
      return acc;
    }, {});

    let totalAllocated = 0;
    let totalExpenditure = 0;

    const enriched = allocations.map((alloc) => {
      const spentAmount = spentMap[String(alloc._id)] || 0;
      const remainingBalance = alloc.allocatedAmount - spentAmount;
      totalAllocated += alloc.allocatedAmount;
      totalExpenditure += spentAmount;
      return {
        ...alloc,
        spentAmount,
        remainingBalance
      };
    });

    res.json({
      success: true,
      data: enriched,
      summary: {
        totalAllocated,
        totalExpenditure,
        remainingBalance: totalAllocated - totalExpenditure
      }
    });
  } catch (err) {
    next(err);
  }
};

exports.createFund = async (req, res, next) => {
  try {
    const { villageId, projectName, financialYear, allocatedAmount, allocationDate, description } = req.body;

    const village = await Village.findById(villageId);
    if (!village) {
      return res.status(404).json({ success: false, message: 'Selected village not found.' });
    }

    const fund = await FundAllocation.create({
      villageId: village._id,
      projectName: projectName.trim(),
      financialYear: financialYear.trim(),
      allocatedAmount: Number(allocatedAmount),
      allocationDate: allocationDate || new Date(),
      description: description ? description.trim() : '',
      allocatedBy: req.user._id
    });

    await fund.populate('villageId', 'name code mandal district');

    await logActivity({
      actor: req.user,
      action: 'FUND_ALLOCATED',
      entityType: 'FundAllocation',
      entityId: fund._id,
      details: `Allocated ₹${fund.allocatedAmount} to ${village.name} (${fund.projectName})`
    });

    res.status(201).json({
      success: true,
      message: 'Fund allocation recorded successfully.',
      data: fund
    });
  } catch (err) {
    next(err);
  }
};

exports.updateFund = async (req, res, next) => {
  try {
    const fund = await FundAllocation.findById(req.params.id);
    if (!fund) {
      return res.status(404).json({ success: false, message: 'Fund allocation record not found.' });
    }

    const { projectName, financialYear, allocatedAmount, allocationDate, description } = req.body;
    if (projectName) fund.projectName = projectName.trim();
    if (financialYear) fund.financialYear = financialYear.trim();
    if (typeof allocatedAmount !== 'undefined') fund.allocatedAmount = Number(allocatedAmount);
    if (allocationDate) fund.allocationDate = allocationDate;
    if (typeof description !== 'undefined') fund.description = description.trim();

    await fund.save();
    await fund.populate('villageId', 'name code mandal district');

    await logActivity({
      actor: req.user,
      action: 'FUND_UPDATED',
      entityType: 'FundAllocation',
      entityId: fund._id,
      details: `Updated fund allocation ${fund.projectName}`
    });

    res.json({
      success: true,
      message: 'Fund allocation updated successfully.',
      data: fund
    });
  } catch (err) {
    next(err);
  }
};
