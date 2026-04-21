require("dotenv").config();
const { pool } = require("./db");
const logger = require("../utils/logger");

async function rollback() {
  logger.warn("Rolling back — dropping all tables...");
  const client = await pool.connect();
  try {
    await client.query(`
      DROP TABLE IF EXISTS
        contacts, password_resets, reviews,
        appointments, services, doctor_schedules,
        doctors, users
      CASCADE
    `);
    await client.query(`DROP FUNCTION IF EXISTS update_updated_at() CASCADE`);
    logger.success("Rollback complete — all tables dropped");
  } catch (err) {
    logger.error("Rollback failed:", err.message);
  } finally {
    client.release();
    await pool.end();
  }
}

rollback();
