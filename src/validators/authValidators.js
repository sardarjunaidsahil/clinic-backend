const { body } = require("express-validator");

const registerRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2 }),
  body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password min 6 characters"),
  body("phone").optional().isMobilePhone(),
];

const loginRules = [
  body("email").isEmail().withMessage("Valid email required").normalizeEmail(),
  body("password").notEmpty().withMessage("Password required"),
];

const forgotRules = [
  body("email").isEmail().withMessage("Valid email required"),
];

const resetRules = [
  body("token").notEmpty(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password min 6 characters"),
];

module.exports = { registerRules, loginRules, forgotRules, resetRules };
