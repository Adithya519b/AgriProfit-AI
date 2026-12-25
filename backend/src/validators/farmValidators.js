const { body, param, validationResult } = require('express-validator');
const { IRRIGATION_TYPES, IRRIGATION_AVAILABILITY, FARMING_TYPES, AREA_UNITS, LOCATION_SOURCES } = require('../models/Farm');

const farmBodyRules = [
  body('name').trim().notEmpty().withMessage('Farm name is required').isLength({ min: 2, max: 100 }).withMessage('Farm name must be 2-100 characters.'),
  body('areaValue').notEmpty().withMessage('Farm area is required').isFloat({ gt: 0 }).withMessage('Farm area must be greater than 0.').toFloat(),
  body('areaUnit').optional().isIn(AREA_UNITS).withMessage('Area unit must be acre or hectare.'),
  body('irrigationType').notEmpty().withMessage('Irrigation type is required').isIn(IRRIGATION_TYPES).withMessage('Invalid irrigation type.'),
  body('irrigationAvailability').notEmpty().withMessage('Irrigation availability is required').isIn(IRRIGATION_AVAILABILITY).withMessage('Invalid irrigation availability.'),
  body('farmingType').notEmpty().withMessage('Farming type is required').isIn(FARMING_TYPES).withMessage('Invalid farming type.'),
  body('latitude').notEmpty().withMessage('Latitude is required').isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90.').toFloat(),
  body('longitude').notEmpty().withMessage('Longitude is required').isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180.').toFloat(),
  body('locationSource').optional().isIn(LOCATION_SOURCES).withMessage('Invalid location source.'),
  body('addressNote').optional({ values: 'falsy' }).trim().isLength({ max: 200 }).withMessage('Address note must be 200 characters or less.'),
];

const farmIdRule = [
  param('id').isMongoId().withMessage('Invalid farm id.'),
];

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();
  return res.status(400).json({
    success: false,
    message: 'Validation failed.',
    errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

module.exports = { farmBodyRules, farmIdRule, handleValidation };
