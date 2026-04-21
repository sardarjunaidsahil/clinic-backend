require('dotenv').config();
const { pool } = require('./src/database/db');

async function deleteAll() {
  try {
    await pool.query('DELETE FROM email_verifications');
    await pool.query('DELETE FROM appointments');
    await pool.query('DELETE FROM reviews');
    await pool.query('DELETE FROM password_resets');
    await pool.query("DELETE FROM users WHERE role='PATIENT'");
    console.log('All patients deleted!');
  } catch (e) {
    console.error('Error:', e.message);
  } finally {
    pool.end();
  }
}

deleteAll();