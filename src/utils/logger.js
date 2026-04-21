module.exports = {
  info: (...a) => console.log("\x1b[36m[INFO]\x1b[0m", ...a),
  success: (...a) => console.log("\x1b[32m[OK]\x1b[0m", ...a),
  error: (...a) => console.error("\x1b[31m[ERROR]\x1b[0m", ...a),
  warn: (...a) => console.warn("\x1b[33m[WARN]\x1b[0m", ...a),
};
