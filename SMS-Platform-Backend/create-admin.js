// admin credentials එක create කිරීමට Node script
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function createAdmin() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    port: process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 3306,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  try {
    const connection = await pool.getConnection();
    
    // Password hash කරන්න
    const hashedPassword = await bcrypt.hash('Admin@123', 12);
    
    console.log('Creating admin account...');
    
    // Admin insert කරන්න
    const [result] = await connection.execute(
      `INSERT INTO admin (username, email, password, first_name, last_name, contact_number, created_at) 
       VALUES (?, ?, ?, ?, ?, ?, NOW())`,
      ['admin', 'admin@smsplatform.com', hashedPassword, 'System', 'Administrator', '+94700000000']
    );
    
    console.log('✅ Admin account created successfully!');
    console.log('Username: admin');
    console.log('Password: Admin@123');
    console.log('Email: admin@smsplatform.com');
    
    connection.release();
    await pool.end();
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  }
}

createAdmin();
