// controllers/maskController.js
const pool = require("../models/db");
const fs = require("fs");
const path = require("path");

// Get all available masks for dropdown filter
const getAllMasks = async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT sms_mask 
      FROM smsmasks 
      WHERE sms_mask IS NOT NULL AND sms_mask != ''
      ORDER BY sms_mask ASC
    `;
    
    const [results] = await pool.query(query);
    
    // Extract just the mask names from the results
    const masks = results.map(row => row.sms_mask);
    
    res.json({ masks });
  } catch (err) {
    console.error('Error fetching all masks:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// Get all available companies for dropdown filter
const getAllCompanies = async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT company_name 
      FROM smsmasks 
      WHERE company_name IS NOT NULL AND company_name != ''
      ORDER BY company_name ASC
    `;
    
    const [results] = await pool.query(query);
    
    // Extract just the company names from the results
    const companies = results.map(row => row.company_name);
    
    res.json({ companies });
  } catch (err) {
    console.error('Error fetching all companies:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const addMask = async (req, res) => {
  try {
    const { sms_mask, company_name, business_reg_no } = req.body;
    const user_id = req.user?.id;

    if (!sms_mask || !company_name || !business_reg_no || !req.file) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const br_certificate_path = req.file.filename;

    const [result] = await pool.execute(
      `INSERT INTO smsmasks (user_id, sms_mask, company_name, business_reg_no, br_certificate_path, status, requested_at)
       VALUES (?, ?, ?, ?, ?, 'pending', CONVERT_TZ(NOW(), '+00:00', '+05:30'))`,
      [user_id, sms_mask, company_name, business_reg_no, br_certificate_path]
    );

    return res.status(201).json({ message: "Mask requested successfully", id: result.insertId });
  } catch (error) {
    console.error("Add Mask Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// List masks for a user
const listMasks = async (req, res) => {
  try {
    const user_id = req.user?.id;

    const [masks] = await pool.execute(
      `SELECT id, sms_mask, company_name, status FROM smsmasks WHERE user_id = ? ORDER BY id DESC`,
      [user_id]
    );

    res.json(masks);
  } catch (error) {
    console.error("List Masks Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Get single mask
const getMask = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { id } = req.params;

    const [masks] = await pool.execute(
      `SELECT * FROM smsmasks WHERE id = ? AND user_id = ?`,
      [id, user_id]
    );

    if (masks.length === 0) {
      return res.status(404).json({ error: "Mask not found" });
    }

    res.json(masks[0]);
  } catch (error) {
    console.error("Get Mask Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Update mask (editable fields only before approval)
// Update mask status
const updateMask = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { id } = req.params;
    const { status, sms_mask, company_name, business_reg_no, br_certificate_path } = req.body;

    // If status is provided and other fields are not, handle status update
    if (status && !sms_mask && !company_name && !business_reg_no && !br_certificate_path) {
      // Fetch current mask data
      const [rows] = await pool.execute(
        `SELECT status FROM smsmasks WHERE id = ? AND user_id = ?`, 
        [id, user_id]
      );
      
      if (rows.length === 0) return res.status(404).json({ error: "Mask not found" });

      const currentStatus = rows[0].status;

      // Check if status is actually changing
      if (currentStatus === status) {
        return res.status(400).json({ 
          error: `Status is already "${status}". No changes made.` 
        });
      }

      // Define allowed status transitions
      const allowedTransitions = {
        accepted: ["active", "inactive"],
        active: ["inactive"],
        inactive: ["active"],
      };

      // Check if the transition is allowed
      if (!allowedTransitions[currentStatus]?.includes(status)) {
        return res.status(400).json({ 
          error: `Invalid status transition from ${currentStatus} to ${status}` 
        });
      }

      // Prepare update query
      let updateQuery = `UPDATE smsmasks SET status = ?`;
      let queryParams = [status];
      
      // Set activated_at timestamp if changing to active
      if (status === 'active') {
        updateQuery += `, activated_at = CONVERT_TZ(NOW(), '+00:00', '+05:30')`;
      }
      
      updateQuery += ` WHERE id = ? AND user_id = ?`;
      queryParams.push(id, user_id);

      await pool.execute(updateQuery, queryParams);

      return res.json({ message: "Status updated successfully" });
    }

    // Handle other field updates (only for pending masks)
    // ... rest of your existing code for other field updates

  } catch (error) {
    console.error("Update Mask Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Delete mask (only pending allowed)
const deleteMask = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const { id } = req.params;

    const [result] = await pool.execute(
      `DELETE FROM smsmasks WHERE id = ? AND user_id = ? AND status = 'pending'`,
      [id, user_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Cannot delete this mask request" });
    }

    res.json({ message: "Mask request deleted" });
  } catch (error) {
    console.error("Delete Mask Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// List only mask names
const listMaskNames = async (req, res) => {
  try {
    const user_id = req.user?.id;
    const [masks] = await pool.execute(
      `SELECT id, sms_mask, status FROM smsmasks WHERE user_id = ? ORDER BY id DESC`,
      [user_id]
    );
    res.json(masks);
  } catch (error) {
    console.error("List Mask Names Error:", error);
    res.status(500).json({ error: "Server error" });
  }
};



module.exports = {
  addMask,
  listMasks,
  getMask,
  updateMask,
  deleteMask,
  listMaskNames,
  getAllMasks,
  getAllCompanies,
};
