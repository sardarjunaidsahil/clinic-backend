const { query } = require("../database/db");
class ServiceModel {
  static async findAll() {
    const r = await query(
      `SELECT * FROM services WHERE is_active=true ORDER BY name`,
    );
    return r.rows;
  }
  static async findBySlug(slug) {
    const r = await query(`SELECT * FROM services WHERE slug=$1`, [slug]);
    return r.rows[0] || null;
  }
  static async findById(id) {
    const r = await query(`SELECT * FROM services WHERE id=$1`, [id]);
    return r.rows[0] || null;
  }
  static async create(data) {
    const {
      slug,
      name,
      tagline,
      description,
      long_desc,
      icon,
      color,
      duration,
      price_min,
      price_max,
    } = data;
    const r = await query(
      `INSERT INTO services (slug,name,tagline,description,long_desc,icon,color,duration,price_min,price_max) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        slug,
        name,
        tagline,
        description,
        long_desc,
        icon,
        color,
        duration,
        price_min,
        price_max,
      ],
    );
    return r.rows[0];
  }
  static async update(id, data) {
    const fields = [],
      vals = [];
    let i = 1;
    for (const k of [
      "name",
      "tagline",
      "description",
      "icon",
      "duration",
      "price_min",
      "price_max",
      "is_active",
    ]) {
      if (data[k] !== undefined) {
        fields.push(`${k}=$${i++}`);
        vals.push(data[k]);
      }
    }
    if (!fields.length) return ServiceModel.findById(id);
    vals.push(id);
    const r = await query(
      `UPDATE services SET ${fields.join(",")} WHERE id=$${i} RETURNING *`,
      vals,
    );
    return r.rows[0];
  }
}
module.exports = ServiceModel;
