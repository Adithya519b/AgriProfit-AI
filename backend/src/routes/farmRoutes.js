const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { farmBodyRules, farmIdRule, handleValidation } = require('../validators/farmValidators');
const { createFarm, listFarms, getFarm, updateFarm, deleteFarm } = require('../controllers/farmController');

const router = express.Router();

router.use(authMiddleware);
router.post('/', farmBodyRules, handleValidation, createFarm);
router.get('/', listFarms);
router.get('/:id', farmIdRule, handleValidation, getFarm);
router.put('/:id', farmIdRule, farmBodyRules, handleValidation, updateFarm);
router.delete('/:id', farmIdRule, handleValidation, deleteFarm);

module.exports = router;
