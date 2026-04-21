const { query } = require("../database/db");

class DoctorModel {
  static async findAll({ specialty, available } = {}) {
    let sql = `
      SELECT d.*,u.name,u.email,u.phone,
        COALESCE(json_agg(json_build_object('day',ds.day_of_week,'start',ds.start_time,'end',ds.end_time,'available',ds.is_available) ORDER BY ds.day_of_week) FILTER(WHERE ds.id IS NOT NULL),'[]') AS schedules
      FROM doctors d JOIN users u ON d.user_id=u.id
      LEFT JOIN doctor_schedules ds ON d.id=ds.doctor_id
      WHERE u.is_active=true`;
    const vals = [];
    let i = 1;
    if (specialty) {
      sql += ` AND d.specialty ILIKE $${i++}`;
      vals.push(`%${specialty}%`);
    }
    if (available !== undefined) {
      sql += ` AND d.is_available=$${i++}`;
      vals.push(available);
    }
    sql += ` GROUP BY d.id,u.name,u.email,u.phone ORDER BY d.rating DESC`;
    const r = await query(sql, vals);
    return r.rows;
  }

  static async findById(id) {
    const r = await query(
      `
      SELECT d.*,u.name,u.email,u.phone,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id',ds.id,'day',ds.day_of_week,'start',ds.start_time,'end',ds.end_time,'slotDuration',ds.slot_duration,'available',ds.is_available)) FILTER(WHERE ds.id IS NOT NULL),'[]') AS schedules,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id',rv.id,'rating',rv.rating,'comment',rv.comment,'patient_name',pu.name,'created_at',rv.created_at)) FILTER(WHERE rv.id IS NOT NULL),'[]') AS reviews
      FROM doctors d JOIN users u ON d.user_id=u.id
      LEFT JOIN doctor_schedules ds ON d.id=ds.doctor_id
      LEFT JOIN reviews rv ON d.id=rv.doctor_id
      LEFT JOIN users pu ON rv.patient_id=pu.id
      WHERE d.id=$1
      GROUP BY d.id,u.name,u.email,u.phone
    `,
      [id],
    );
    return r.rows[0] || null;
  }

  static async create(userId, data) {
    const {
      specialty,
      qualification,
      experience_years,
      consultation_fee,
      bio,
      photo_url,
    } = data;
    const r = await query(
      `INSERT INTO doctors (user_id,specialty,qualification,experience_years,consultation_fee,bio,photo_url) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        userId,
        specialty,
        qualification,
        experience_years,
        consultation_fee,
        bio,
        photo_url,
      ],
    );
    return r.rows[0];
  }

  static async update(id, data) {
    const fields = [],
      vals = [];
    let i = 1;
    for (const k of [
      "specialty",
      "qualification",
      "experience_years",
      "consultation_fee",
      "bio",
      "photo_url",
      "is_available",
    ]) {
      if (data[k] !== undefined) {
        fields.push(`${k}=$${i++}`);
        vals.push(data[k]);
      }
    }
    if (!fields.length) return DoctorModel.findById(id);
    vals.push(id);
    const r = await query(
      `UPDATE doctors SET ${fields.join(",")} WHERE id=$${i} RETURNING *`,
      vals,
    );
    return r.rows[0];
  }

  static async updateRating(doctorId) {
    await query(
      `
      UPDATE doctors SET
        rating=(SELECT COALESCE(AVG(rating),0) FROM reviews WHERE doctor_id=$1),
        total_reviews=(SELECT COUNT(*) FROM reviews WHERE doctor_id=$1)
      WHERE id=$1
    `,
      [doctorId],
    );
  }

  static async count() {
    const r = await query(`SELECT COUNT(*) FROM doctors`);
    return +r.rows[0].count;
  }

  static async delete(id) {
    const doc = await query(`SELECT user_id FROM doctors WHERE id=$1`, [id]);
    if (!doc.rows[0]) return null;
    const userId = doc.rows[0].user_id;
    await query(`DELETE FROM doctor_schedules WHERE doctor_id=$1`, [id]);
    await query(`DELETE FROM doctors WHERE id=$1`, [id]);
    await query(`DELETE FROM users WHERE id=$1`, [userId]);
    return true;
  }
}

module.exports = DoctorModel;
