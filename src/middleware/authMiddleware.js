const { verifyToken } = require("../utils/generateToken");
const { query } = require("../database/db");
const { error } = require("../utils/formatResponse");

const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer "))
      return error(res, "Not authorized — no token", 401);
    const token = header.split(" ")[1];
    const decoded = verifyToken(token);
    const res2 = await query(
      `SELECT id,name,email,role,is_active FROM users WHERE id=$1`,
      [decoded.id],
    );
    const user = res2.rows[0];
    if (!user || !user.is_active)
      return error(res, "User not found or inactive", 401);
    req.user = user;
    next();
  } catch {
    return error(res, "Token invalid or expired", 401);
  }
};

module.exports = { protect };
