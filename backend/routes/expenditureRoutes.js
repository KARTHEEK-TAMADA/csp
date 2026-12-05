const express = require('express');
const { body } = require('express-validator');
const expenditureController = require('../controllers/expenditureController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { createUploadMiddleware } = require('../services/uploadService');

const router = express.Router();
const uploadDocs = createUploadMiddleware({ allowPdf: true, maxFiles: 5, maxFileSizeMB: 5 });

router.use(protect, authorizeRoles('staff', 'admin'));

router.get('/', expenditureController.getExpenditures);

router.post(
  '/',
  uploadDocs.array('supportingDocuments', 5),
  [
    body('fundAllocationId').notEmpty().withMessage('Fund project is required.'),
    body('estimatedCost').isFloat({ min: 0 }).withMessage('Estimated cost must be 0 or greater.'),
    body('actualCost').isFloat({ min: 0 }).withMessage('Actual cost must be 0 or greater.'),
    body('description').trim().notEmpty().withMessage('Expenditure description is required.')
  ],
  handleValidationErrors,
  expenditureController.createExpenditure
);

module.exports = router;
