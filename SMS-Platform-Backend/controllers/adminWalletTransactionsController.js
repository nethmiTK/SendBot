const db = require('../models/db');

// Get all wallet transactions with user details
const getAllWalletTransactions = async (req, res) => {
    try {
        // Query that joins wallet_transactions with users table
        const query = `
            SELECT wt.*, u.first_name, u.last_name, u.email, u.contact_number
            FROM wallet_transactions wt
            LEFT JOIN users u ON wt.user_id = u.id
            ORDER BY wt.created_at DESC
        `;

        const [results] = await db.query(query);

        // Format the results to match the frontend expectations
        const transactions = results.map(row => {
            return {
                id: row.id,
                user_id: row.user_id,
                amount: row.amount,
                status: row.status,
                description: row.description,
                proof_file: row.proof_file,
                created_at: row.created_at,
                updated_at: row.updated_at,
                user: {
                    first_name: row.first_name,
                    last_name: row.last_name,
                    email: row.email,
                    contact_number: row.contact_number
                }
            };
        });

        res.json(transactions);
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update wallet transaction status
const updateWalletTransactionStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!id || !status) {
        return res.status(400).json({ message: 'Transaction ID and status are required' });
    }

    if (!['pending', 'completed', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status value' });
    }

    try {
        const updateQuery = 'UPDATE wallet_transactions SET status = ? WHERE id = ?';
        
        const [result] = await db.query(updateQuery, [status, id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        // If status is completed, update the user's wallet balance
        if (status === 'completed') {
            const getTransactionQuery = 'SELECT user_id, amount FROM wallet_transactions WHERE id = ?';
            
            const [transactions] = await db.query(getTransactionQuery, [id]);
            
            if (transactions.length === 0) {
                return res.status(200).json({ message: 'Status updated but failed to update wallet balance' });
            }

            const { user_id, amount } = transactions[0];

            // Check if user has a wallet balance record
            const checkWalletQuery = 'SELECT * FROM wallet_balance WHERE user_id = ?';
            
            const [wallets] = await db.query(checkWalletQuery, [user_id]);

            if (wallets.length === 0) {
                // Create new wallet record
                const createWalletQuery = 'INSERT INTO wallet_balance (user_id, balance) VALUES (?, ?)';
                
                await db.query(createWalletQuery, [user_id, amount]);
            } else {
                // Update existing wallet record
                const updateWalletQuery = 'UPDATE wallet_balance SET balance = balance + ? WHERE user_id = ?';
                
                await db.query(updateWalletQuery, [amount, user_id]);
            }
        }

        res.json({ message: 'Transaction status updated successfully' });
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    getAllWalletTransactions,
    updateWalletTransactionStatus
};
