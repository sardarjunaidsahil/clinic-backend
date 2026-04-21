const { query } = require("../database/db");
class ContactModel {
  static async create({ name, email, phone, subject, message }) {
    const r = await query(
      `INSERT INTO contacts (name,email,phone,subject,message) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [name, email, phone, subject, message],
    );
    return r.rows[0];
  }
  static async findAll() {
    const r = await query(`SELECT * FROM contacts ORDER BY created_at DESC`);
    return r.rows;
  }
  static async countUnread() {
    const r = await query(`SELECT COUNT(*) FROM contacts WHERE is_read=false`);
    return +r.rows[0].count;
  }
  static async markRead(id) {
    const r = await query(
      `UPDATE contacts SET is_read=true WHERE id=$1 RETURNING *`,
      [id],
    );
    return r.rows[0];
  }
}
module.exports = ContactModel;
