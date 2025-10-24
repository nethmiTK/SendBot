class User {
  constructor(db) {
    this.db = db;
  }

  // Modified create method to handle missing columns
  async create(userData) {
    // Extract only the fields that exist in your database
    const { email, first_name, last_name, contact_number, username, password } = userData;
    
    const [result] = await this.db.execute(
      `INSERT INTO users (email, first_name, last_name, contact_number, username, password) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [email, first_name, last_name, contact_number, username, password]
    );
    return this.findById(result.insertId);
  }

  // Stub methods for security features (will work but won't actually lock accounts)
  async updateLoginAttempts(id, attempts) {
    // No-op since column doesn't exist
    return;
  }

  async lockAccount(id, lockUntil) {
    // No-op since column doesn't exist
    return;
  }

  async resetLoginAttempts(id) {
    // No-op since column doesn't exist
    return;
  }

  // Keep all other methods exactly the same
  async findByEmail(email) {
    const [rows] = await this.db.execute(
      'SELECT * FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    return rows[0] || null;
  }

  async findByUsername(username) {
    const [rows] = await this.db.execute(
      'SELECT * FROM users WHERE username = ? LIMIT 1',
      [username]
    );
    return rows[0] || null;
  }

  async findById(id) {
    const [rows] = await this.db.execute(
      'SELECT * FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  }

  async update(id, { first_name, last_name, contact_number }) {
    const [result] = await this.db.execute(
      `UPDATE users 
       SET first_name = ?, last_name = ?, contact_number = ?
       WHERE id = ?`,
      [first_name, last_name, contact_number, id]
    );
    return this.findById(id);
  }

  async updatePassword(id, newPassword) {
    try {
      const [result] = await this.db.execute(
        'UPDATE users SET password = ? WHERE id = ?',
        [newPassword, id]
      );
      return result.affectedRows === 1;
    } catch (err) {
      console.error('Update password error:', err);
      throw err;
    }
  }

  async setResetToken(id, token, expires) {
    // Only include if you have these columns
    await this.db.execute(
      'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
      [token, expires, id]
    );
  }

  async findByResetToken(token) {
    const [rows] = await this.db.execute(
      'SELECT * FROM users WHERE reset_token = ? AND reset_token_expires > NOW() LIMIT 1',
      [token]
    );
    return rows[0] || null;
  }

  async clearResetToken(id) {
    await this.db.execute(
      'UPDATE users SET reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
      [id]
    );
  }
}

module.exports = User;