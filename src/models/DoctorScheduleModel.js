const { query } = require("../database/db");

class DoctorScheduleModel {
  static async findByDoctor(doctorId) {
    const res = await query(
      `SELECT * FROM doctor_schedules WHERE doctor_id = $1 ORDER BY day_of_week`,
      [doctorId],
    );
    return res.rows;
  }

  static async findByDoctorAndDay(doctorId, dayOfWeek) {
    const res = await query(
      `SELECT * FROM doctor_schedules WHERE doctor_id = $1 AND day_of_week = $2`,
      [doctorId, dayOfWeek],
    );
    return res.rows[0] || null;
  }

  static async upsert(doctorId, dayOfWeek, data) {
    const {
      start_time,
      end_time,
      slot_duration = 30,
      is_available = true,
    } = data;
    const res = await query(
      `
      INSERT INTO doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration, is_available)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (doctor_id, day_of_week)
      DO UPDATE SET
        start_time    = EXCLUDED.start_time,
        end_time      = EXCLUDED.end_time,
        slot_duration = EXCLUDED.slot_duration,
        is_available  = EXCLUDED.is_available
      RETURNING *
    `,
      [doctorId, dayOfWeek, start_time, end_time, slot_duration, is_available],
    );
    return res.rows[0];
  }

  static async setUnavailable(doctorId, dayOfWeek) {
    const res = await query(
      `
      UPDATE doctor_schedules SET is_available = false
      WHERE doctor_id = $1 AND day_of_week = $2
      RETURNING *
    `,
      [doctorId, dayOfWeek],
    );
    return res.rows[0];
  }
}

module.exports = DoctorScheduleModel;
