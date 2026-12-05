const express = require('express');
const { body } = require('express-validator');
const fundController = require('../controllers/fundController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('staff', 'admin'), fundController.getFunds);

router.post(
  '/',
  authorizeRoles('admin'),
  [
    body('villageId').notEmpty().withMessage('Village is required.'),
    body('projectName').trim().notEmpty().withMessage('Project name is required.'),
    body('financialYear').trim().notEmpty().withMessage('Financial year is required.'),
    body('allocatedAmount').isFloat({ gt: 0 }).withMessage('Allocated amount must be greater than 0.')
  ],
  handleValidationErrors,
  fundController.createFund
);

router.put('/:id', authorizeRoles('admin'), fundController.updateFund);

module.exports = router;
