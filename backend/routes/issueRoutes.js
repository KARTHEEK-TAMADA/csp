const express = require('express');
const { body } = require('express-validator');
const issueController = require('../controllers/issueController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { createUploadMiddleware } = require('../services/uploadService');

const router = express.Router();
const uploadImages = createUploadMiddleware({ allowPdf: false, maxFiles: 5, maxFileSizeMB: 5 });

router.use(protect);

router.post(
  '/',
  uploadImages.array('images', 5),
  [
    body('title').trim().isLength({ min: 4, max: 160 }).withMessage('Issue title must be 4-160 characters.'),
    body('description').trim().isLength({ min: 10, max: 3000 }).withMessage('Description must be at least 10 characters.'),
    body('category').notEmpty().withMessage('Issue category is required.'),
    body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required.'),
    body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required.')
  ],
  handleValidationErrors,
  issueController.createIssue
);

router.get('/', issueController.getIssues);
router.get('/:id', issueController.getIssueById);
router.put('/:id', issueController.updateIssue);

router.post(
  '/:id/photos',
  uploadImages.array('images', 5),
  issueController.addCitizenPhotos
);

router.patch(
  '/:id/status',
  authorizeRoles('staff', 'admin'),
  uploadImages.array('completionImages', 5),
  issueController.updateIssueStatus
);

router.post(
  '/:id/progress',
  authorizeRoles('staff', 'admin'),
  uploadImages.array('images', 5),
  issueController.addProgressUpdate
);

module.exports = router;
