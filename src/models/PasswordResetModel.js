const { query } = require("../database/db");
class PasswordResetModel {
  static async create(userId, token, expiresAt) {
    const r = await query(
      `INSERT INTO password_resets (user_id,token,expires_at) VALUES ($1,$2,$3) ON CONFLICT (user_id) DO UPDATE SET token=EXCLUDED.token,expires_at=EXCLUDED.expires_at,created_at=NOW() RETURNING *`,
      [userId, token, expiresAt],
    );
    return r.rows[0];
  }
  static async findByToken(token) {
    const r = await query(`SELECT * FROM password_resets WHERE token=$1`, [
      token,
    ]);
    return r.rows[0] || null;
  }
  static async delete(token) {
    await query(`DELETE FROM password_resets WHERE token=$1`, [token]);
  }
  static isExpired(r) {
    return new Date(r.expires_at) < new Date();
  }
}
module.exports = PasswordResetModel;
