const { Pool } = require("pg");
const logger = require("../utils/logger");

const useSsl = process.env.DB_SSL === "true";
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 3,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 15000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 5000,
});

// Neon cold start fix — har 4 min mein ping karo
setInterval(async () => {
  try {
    await pool.query("SELECT 1");
  } catch (_) {}
}, 4 * 60 * 1000);

pool.on("error", (err) => {
  logger.error("DB pool error:", err.message);
});

const query = (text, params) => pool.query(text, params);

const transaction = async (cb) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await cb(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

const testConnection = async (retries = 3) => {
  for (let i = 1; i <= retries; i++) {
    try {
      const res = await pool.query("SELECT NOW()");
      logger.success("Neon DB connected: " + res.rows[0].now);
      return true;
    } catch (err) {
      logger.error(`DB connection attempt ${i} failed: ${err.message}`);
      if (i < retries) {
        logger.info(`Retrying in 3 seconds...`);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }
  logger.error("Cannot connect to database. Check DATABASE_URL in .env");
  return false;
};

module.exports = { pool, query, transaction, testConnection };
