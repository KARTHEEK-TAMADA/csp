const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/', userController.getUsers);

router.post(
  '/',
  [
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('mobileNumber').matches(/^[0-9]{10,15}$/).withMessage('Valid 10-15 digit mobile number is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.')
  ],
  handleValidationErrors,
  userController.createUser
);

router.put('/:id', userController.updateUser);
router.patch('/:id/status', userController.toggleUserStatus);

module.exports = router;
