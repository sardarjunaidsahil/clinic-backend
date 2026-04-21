const { query } = require("../database/db");
class ReviewModel {
  static async findByDoctor(doctorId) {
    const r = await query(
      `SELECT rv.*,u.name AS patient_name FROM reviews rv JOIN users u ON rv.patient_id=u.id WHERE rv.doctor_id=$1 ORDER BY rv.created_at DESC`,
      [doctorId],
    );
    return r.rows;
  }
  static async findByAppointment(appointmentId) {
    const r = await query(`SELECT * FROM reviews WHERE appointment_id=$1`, [
      appointmentId,
    ]);
    return r.rows[0] || null;
  }
  static async create({
    patient_id,
    doctor_id,
    appointment_id,
    rating,
    comment,
  }) {
    const r = await query(
      `INSERT INTO reviews (patient_id,doctor_id,appointment_id,rating,comment) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [patient_id, doctor_id, appointment_id, rating, comment],
    );
    return r.rows[0];
  }
}
module.exports = ReviewModel;
