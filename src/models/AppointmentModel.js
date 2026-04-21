const { query } = require('../database/db')

class AppointmentModel {

  static async findById(id) {
    const r = await query(`
      SELECT a.*,
        u.name  AS patient_name, u.email AS patient_email, u.phone AS patient_phone,
        du.name AS doctor_name,  d.specialty,
        s.name  AS service_name
      FROM appointments a
      JOIN users    u  ON a.patient_id = u.id
      JOIN doctors  d  ON a.doctor_id  = d.id
      JOIN users    du ON d.user_id    = du.id
      JOIN services s  ON a.service_id = s.id
      WHERE a.id = $1
    `, [id])
    return r.rows[0] || null
  }

  static async findByPatient(patientId) {
    const r = await query(`
      SELECT a.*,
        du.name AS doctor_name, d.specialty,
        s.name  AS service_name
      FROM appointments a
      JOIN doctors  d  ON a.doctor_id  = d.id
      JOIN users    du ON d.user_id    = du.id
      JOIN services s  ON a.service_id = s.id
      WHERE a.patient_id = $1
      ORDER BY a.date DESC, a.time_slot DESC
    `, [patientId])
    return r.rows
  }

  static async findRecordsByPatient(patientId) {
    const r = await query(`
      SELECT a.*,
        du.name AS doctor_name, d.specialty, d.qualification,
        s.name  AS service_name, s.slug AS service_slug
      FROM appointments a
      JOIN doctors  d  ON a.doctor_id  = d.id
      JOIN users    du ON d.user_id    = du.id
      JOIN services s  ON a.service_id = s.id
      WHERE a.patient_id = $1
        AND a.status = 'COMPLETED'
      ORDER BY a.date DESC
    `, [patientId])
    return r.rows
  }

  static async findAll({ status, doctorId, date, search, limit = 20, offset = 0 } = {}) {
    let sql = `
      SELECT a.*,
        u.name  AS patient_name, u.email AS patient_email, u.phone AS patient_phone,
        du.name AS doctor_name,  d.specialty,
        s.name  AS service_name
      FROM appointments a
      JOIN users    u  ON a.patient_id = u.id
      JOIN doctors  d  ON a.doctor_id  = d.id
      JOIN users    du ON d.user_id    = du.id
      JOIN services s  ON a.service_id = s.id
      WHERE 1=1
    `
    const vals = []; let i = 1

    if (status) { sql += ` AND a.status = $${i++}`; vals.push(status.toUpperCase()) }
    if (doctorId) { sql += ` AND a.doctor_id = $${i++}`; vals.push(doctorId) }
    if (date) { sql += ` AND a.date = $${i++}`; vals.push(date) }
    if (search) {
      sql += ` AND (u.name ILIKE $${i} OR s.name ILIKE $${i} OR du.name ILIKE $${i} OR a.confirmation_code ILIKE $${i})`
      vals.push(`%${search}%`); i++
    }

    // Count
    const countSql = sql.replace(
      `a.*, u.name AS patient_name, u.email AS patient_email, u.phone AS patient_phone, du.name AS doctor_name, d.specialty, s.name AS service_name`,
      'COUNT(*)'
    )
    const countRes = await query(countSql, vals)
    const total = +countRes.rows[0].count

    sql += ` ORDER BY a.created_at DESC LIMIT $${i++} OFFSET $${i++}`
    vals.push(limit, offset)

    const r = await query(sql, vals)
    return { rows: r.rows, total }
  }

  static async slotTaken(doctorId, date, timeSlot) {
    const r = await query(`
      SELECT id FROM appointments
      WHERE doctor_id = $1 AND date = $2 AND time_slot = $3
        AND status IN ('PENDING','CONFIRMED')
    `, [doctorId, date, timeSlot])
    return r.rows.length > 0
  }

  static async create(data) {
    const { patient_id, doctor_id, service_id, date, time_slot, symptoms, confirmation_code } = data
    const r = await query(`
      INSERT INTO appointments
        (patient_id, doctor_id, service_id, date, time_slot, symptoms, confirmation_code)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *
    `, [patient_id, doctor_id, service_id, date, time_slot, symptoms, confirmation_code])
    return r.rows[0]
  }

  static async updateStatus(id, status, notes = null) {
    const r = await query(`
      UPDATE appointments
      SET status = $1 ${notes !== null ? ', notes = $3' : ''}
      WHERE id = $2
      RETURNING *
    `, notes !== null ? [status, id, notes] : [status, id])
    return r.rows[0]
  }

  static async countToday() {
    const r = await query(`SELECT COUNT(*) FROM appointments WHERE date = CURRENT_DATE`)
    return +r.rows[0].count
  }

  static async countByStatus(status) {
    const r = await query(`SELECT COUNT(*) FROM appointments WHERE status = $1`, [status.toUpperCase()])
    return +r.rows[0].count
  }

  static async countAll() {
    const r = await query(`SELECT COUNT(*) FROM appointments`)
    return +r.rows[0].count
  }
}

module.exports = AppointmentModel