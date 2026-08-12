require("dotenv").config();
const app = require("./app");
const { testConnection } = require("./src/database/db");
const logger = require("./src/utils/logger");

const PORT = process.env.PORT || 5000;

async function start() {
  const ok = await testConnection();
  if (!ok) {
    logger.error("Cannot connect to database. Check DATABASE_URL in .env");
    process.exit(1);
  }
  app.listen(PORT, () => {
    logger.success(`Server running on http://localhost:${PORT}`);
    logger.success(`Health check: http://localhost:${PORT}/api/health`);
  });
}

process.on("SIGINT", async () => {
  const { pool } = require("./src/database/db");
  await pool.end();
  process.exit(0);
});

if (require.main === module) {
  start();
}

module.exports = app;
