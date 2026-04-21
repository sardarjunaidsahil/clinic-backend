const { query } = require('../database/db')

class UserModel {
  static async findById(id) {
    const r = await query(
      `SELECT id, name, email, phone, role, date_of_birth, blood_group, allergies, emergency_contact, is_active, created_at 
       FROM users WHERE id = $1`,
      [id]
    )
    return r.rows[0] || null
  }

  static async findByEmail(email) {
    const r = await query(`SELECT * FROM users WHERE email = $1`, [email.toLowerCase().trim()])
    return r.rows[0] || null
  }

  static async create({ name, email, password, phone, role = 'PATIENT' }) {
    const isActive = role === 'PATIENT' ? false : true
    const r = await query(
      `INSERT INTO users (name, email, password, phone, role, is_active) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING id, name, email, phone, role, is_active, created_at`,
      [name, email.toLowerCase().trim(), password, phone || null, role, isActive]
    )
    return r.rows[0]
  }

  static async update(id, data) {
    // Only update fields that are actually provided
    const allowedFields = {
      name: data.name,
      phone: data.phone,
      date_of_birth: data.date_of_birth || null,
      blood_group: data.blood_group || null,
      allergies: data.allergies || null,
      emergency_contact: data.emergency_contact || null,
    }

    const fields = []
    const vals = []
    let idx = 1

    for (const [col, val] of Object.entries(allowedFields)) {
      if (val !== undefined) {
        fields.push(`${col} = $${idx++}`)
        vals.push(val)
      }
    }

    if (fields.length === 0) return UserModel.findById(id)

    vals.push(id)
    const r = await query(
      `UPDATE users 
       SET ${fields.join(', ')} 
       WHERE id = $${idx} 
       RETURNING id, name, email, phone, role, date_of_birth, blood_group, allergies, emergency_contact`,
      vals
    )
    return r.rows[0]
  }

  static async updatePassword(id, hash) {
    await query(`UPDATE users SET password = $1 WHERE id = $2`, [hash, id])
  }

  static async findAll({ role, search, limit = 20, offset = 0 } = {}) {
    let sql = `SELECT id, name, email, phone, role, blood_group, is_active, created_at FROM users WHERE 1=1`
    const vals = []
    let i = 1

    if (role) { sql += ` AND role = $${i++}`; vals.push(role) }
    if (search) { sql += ` AND (name ILIKE $${i} OR email ILIKE $${i})`; vals.push(`%${search}%`); i++ }

    sql += ` ORDER BY created_at DESC LIMIT $${i++} OFFSET $${i++}`
    vals.push(limit, offset)

    const r = await query(sql, vals)
    const c = await query(
      `SELECT COUNT(*) FROM users WHERE role = $1`,
      [role || 'PATIENT']
    )
    return { rows: r.rows, total: +c.rows[0].count }
  }

  static async countByRole(role) {
    const r = await query(`SELECT COUNT(*) FROM users WHERE role = $1`, [role])
    return +r.rows[0].count
  }
}

module.exports = UserModel