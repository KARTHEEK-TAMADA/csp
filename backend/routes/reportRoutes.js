const express = require('express');
const reportController = require('../controllers/reportController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public', reportController.getPublicStats);
router.get('/dashboard', protect, reportController.getDashboardReport);
router.get('/village', protect, authorizeRoles('staff', 'admin'), reportController.getVillageReport);
router.get('/expenditure', protect, authorizeRoles('staff', 'admin'), reportController.getExpenditureReport);
router.get('/activity-logs', protect, authorizeRoles('admin'), reportController.getActivityLogs);

module.exports = router;
