class Admin {
  constructor(db) {
    this.db = db;
  }

  async findByEmail(email) {
    const [rows] = await this.db.execute(
      'SELECT * FROM admin WHERE email = ? LIMIT 1',
      [email]
    );
    return rows[0] || null;
  }

  async findByUsername(username) {
    const [rows] = await this.db.execute(
      'SELECT * FROM admin WHERE username = ? LIMIT 1',
      [username]
    );
    return rows[0] || null;
  }

  async findById(id) {
    const [rows] = await this.db.execute(
      'SELECT * FROM admin WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  }

  async update(id, { first_name, last_name, contact_number }) {
    const [result] = await this.db.execute(
      `UPDATE admin 
       SET first_name = ?, last_name = ?, contact_number = ?
       WHERE id = ?`,
      [first_name, last_name, contact_number, id]
    );
    return this.findById(id);
  }
  
  async updateEmail(id, email) {
    try {
      const [result] = await this.db.execute(
        'UPDATE admin SET email = ? WHERE id = ?',
        [email, id]
      );
      return result.affectedRows === 1;
    } catch (err) {
      console.error('Update email error:', err);
      throw err;
    }
  }

  async updatePassword(id, newPassword) {
    try {
      const [result] = await this.db.execute(
        'UPDATE admin SET password = ? WHERE id = ?',
        [newPassword, id]
      );
      return result.affectedRows === 1;
    } catch (err) {
      console.error('Update password error:', err);
      throw err;
    }
  }

  async setResetToken(id, token, expires) {
    // This would require adding reset_token and reset_token_expires columns to admin table
    // For now, we'll keep it as a placeholder
    try {
      await this.db.execute(
        'UPDATE admin SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
        [token, expires, id]
      );
    } catch (error) {
      console.error('Error setting reset token:', error);
      throw error;
    }
  }

  async findByResetToken(token) {
    // This would require adding reset_token and reset_token_expires columns to admin table
    // For now, we'll keep it as a placeholder
    try {
      const [rows] = await this.db.execute(
        'SELECT * FROM admin WHERE reset_token = ? AND reset_token_expires > NOW() LIMIT 1',
        [token]
      );
      return rows[0] || null;
    } catch (error) {
      console.error('Error finding by reset token:', error);
      throw error;
    }
  }

  async clearResetToken(id) {
    // This would require adding reset_token and reset_token_expires columns to admin table
    // For now, we'll keep it as a placeholder
    try {
      await this.db.execute(
        'UPDATE admin SET reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
        [id]
      );
    } catch (error) {
      console.error('Error clearing reset token:', error);
      throw error;
    }
  }
}

module.exports = Admin;
