const express = require('express');
const authMiddleware = require('../middleware/authMiddleware');
const { registerRules, loginRules, forgotPasswordRules, resetPasswordRules, handleValidation } = require('../validators/authValidators');
const { register, login, profile, forgotPassword, resetPassword } = require('../controllers/authController');

const router = express.Router();

router.post('/register', registerRules, handleValidation, register);
router.post('/login', loginRules, handleValidation, login);
router.post('/forgot-password', forgotPasswordRules, handleValidation, forgotPassword);
router.post('/reset-password', resetPasswordRules, handleValidation, resetPassword);
router.get('/profile', authMiddleware, profile);

module.exports = router;
