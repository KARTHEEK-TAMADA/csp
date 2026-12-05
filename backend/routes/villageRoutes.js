const express = require('express');
const { body } = require('express-validator');
const villageController = require('../controllers/villageController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', villageController.getVillages);

router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  [
    body('name').trim().notEmpty().withMessage('Village name is required.'),
    body('code').trim().notEmpty().withMessage('Village code is required.'),
    body('mandal').trim().notEmpty().withMessage('Mandal is required.'),
    body('district').trim().notEmpty().withMessage('District is required.')
  ],
  handleValidationErrors,
  villageController.createVillage
);

router.put('/:id', protect, authorizeRoles('admin'), villageController.updateVillage);
router.delete('/:id', protect, authorizeRoles('admin'), villageController.deleteVillage);

module.exports = router;
