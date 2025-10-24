const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const adminProfileController = require('../controllers/adminProfileController');
const auth = require('../middleware/auth');
const adminMiddleware = require('../middleware/adminMiddleware');

 
router.get(
    '/',
    [auth, adminMiddleware],
    adminProfileController.getProfile
);

 
router.put(
    '/update',
    [
        auth,
        adminMiddleware,
        [
            check('first_name', 'First name must be between 2 and 50 characters')
                .optional({ nullable: true })
                .isLength({ min: 2, max: 50 }),
            check('last_name', 'Last name must be between 2 and 50 characters')
                .optional({ nullable: true })
                .isLength({ min: 2, max: 50 }),
            check('email', 'Please include a valid email')
                .optional({ nullable: true })
                .isEmail(),
            check('contact_number', 'Contact number is required')
                .optional({ nullable: true })
                .not().isEmpty()
        ]
    ],
    adminProfileController.updateProfile
);
 
router.put(
    '/change-password',
    [
        auth,
        adminMiddleware,
        [
            check('currentPassword', 'Current password is required').not().isEmpty(),
            check('newPassword', 'New password must be at least 6 characters').isLength({ min: 6 })
        ]
    ],
    adminProfileController.changePassword
);

module.exports = router;
