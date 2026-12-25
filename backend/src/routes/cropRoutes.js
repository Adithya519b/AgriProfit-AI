const express = require('express');
const { param, validationResult } = require('express-validator');
const { listCrops, getCrop } = require('../controllers/cropController');

const router = express.Router();

router.get('/', listCrops);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid crop id.')], (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation failed.', errors: errors.array().map(e => ({ field: e.path, message: e.msg })) });
  return getCrop(req, res, next);
});

module.exports = router;
