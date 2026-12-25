const express = require('express');
const { param, validationResult } = require('express-validator');
const authMiddleware = require('../middleware/authMiddleware');
const { getWeatherForFarm } = require('../controllers/weatherController');

const router = express.Router();
router.use(authMiddleware);

router.get('/farm/:farmId', [param('farmId').isMongoId().withMessage('Invalid farm id.')], (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation failed.', errors: errors.array().map(e => ({ field: e.path, message: e.msg })) });
  return getWeatherForFarm(req, res, next);
});

module.exports = router;
