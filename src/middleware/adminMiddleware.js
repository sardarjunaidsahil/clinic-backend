const { error } = require("../utils/formatResponse");
const adminOnly = (req, res, next) =>
  req.user?.role === "ADMIN"
    ? next()
    : error(res, "Admin access required", 403);
const doctorOrAdmin = (req, res, next) =>
  ["ADMIN", "DOCTOR"].includes(req.user?.role)
    ? next()
    : error(res, "Access denied", 403);
module.exports = { adminOnly, doctorOrAdmin };
