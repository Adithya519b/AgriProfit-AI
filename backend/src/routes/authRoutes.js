const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { registerRules, loginRules, handleValidation } = require('../validators/authValidators');
const { register, login, profile } = require('../controllers/authController');

const router = express.Router();

router.post('/register', registerRules, handleValidation, register);
router.post('/login', loginRules, handleValidation, login);
router.get('/profile', authMiddleware, profile);

module.exports = router;
