const Issue = require('../models/Issue');
const IssueHistory = require('../models/IssueHistory');
const Village = require('../models/Village');
const User = require('../models/User');
const { persistUploadedFiles } = require('../services/uploadService');
const { createNotification, notifyVillageStaffAndAdmins } = require('../services/notificationService');
const { logActivity } = require('../utils/logger');

function canAccessIssue(user, issue) {
  if (user.role === 'admin') return true;
  if (user.role === 'staff') {
    const userVillageId = user.villageId?._id ? String(user.villageId._id) : String(user.villageId || '');
    const issueVillageId = issue.villageId?._id ? String(issue.villageId._id) : String(issue.villageId || '');
    return Boolean(userVillageId && userVillageId === issueVillageId);
  }
  const reporterId = issue.reportedBy?._id ? String(issue.reportedBy._id) : String(issue.reportedBy || '');
  return reporterId === String(user._id);
}

exports.createIssue = async (req, res, next) => {
  try {
    const { title, description, category, priority = 'Normal', latitude, longitude, villageId } = req.body;

    const targetVillageId = villageId || req.user.villageId?._id || req.user.villageId;
    const village = await Village.findById(targetVillageId);
    if (!village || !village.isActive) {
      return res.status(400).json({ success: false, message: 'Please select a valid active village.' });
    }

    const uploadedImages = await persistUploadedFiles(req.files || [], 'issues');

    // Auto-assign to first active staff member in this village if available
    const assignedStaff = await User.findOne({ role: 'staff', villageId: village._id, isActive: true }).select('_id');

    const issue = await Issue.create({
      title: title.trim(),
      description: description.trim(),
      category,
      priority: priority === 'Emergency' ? 'Emergency' : 'Normal',
      latitude: Number(latitude),
      longitude: Number(longitude),
      villageId: village._id,
      reportedBy: req.user._id,
      assignedTo: assignedStaff ? assignedStaff._id : null,
      images: uploadedImages,
      status: 'Not Started'
    });

    await IssueHistory.create({
      issueId: issue._id,
      previousStatus: null,
      newStatus: 'Not Started',
      updatedBy: req.user._id,
      remarks: `Complaint submitted (${issue.priority} priority).`
    });

    // Citizen confirmation notification
    await createNotification({
      recipientId: req.user._id,
      title: 'Complaint Submitted Successfully',
      message: `Your complaint "${issue.title}" (${issue.complaintCode}) has been registered.`,
      type: 'info',
      priority: issue.priority === 'Emergency' ? 'high' : 'normal',
      relatedIssueId: issue._id
    });

    // Staff & Admin notifications
    await notifyVillageStaffAndAdmins({
      villageId: village._id,
      title:
        issue.priority === 'Emergency'
          ? `EMERGENCY Complaint in ${village.name}`
          : `New Complaint in ${village.name}`,
      message: `${issue.complaintCode}: ${issue.title} (${issue.category})`,
      type: issue.priority === 'Emergency' ? 'emergency' : 'info',
      priority: issue.priority === 'Emergency' ? 'high' : 'normal',
      relatedIssueId: issue._id
    });

    await logActivity({
      actor: req.user,
      action: issue.priority === 'Emergency' ? 'EMERGENCY_ISSUE_REPORTED' : 'ISSUE_REPORTED',
      entityType: 'Issue',
      entityId: issue._id,
      details: `${issue.complaintCode} reported in ${village.name}`
    });

    await issue.populate([
      { path: 'villageId', select: 'name code mandal district' },
      { path: 'reportedBy', select: 'fullName email mobileNumber' },
      { path: 'assignedTo', select: 'fullName email mobileNumber designation' }
    ]);

    res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      data: issue
    });
  } catch (err) {
    next(err);
  }
};

exports.getIssues = async (req, res, next) => {
  try {
    const {
      status,
      priority,
      category,
      villageId,
      search,
      page = 1,
      limit = 20,
      sortBy = 'priority_first'
    } = req.query;

    const filter = {};

    // Role-based isolation enforced on backend
    if (req.user.role === 'citizen') {
      filter.reportedBy = req.user._id;
    } else if (req.user.role === 'staff') {
      const staffVillageId = req.user.villageId?._id || req.user.villageId;
      if (!staffVillageId) {
        return res.json({
          success: true,
          data: [],
          pagination: { total: 0, page: 1, limit: Number(limit), pages: 1 }
        });
      }
      filter.villageId = staffVillageId;
    } else if (req.user.role === 'admin' && villageId) {
      filter.villageId = villageId;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;
    if (search) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { complaintCode: regex }];
    }

    let sortObj = { priority: 1, createdAt: -1 }; // 'Emergency' < 'Normal' alphabetically
    if (sortBy === 'newest') sortObj = { createdAt: -1 };
    if (sortBy === 'oldest') sortObj = { createdAt: 1 };

    const skip = (Number(page) - 1) * Number(limit);

    const [issues, total] = await Promise.all([
      Issue.find(filter)
        .populate('villageId', 'name code mandal district')
        .populate('reportedBy', 'fullName email mobileNumber')
        .populate('assignedTo', 'fullName email mobileNumber designation')
        .sort(sortObj)
        .skip(skip)
        .limit(Number(limit)),
      Issue.countDocuments(filter)
    ]);

    res.json({
      success: true,
      data: issues,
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

exports.getIssueById = async (req, res, next) => {
  try {
    const issue = await Issue.findById(req.params.id)
      .populate('villageId', 'name code mandal district latitude longitude')
      .populate('reportedBy', 'fullName email mobileNumber')
      .populate('assignedTo', 'fullName email mobileNumber designation')
      .populate('progressNotes.addedBy', 'fullName role designation');

    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (!canAccessIssue(req.user, issue)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this complaint.'
      });
    }

    const history = await IssueHistory.find({ issueId: issue._id })
      .populate('updatedBy', 'fullName role designation')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      data: issue,
      history
    });
  } catch (err) {
    next(err);
  }
};

exports.updateIssue = async (req, res, next) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (!canAccessIssue(req.user, issue)) {
      return res.status(403).json({ success: false, message: 'Unauthorized to modify this complaint.' });
    }

    if (req.user.role === 'citizen') {
      if (issue.status !== 'Not Started') {
        return res.status(400).json({
          success: false,
          message: 'Complaints already in progress or completed cannot be edited.'
        });
      }
      const { title, description, category } = req.body;
      if (title) issue.title = title.trim();
      if (description) issue.description = description.trim();
      if (category) issue.category = category;
    } else {
      const { estimatedCost, assignedTo } = req.body;
      if (typeof estimatedCost !== 'undefined') {
        issue.estimatedCost = Math.max(0, Number(estimatedCost) || 0);
      }
      if (assignedTo && req.user.role === 'admin') {
        const staffUser = await User.findById(assignedTo);
        if (!staffUser || staffUser.role !== 'staff') {
          return res.status(400).json({ success: false, message: 'Invalid staff assignee.' });
        }
        issue.assignedTo = staffUser._id;
        await createNotification({
          recipientId: staffUser._id,
          title: 'Issue Assigned to You',
          message: `You were assigned complaint ${issue.complaintCode}: ${issue.title}`,
          type: 'assignment',
          relatedIssueId: issue._id
        });
      }
    }

    await issue.save();
    await issue.populate([
      { path: 'villageId', select: 'name code mandal district' },
      { path: 'reportedBy', select: 'fullName email mobileNumber' },
      { path: 'assignedTo', select: 'fullName email mobileNumber designation' }
    ]);

    res.json({ success: true, message: 'Complaint updated successfully.', data: issue });
  } catch (err) {
    next(err);
  }
};

exports.updateIssueStatus = async (req, res, next) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'citizen' || !canAccessIssue(req.user, issue)) {
      return res.status(403).json({
        success: false,
        message: 'Only authorized Grama Sachivalayam staff or admins can update complaint status.'
      });
    }

    const { status, remarks, completionDescription, estimatedCost, actualCost } = req.body;
    const validStatuses = ['Not Started', 'Pending', 'Completed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be Not Started, Pending, or Completed.'
      });
    }

    const uploadedCompletionImgs = await persistUploadedFiles(req.files || [], 'issue-completions');

    if (status === 'Completed') {
      const finalDescription = (completionDescription || remarks || '').trim();
      const totalCompletionImages = issue.completionImages.length + uploadedCompletionImgs.length;
      if (!finalDescription) {
        return res.status(400).json({
          success: false,
          message: 'A completion description is required before marking the issue Completed.'
        });
      }
      if (totalCompletionImages === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one completion photograph is required before marking the issue Completed.'
        });
      }
      issue.completionDescription = finalDescription;
      issue.completionImages.push(...uploadedCompletionImgs);
      issue.completedAt = new Date();
    }

    if (typeof estimatedCost !== 'undefined' && estimatedCost !== '') {
      issue.estimatedCost = Math.max(0, Number(estimatedCost) || 0);
    }
    if (typeof actualCost !== 'undefined' && actualCost !== '') {
      issue.actualCost = Math.max(0, Number(actualCost) || 0);
    }

    const previousStatus = issue.status;
    // Priority and status are separate fields: never mutate priority here
    issue.status = status;
    if (!issue.assignedTo && req.user.role === 'staff') {
      issue.assignedTo = req.user._id;
    }

    if (remarks || completionDescription) {
      issue.progressNotes.push({
        note: (completionDescription || remarks).trim(),
        addedBy: req.user._id,
        statusAtTime: status,
        images: uploadedCompletionImgs
      });
    }

    await issue.save();

    await IssueHistory.create({
      issueId: issue._id,
      previousStatus,
      newStatus: status,
      updatedBy: req.user._id,
      remarks: (completionDescription || remarks || `Status updated from ${previousStatus} to ${status}`).trim(),
      images: uploadedCompletionImgs
    });

    await createNotification({
      recipientId: issue.reportedBy,
      title: status === 'Completed' ? 'Complaint Completed' : 'Complaint Status Updated',
      message:
        status === 'Completed'
          ? `Your complaint ${issue.complaintCode} ("${issue.title}") has been resolved and marked Completed.`
          : `Your complaint ${issue.complaintCode} status changed from ${previousStatus} to ${status}.`,
      type: status === 'Completed' ? 'completed' : 'status_change',
      priority: issue.priority === 'Emergency' ? 'high' : 'normal',
      relatedIssueId: issue._id
    });

    await logActivity({
      actor: req.user,
      action: status === 'Completed' ? 'ISSUE_COMPLETED' : 'ISSUE_STATUS_UPDATED',
      entityType: 'Issue',
      entityId: issue._id,
      details: `${issue.complaintCode}: ${previousStatus} -> ${status}`
    });

    await issue.populate([
      { path: 'villageId', select: 'name code mandal district' },
      { path: 'reportedBy', select: 'fullName email mobileNumber' },
      { path: 'assignedTo', select: 'fullName email mobileNumber designation' },
      { path: 'progressNotes.addedBy', select: 'fullName role designation' }
    ]);

    const history = await IssueHistory.find({ issueId: issue._id })
      .populate('updatedBy', 'fullName role designation')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      message: `Issue status updated to ${status}.`,
      data: issue,
      history
    });
  } catch (err) {
    next(err);
  }
};

exports.addProgressUpdate = async (req, res, next) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (req.user.role === 'citizen' || !canAccessIssue(req.user, issue)) {
      return res.status(403).json({
        success: false,
        message: 'Only authorized staff or admins can add progress updates.'
      });
    }

    const { note, estimatedCost } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ success: false, message: 'Progress note cannot be empty.' });
    }

    const uploadedImgs = await persistUploadedFiles(req.files || [], 'issue-progress');

    if (typeof estimatedCost !== 'undefined' && estimatedCost !== '') {
      issue.estimatedCost = Math.max(0, Number(estimatedCost) || 0);
    }

    issue.progressNotes.push({
      note: note.trim(),
      addedBy: req.user._id,
      statusAtTime: issue.status,
      images: uploadedImgs
    });

    await issue.save();

    await IssueHistory.create({
      issueId: issue._id,
      previousStatus: issue.status,
      newStatus: issue.status,
      updatedBy: req.user._id,
      remarks: note.trim(),
      images: uploadedImgs
    });

    await createNotification({
      recipientId: issue.reportedBy,
      title: 'Progress Update Added',
      message: `Staff added a progress note on ${issue.complaintCode}: "${note.trim().slice(0, 90)}"`,
      type: 'progress',
      relatedIssueId: issue._id
    });

    await logActivity({
      actor: req.user,
      action: 'ISSUE_PROGRESS_ADDED',
      entityType: 'Issue',
      entityId: issue._id,
      details: `Added progress update on ${issue.complaintCode}`
    });

    await issue.populate([
      { path: 'villageId', select: 'name code mandal district' },
      { path: 'reportedBy', select: 'fullName email mobileNumber' },
      { path: 'assignedTo', select: 'fullName email mobileNumber designation' },
      { path: 'progressNotes.addedBy', select: 'fullName role designation' }
    ]);

    const history = await IssueHistory.find({ issueId: issue._id })
      .populate('updatedBy', 'fullName role designation')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      message: 'Progress update added.',
      data: issue,
      history
    });
  } catch (err) {
    next(err);
  }
};

exports.addCitizenPhotos = async (req, res, next) => {
  try {
    const issue = await Issue.findById(req.params.id);
    if (!issue) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    if (String(issue.reportedBy) !== String(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Only the citizen who reported this issue can upload issue photographs.'
      });
    }

    if (issue.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot add issue photographs after the complaint has been marked Completed.'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one photograph to upload.'
      });
    }

    if (issue.images.length + req.files.length > 5) {
      return res.status(400).json({
        success: false,
        message: `You can attach up to 5 photos per issue (${5 - issue.images.length} slot(s) remaining).`
      });
    }

    const uploadedImgs = await persistUploadedFiles(req.files, 'issues');
    issue.images.push(...uploadedImgs);
    await issue.save();

    await IssueHistory.create({
      issueId: issue._id,
      previousStatus: issue.status,
      newStatus: issue.status,
      updatedBy: req.user._id,
      remarks: `Citizen uploaded ${uploadedImgs.length} issue photograph(s).`,
      images: uploadedImgs
    });

    await logActivity({
      actor: req.user,
      action: 'ISSUE_PHOTOS_UPLOADED',
      entityType: 'Issue',
      entityId: issue._id,
      details: `Citizen added ${uploadedImgs.length} photo(s) to ${issue.complaintCode}`
    });

    await issue.populate([
      { path: 'villageId', select: 'name code mandal district latitude longitude' },
      { path: 'reportedBy', select: 'fullName email mobileNumber' },
      { path: 'assignedTo', select: 'fullName email mobileNumber designation' },
      { path: 'progressNotes.addedBy', select: 'fullName role designation' }
    ]);

    const history = await IssueHistory.find({ issueId: issue._id })
      .populate('updatedBy', 'fullName role designation')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      message: `${uploadedImgs.length} photograph(s) uploaded successfully.`,
      data: issue,
      history
    });
  } catch (err) {
    next(err);
  }
};
