const Notification = require('../models/Notification');
const User = require('../models/User');

async function createNotification({
  recipientId,
  title,
  message,
  type = 'info',
  priority = 'normal',
  relatedIssueId = null
}) {
  if (!recipientId) return null;
  return Notification.create({
    recipientId,
    title,
    message,
    type,
    priority,
    relatedIssueId
  });
}

async function notifyMany(recipientIds, payload) {
  const uniqueIds = [...new Set(recipientIds.filter(Boolean).map((id) => String(id)))];
  if (uniqueIds.length === 0) return [];
  const docs = uniqueIds.map((recipientId) => ({
    recipientId,
    title: payload.title,
    message: payload.message,
    type: payload.type || 'info',
    priority: payload.priority || 'normal',
    relatedIssueId: payload.relatedIssueId || null
  }));
  return Notification.insertMany(docs);
}

async function notifyVillageStaffAndAdmins({ villageId, title, message, type, priority, relatedIssueId }) {
  const [staffUsers, adminUsers] = await Promise.all([
    User.find({ role: 'staff', villageId, isActive: true }).select('_id'),
    User.find({ role: 'admin', isActive: true }).select('_id')
  ]);

  const staffIds = staffUsers.map((u) => u._id);
  const adminIds = adminUsers.map((u) => u._id);

  if (priority === 'high') {
    await notifyMany([...staffIds, ...adminIds], {
      title,
      message,
      type: type || 'emergency',
      priority: 'high',
      relatedIssueId
    });
  } else {
    await notifyMany(staffIds, {
      title,
      message,
      type: type || 'info',
      priority: 'normal',
      relatedIssueId
    });
  }
}

async function notifyAdmins({ title, message, type = 'info', priority = 'normal', relatedIssueId = null }) {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  return notifyMany(
    admins.map((a) => a._id),
    { title, message, type, priority, relatedIssueId }
  );
}

module.exports = {
  createNotification,
  notifyMany,
  notifyVillageStaffAndAdmins,
  notifyAdmins
};
