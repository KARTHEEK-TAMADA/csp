const Expenditure = require('../models/Expenditure');
const FundAllocation = require('../models/FundAllocation');
const Issue = require('../models/Issue');
const { persistUploadedFiles } = require('../services/uploadService');
const { notifyAdmins } = require('../services/notificationService');
const { logActivity } = require('../utils/logger');

exports.getExpenditures = async (req, res, next) => {
  try {
    const { villageId, fundAllocationId, issueId } = req.query;
    const filter = {};

    if (req.user.role === 'staff') {
      const staffVillageId = req.user.villageId?._id || req.user.villageId;
      if (!staffVillageId) {
        return res.json({ success: true, data: [] });
      }
      filter.villageId = staffVillageId;
    } else if (villageId) {
      filter.villageId = villageId;
    }

    if (fundAllocationId) filter.fundAllocationId = fundAllocationId;
    if (issueId) filter.issueId = issueId;

    const expenditures = await Expenditure.find(filter)
      .populate('villageId', 'name code')
      .populate('fundAllocationId', 'projectName financialYear allocatedAmount')
      .populate('issueId', 'complaintCode title status priority')
      .populate('recordedBy', 'fullName role designation')
      .sort({ expenditureDate: -1, createdAt: -1 });

    res.json({ success: true, data: expenditures });
  } catch (err) {
    next(err);
  }
};

exports.createExpenditure = async (req, res, next) => {
  try {
    const {
      issueId,
      fundAllocationId,
      estimatedCost,
      actualCost,
      description,
      expenditureDate,
      adminExceptionApproved,
      exceptionNote
    } = req.body;

    const fund = await FundAllocation.findById(fundAllocationId).populate('villageId', 'name');
    if (!fund) {
      return res.status(404).json({ success: false, message: 'Selected fund allocation project not found.' });
    }

    // Staff restricted to assigned village
    if (req.user.role === 'staff') {
      const staffVillageId = String(req.user.villageId?._id || req.user.villageId || '');
      if (!staffVillageId || staffVillageId !== String(fund.villageId._id)) {
        return res.status(403).json({
          success: false,
          message: 'You can only record expenditure against funds allocated to your assigned village.'
        });
      }
    }

    let linkedIssue = null;
    if (issueId) {
      linkedIssue = await Issue.findById(issueId);
      if (!linkedIssue) {
        return res.status(404).json({ success: false, message: 'Related issue not found.' });
      }
      if (String(linkedIssue.villageId) !== String(fund.villageId._id)) {
        return res.status(400).json({
          success: false,
          message: 'Related issue must belong to the same village as the selected fund project.'
        });
      }
    }

    const numericActual = Number(actualCost);
    const numericEstimated = Number(estimatedCost);
    if (Number.isNaN(numericActual) || numericActual < 0 || Number.isNaN(numericEstimated) || numericEstimated < 0) {
      return res.status(400).json({ success: false, message: 'Costs must be valid non-negative numbers.' });
    }

    // Compute remaining balance on this fund project AND village overall
    const [projectAgg, villageAllocAgg, villageExpAgg] = await Promise.all([
      Expenditure.aggregate([
        { $match: { fundAllocationId: fund._id } },
        { $group: { _id: null, total: { $sum: '$actualCost' } } }
      ]),
      FundAllocation.aggregate([
        { $match: { villageId: fund.villageId._id } },
        { $group: { _id: null, total: { $sum: '$allocatedAmount' } } }
      ]),
      Expenditure.aggregate([
        { $match: { villageId: fund.villageId._id } },
        { $group: { _id: null, total: { $sum: '$actualCost' } } }
      ])
    ]);

    const projectSpent = projectAgg[0]?.total || 0;
    const projectRemaining = fund.allocatedAmount - projectSpent;
    const villageRemaining = (villageAllocAgg[0]?.total || 0) - (villageExpAgg[0]?.total || 0);

    const exceedsBalance = numericActual > projectRemaining || numericActual > villageRemaining;
    const isExceptionApproved =
      req.user.role === 'admin' &&
      (adminExceptionApproved === true || adminExceptionApproved === 'true');

    if (exceedsBalance && !isExceptionApproved) {
      if (req.user.role === 'staff') {
        await notifyAdmins({
          title: 'Fund Balance Exception Attempted',
          message: `${req.user.fullName} attempted to record ₹${numericActual} for "${fund.projectName}" (${fund.villageId.name}), exceeding remaining balance ₹${Math.max(0, projectRemaining)}.`,
          type: 'fund_exception',
          priority: 'high',
          relatedIssueId: linkedIssue?._id || null
        });
      }

      return res.status(400).json({
        success: false,
        requiresAdminException: true,
        message: `Expenditure (₹${numericActual.toLocaleString()}) exceeds remaining project balance (₹${projectRemaining.toLocaleString()}). Only an authorized Admin can approve a balance exception.`
      });
    }

    const docs = await persistUploadedFiles(req.files || [], 'expenditure-bills');

    const expenditure = await Expenditure.create({
      issueId: linkedIssue ? linkedIssue._id : null,
      fundAllocationId: fund._id,
      villageId: fund.villageId._id,
      projectName: fund.projectName,
      estimatedCost: numericEstimated,
      actualCost: numericActual,
      description: description.trim(),
      supportingDocuments: docs,
      recordedBy: req.user._id,
      expenditureDate: expenditureDate || new Date(),
      adminExceptionApproved: Boolean(exceedsBalance && isExceptionApproved),
      exceptionNote: exceptionNote ? exceptionNote.trim() : ''
    });

    if (linkedIssue) {
      linkedIssue.estimatedCost = numericEstimated;
      linkedIssue.actualCost = (linkedIssue.actualCost || 0) + numericActual;
      await linkedIssue.save();
    }

    if (exceedsBalance && isExceptionApproved) {
      await notifyAdmins({
        title: 'Admin Budget Exception Recorded',
        message: `Exception approved for ₹${numericActual} on ${fund.projectName} (${fund.villageId.name}).`,
        type: 'fund_exception',
        priority: 'high',
        relatedIssueId: linkedIssue?._id || null
      });
    }

    await logActivity({
      actor: req.user,
      action: exceedsBalance ? 'EXPENDITURE_EXCEPTION_RECORDED' : 'EXPENDITURE_RECORDED',
      entityType: 'Expenditure',
      entityId: expenditure._id,
      details: `Recorded ₹${numericActual} under ${fund.projectName} (${fund.villageId.name})`
    });

    await expenditure.populate([
      { path: 'villageId', select: 'name code' },
      { path: 'fundAllocationId', select: 'projectName financialYear allocatedAmount' },
      { path: 'issueId', select: 'complaintCode title status' },
      { path: 'recordedBy', select: 'fullName role designation' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Expenditure recorded successfully.',
      data: expenditure
    });
  } catch (err) {
    next(err);
  }
};
