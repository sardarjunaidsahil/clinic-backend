const { body } = require("express-validator");

const addDoctorRules = [
  body("name").trim().notEmpty(),
  body("email").isEmail(),
  body("password").isLength({ min: 6 }),
  body("specialty").notEmpty(),
  body("qualification").notEmpty(),
  body("experienceYears").isInt({ min: 0 }),
  body("consultationFee").isFloat({ min: 0 }),
];

module.exports = { addDoctorRules };
