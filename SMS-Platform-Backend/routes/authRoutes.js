const express = require('express');
const { check } = require('express-validator');
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');

const router = express.Router();

// Register
router.post(
  '/register',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('first_name', 'First name is required').not().isEmpty(),
    check('last_name', 'Last name is required').not().isEmpty(),
    check('contact_number', 'Contact number is required').not().isEmpty(),
    check('username', 'Username is required').not().isEmpty(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 })
  ],
  authController.register
);

// Login
router.post(
  '/login',
  [
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password is required').exists()
  ],
  authController.login
);

// Admin Login
router.post(
  '/admin/login',
  [
    check('username', 'Username is required').not().isEmpty(),
    check('password', 'Password is required').not().isEmpty()
  ],
  authController.adminLogin
);

// Google Login
router.post('/google', authController.googleLogin);

// Current user
router.get('/me', authenticate, authController.getMe);

// Update profile
router.put(
  '/update',
  authenticate,
  [
    check('email', 'Please include a valid email').optional().isEmail(),
    check('first_name', 'First name cannot be empty').optional().not().isEmpty(),
    check('last_name', 'Last name cannot be empty').optional().not().isEmpty(),
    check('contact_number', 'Contact number cannot be empty').optional().not().isEmpty(),
    check('username', 'Username cannot be empty').optional().not().isEmpty()
  ],
  authController.updateUser
);

// Change password
router.put(
  '/change-password',
  authenticate,
  [
    check('currentPassword', 'Current password is required').not().isEmpty(),
    check('newPassword', 'New password must be at least 6 characters').isLength({ min: 6 })
  ],
  authController.changePassword
);

module.exports = router;
