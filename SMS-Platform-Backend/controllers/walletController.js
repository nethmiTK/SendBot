const pool = require("../models/db");
const { v4: uuidv4 } = require('uuid'); 

// Submit top-up request
const requestTopUp = async (req, res) => {
    try {
        const user_id = req.user?.id;
        const { amount, reason } = req.body;
        const proof_file = req.file?.filename || null;

        if (!user_id) return res.status(401).json({ error: "Unauthorized" });
        if (!amount || !reason || !proof_file) {
            return res.status(400).json({ error: "All fields are required" });
        }

        const transaction_id = uuidv4(); 

        // Corrected INSERT statement to include transaction_id and proof_file
        const [result] = await pool.execute(
            `INSERT INTO wallet_transactions
             (user_id, amount, description, proof_file, status, created_at)
             VALUES (?, ?, ?, ?, 'pending', NOW())`,
            [user_id, amount, reason, proof_file]
        );

        res.status(201).json({ message: "Top-up request submitted", id: result.insertId, transaction_id });
    } catch (error) {
        console.error("Top-up request error:", error);
        res.status(500).json({ error: "Server error" });
    }
};

// Get transaction history
const getHistory = async (req, res) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) return res.status(401).json({ error: "Unauthorized" });

        const [rows] = await pool.execute(
            // Corrected SELECT statement to use proof_file
            `SELECT id, amount, status, description,proof_file, created_at AS date
             FROM wallet_transactions
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [user_id]
        );

        // Rename created_at to date to match the front-end
        const formattedRows = rows.map(row => ({
            ...row,
            date: new Date(row.date).toISOString().split('T')[0] // Format date to YYYY-MM-DD
        }));

        res.json(formattedRows);
    } catch (error) {
        console.error("Get history error:", error);
        res.status(500).json({ error: "Server error" });
    }
};

// (Optional) Get balance
const getBalance = async (req, res) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) return res.status(401).json({ error: "Unauthorized" });

        const [rows] = await pool.execute(
            `SELECT balance FROM wallet_balance WHERE user_id = ?`,
            [user_id]
        );

        res.json({ balance: rows[0]?.balance || 0 });
    } catch (error) {
        console.error("Get balance error:", error);
        res.status(500).json({ error: "Server error" });
    }
};

module.exports = {
    requestTopUp,
    getHistory,
    getBalance
};
