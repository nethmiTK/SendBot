
const express = require('express');
const router = express.Router();
const adminUserMangeController = require('../controllers/AdminUserMangeController');

router.get('/users', adminUserMangeController.getUsers);

module.exports = router;
