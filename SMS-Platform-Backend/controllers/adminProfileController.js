const User = require('../models/user');
const Admin = require('../models/admin');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const pool = require('../models/db');
const userModel = new User(pool);
const adminModel = new Admin(pool);

/**
 * Get current admin profile data
 */
exports.getProfile = async (req, res) => {
    try {
        console.log('Fetching admin profile for user ID:', req.user.id, 'Role:', req.user.role);
        
        // Check if the user is an admin from the JWT token
        if (req.user.role !== 'admin') {
            console.warn('Access denied: User is not an admin', { userId: req.user.id, role: req.user.role });
            return res.status(403).json({
                success: false,
                message: 'Access denied. Not an admin account.'
            });
        }

        let admin = await adminModel.findById(req.user.id);
        console.log('Admin found by ID:', admin ? admin.id : 'Not found');

        if (!admin) {
            // If not found by ID, try finding by email from the user record
            const user = await userModel.findById(req.user.id);
            
            if (!user) {
                console.error('User not found in users table for ID:', req.user.id);
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            console.log('Attempting to find admin by email:', user.email);
            admin = await adminModel.findByEmail(user.email);
            console.log('Admin found by email:', admin ? admin.email : 'Not found');
        }

        if (!admin) {
            console.error('Admin record not found in admin table after trying ID and email for user ID:', req.user.id);
            return res.status(404).json({
                success: false,
                message: 'Admin record not found'
            });
        }

        // Don't return the password
        delete admin.password;

        return res.status(200).json({
            success: true,
            message: 'Admin profile fetched successfully',
            data: { user: admin }
        });
    } catch (error) {
        console.error('Error fetching admin profile:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error while fetching admin profile',
            error: error.message
        });
    }
};

/**
 * Update admin profile
 */
exports.updateProfile = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation errors',
            details: errors.array()
        });
    }

    try {
        const { first_name, last_name, email, contact_number } = req.body;
        console.log('Updating admin profile for user ID:', req.user.id, 'Role:', req.user.role);
        console.log('Request body for update:', { first_name, last_name, email, contact_number });

        // Check if the user is an admin from the JWT token
        if (req.user.role !== 'admin') {
            console.warn('Access denied: User is not an admin for update', { userId: req.user.id, role: req.user.role });
            return res.status(403).json({
                success: false,
                message: 'Access denied. Not an admin account.'
            });
        }

        let admin = await adminModel.findById(req.user.id);
        console.log('Admin found by ID (for update):', admin ? admin.id : 'Not found');

        if (!admin) {
            // If not found by ID, try finding by email from the user record
            const user = await userModel.findById(req.user.id);

            if (!user) {
                console.error('User not found in users table for ID (for update):', req.user.id);
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            console.log('Attempting to find admin by email (for update):', user.email);
            admin = await adminModel.findByEmail(user.email);
            console.log('Admin found by email (for update):', admin ? admin.email : 'Not found');
        }

        if (!admin) {
            console.error('Admin record not found in admin table after trying ID and email (for update) for user ID:', req.user.id);
            return res.status(404).json({
                success: false,
                message: 'Admin record not found'
            });
        }

        // Check if email is already in use (by another admin)
        if (email && email !== admin.email) {
            const existingAdmin = await adminModel.findByEmail(email);
            if (existingAdmin && existingAdmin.id !== admin.id) { // Ensure it's not the current admin's record
                console.warn('Email already in use by another admin:', email);
                return res.status(400).json({
                    success: false,
                    message: 'Email is already in use'
                });
            }
        }

        // Prepare update data, only include fields that are not null and have changed
        const adminUpdateData = {};
        if (first_name !== null && first_name !== admin.first_name) adminUpdateData.first_name = first_name;
        if (last_name !== null && last_name !== admin.last_name) adminUpdateData.last_name = last_name;
        if (contact_number !== null && contact_number !== admin.contact_number) adminUpdateData.contact_number = contact_number;

        let updatedAdmin = admin; // Start with the current admin data

        if (Object.keys(adminUpdateData).length > 0) {
            console.log('Updating admin details:', adminUpdateData);
            // Assuming adminModel.update can handle partial updates or you need to build the update dynamically
            // For simplicity, let's assume update takes all fields and applies if not null
            updatedAdmin = await adminModel.update(admin.id, {
                first_name: adminUpdateData.first_name !== undefined ? adminUpdateData.first_name : admin.first_name,
                last_name: adminUpdateData.last_name !== undefined ? adminUpdateData.last_name : admin.last_name,
                contact_number: adminUpdateData.contact_number !== undefined ? adminUpdateData.contact_number : admin.contact_number
            });
            console.log('Admin details updated. New admin data:', updatedAdmin);
        }
        
        // If email needs to be updated, do it separately
        if (email !== null && email !== admin.email) {
            console.log('Updating admin email from', admin.email, 'to', email);
            await adminModel.updateEmail(admin.id, email);
            updatedAdmin.email = email; // Update the email in the local object for response
            console.log('Admin email updated.');
        }
        
        // Don't return the password
        delete updatedAdmin.password;
        
        return res.status(200).json({
            success: true,
            message: 'Admin profile updated successfully',
            data: { user: updatedAdmin }
        });
    } catch (error) {
        console.error('Error updating admin profile:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error while updating admin profile',
            error: error.message
        });
    }
};

/**
 * Change admin password
 */
exports.changePassword = async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation errors',
            details: errors.array()
        });
    }

    try {
        const { currentPassword, newPassword } = req.body;
        console.log('Changing admin password for user ID:', req.user.id);
        
        // Check if the user is an admin from the JWT token 
        if (req.user.role !== 'admin') {
            console.warn('Access denied: User is not an admin for password change', { userId: req.user.id, role: req.user.role });
            return res.status(403).json({
                success: false,
                message: 'Access denied. Not an admin account.'
            });
        }
        
        let admin = await adminModel.findById(req.user.id);
        console.log('Admin found by ID (for password change):', admin ? admin.id : 'Not found');

        if (!admin) {
            // If not found by ID, try finding by email from the user record
            const user = await userModel.findById(req.user.id);

            if (!user) {
                console.error('User not found in users table for ID (for password change):', req.user.id);
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }
            console.log('Attempting to find admin by email (for password change):', user.email);
            admin = await adminModel.findByEmail(user.email);
            console.log('Admin found by email (for password change):', admin ? admin.email : 'Not found');
        }
        
        if (!admin) {
            console.error('Admin record not found in admin table after trying ID and email (for password change) for user ID:', req.user.id);
            return res.status(404).json({
                success: false,
                message: 'Admin record not found'
            });
        }

        // Verify current password
        const isMatch = await bcrypt.compare(currentPassword, admin.password);
        if (!isMatch) {
            console.warn('Incorrect current password for admin ID:', admin.id);
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Hash new password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);
        
        // Update password in admin table
        await adminModel.updatePassword(admin.id, hashedPassword);
        console.log('Admin password updated successfully for ID:', admin.id);
        
        return res.status(200).json({
            success: true,
            message: 'Admin password updated successfully'
        });
    } catch (error) {
        console.error('Error changing admin password:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error while changing admin password',
            error: error.message
        });
    }
};
