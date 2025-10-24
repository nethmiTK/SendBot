const pool = require('../models/db');

exports.getAllMaskRequests = async (req, res) => {
  const { page = 1, limit = 10, userId, companyName, status, smsMask, maskFilter, companyFilter, universalSearch } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT 
      sm.id, 
      sm.user_id, 
      sm.sms_mask, 
      sm.requested_at, 
      sm.company_name, 
      sm.business_reg_no, 
      sm.br_certificate_path, 
      sm.status, 
      sm.approved_at, 
      sm.activated_at,
      u.username AS user_username,
      u.first_name AS user_first_name,
      u.last_name AS user_last_name
    FROM smsmasks sm
    JOIN users u ON sm.user_id = u.id
    WHERE 1=1
  `;
  let countQuery = `
    SELECT COUNT(*) AS total
    FROM smsmasks sm
    JOIN users u ON sm.user_id = u.id
    WHERE 1=1
  `;
  const queryParams = [];

  if (userId) {
    query += ` AND sm.user_id = ?`;
    countQuery += ` AND sm.user_id = ?`;
    queryParams.push(userId);
  }
  if (companyName) {
    query += ` AND sm.company_name LIKE ?`;
    countQuery += ` AND sm.company_name LIKE ?`;
    queryParams.push(`%${companyName}%`);
  }
  if (status) {
    query += ` AND sm.status = ?`;
    countQuery += ` AND sm.status = ?`;
    queryParams.push(status);
  }
  if (smsMask) {
    query += ` AND sm.sms_mask LIKE ?`;
    countQuery += ` AND sm.sms_mask LIKE ?`;
    queryParams.push(`%${smsMask}%`);
  }
  if (maskFilter) {
    query += ` AND sm.sms_mask = ?`;
    countQuery += ` AND sm.sms_mask = ?`;
    queryParams.push(maskFilter);
  }
  if (companyFilter) {
    query += ` AND sm.company_name = ?`;
    countQuery += ` AND sm.company_name = ?`;
    queryParams.push(companyFilter);
  }

  if (universalSearch) {
    query += ` AND (u.first_name LIKE ? OR u.last_name LIKE ? OR sm.company_name LIKE ? OR sm.sms_mask LIKE ?)`;
    countQuery += ` AND (u.first_name LIKE ? OR u.last_name LIKE ? OR sm.company_name LIKE ? OR sm.sms_mask LIKE ?)`;
    const searchTerm = `%${universalSearch}%`;
    queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  query += ` ORDER BY sm.requested_at DESC LIMIT ? OFFSET ?`;
  queryParams.push(parseInt(limit), offset);

  try {
    const [rows] = await pool.query(query, queryParams);
    // For countQuery, remove limit and offset parameters from queryParams
    const countQueryParams = universalSearch ? queryParams.slice(0, queryParams.length - 2) : queryParams.slice(0, queryParams.length - 2);
    const [countRows] = await pool.query(countQuery, countQueryParams);
    const totalItems = countRows[0].total;
    const totalPages = Math.ceil(totalItems / limit);

    res.json({
      masks: rows,
      currentPage: parseInt(page),
      totalPages: totalPages,
      totalItems: totalItems,
    });
  } catch (err) {
    console.error('Error fetching mask requests:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

