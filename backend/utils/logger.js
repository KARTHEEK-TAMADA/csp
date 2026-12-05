const ActivityLog = require('../models/ActivityLog');

async function logActivity({ actor, action, entityType = '', entityId = null, details = '' }) {
  try {
    await ActivityLog.create({
      actorId: actor?._id || null,
      actorName: actor?.fullName || 'System',
      actorRole: actor?.role || 'system',
      action,
      entityType,
      entityId,
      details
    });
  } catch (err) {
    console.error('Activity log error:', err.message);
  }
}

module.exports = { logActivity };
