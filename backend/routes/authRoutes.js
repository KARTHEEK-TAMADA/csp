const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authRateLimiter } = require('../middleware/rateLimiter');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.post(
  '/register',
  authRateLimiter,
  [
    body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2-100 characters.'),
    body('email').isEmail().withMessage('Please enter a valid email address.'),
    body('mobileNumber').matches(/^[0-9]{10,15}$/).withMessage('Mobile number must be 10-15 digits.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('villageId').notEmpty().withMessage('Please select your village.')
  ],
  handleValidationErrors,
  authController.register
);

router.post(
  '/login',
  authRateLimiter,
  [
    body('identifier').trim().notEmpty().withMessage('Email or mobile number is required.'),
    body('password').notEmpty().withMessage('Password is required.')
  ],
  handleValidationErrors,
  authController.login
);

router.get('/me', protect, authController.getMe);
router.put('/me', protect, authController.updateProfile);

module.exports = router;
