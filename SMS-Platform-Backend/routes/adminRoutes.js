const express = require('express');
const router = express.Router();
const adminMiddleware = require('../middleware/adminMiddleware');
const adminController = require('../controllers/adminController');
const maskController = require('../controllers/maskController');

 router.use(adminMiddleware);
router.get('/users', adminController.getUsers);
router.get('/stats', adminController.getSystemStats);
router.get('/all-masks', maskController.getAllMasks);
router.get('/all-companies', maskController.getAllCompanies);

module.exports = router;
