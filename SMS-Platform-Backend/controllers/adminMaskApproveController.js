const pool = require('../models/db');

exports.updateMaskStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  console.log(`Received update request for mask ID: ${id} with status: ${status}`);

  if (!['pending', 'accepted', 'rejected', 'active', 'inactive'].includes(status)) {
    console.warn(`Invalid status provided: ${status}`);
    return res.status(400).json({ message: 'Invalid status provided.' });
  }

  let updateFields = 'status = ?';
  const queryParams = [status]; 

  if (status === 'accepted') {
    updateFields += ', approved_at = NOW()';
  } else if (status === 'active') {
    updateFields += ', activated_at = NOW()';
  } else if (status === 'rejected') {
    updateFields += ', approved_at = NULL, activated_at = NULL';  
  }

  queryParams.push(id);  

  const query = `UPDATE smsmasks SET ${updateFields} WHERE id = ?`;
  console.log('Executing query:', query);
  console.log('Query parameters:', queryParams);

  try {
    await pool.query(query, queryParams);
    console.log(`Mask ID: ${id} status updated to ${status} successfully in DB.`);
    res.json({ message: 'Mask status updated successfully.' });
  } catch (err) {
    console.error('Error updating mask status:', err);
    res.status(500).json({ message: 'Server error', error: err.message }); 
  }
};
