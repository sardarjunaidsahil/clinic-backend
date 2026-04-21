const crypto = require("crypto");
const generateConfirmationCode = () =>
  "WC" + Math.random().toString(36).slice(2, 8).toUpperCase();
const generateResetToken = () => crypto.randomBytes(32).toString("hex");
module.exports = { generateConfirmationCode, generateResetToken };
