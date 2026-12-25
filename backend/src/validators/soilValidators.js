const { body, param, validationResult } = require('express-validator');
const { SOURCE_TYPES, QUALITY_LEVELS } = require('../models/SoilProfile');

const soilBodyRules = [
  body('farmId').notEmpty().withMessage('Farm is required').isMongoId().withMessage('Invalid farm id.'),
  body('sampleDate').optional({ values: 'falsy' }).isISO8601().withMessage('Sample date must be a valid date.').toDate(),
  body('sourceType').notEmpty().withMessage('Source type is required').isIn(SOURCE_TYPES).withMessage('Invalid source type.'),
  body('qualityLevel').notEmpty().withMessage('Quality level is required').isIn(QUALITY_LEVELS).withMessage('Invalid quality level.'),
  body('ph').optional({ values: 'falsy' }).isFloat({ min: 0, max: 14 }).withMessage('pH must be between 0 and 14.').toFloat(),
  body('nitrogen').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Nitrogen must be 0 or greater.').toFloat(),
  body('phosphorus').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Phosphorus must be 0 or greater.').toFloat(),
  body('potassium').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Potassium must be 0 or greater.').toFloat(),
  body('organicCarbon').optional({ values: 'falsy' }).isFloat({ min: 0, max: 100 }).withMessage('Organic carbon must be between 0 and 100 (%).').toFloat(),
  body('electricalConductivity').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('EC must be 0 or greater.').toFloat(),
  body('soilType').optional({ values: 'falsy' }).trim().isLength({ max: 60 }).withMessage('Soil type must be 60 characters or less.'),
  body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Notes must be 500 characters or less.'),
];

const soilIdRule = [param('id').isMongoId().withMessage('Invalid soil profile id.')];

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(400).json({ success: false, message: 'Validation failed.', errors: errors.array().map((e) => ({ field: e.path, message: e.msg })) });
}

module.exports = { soilBodyRules, soilIdRule, handleValidation };
