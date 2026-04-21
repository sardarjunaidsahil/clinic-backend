const { body, query } = require("express-validator");

const bookRules = [
  body("doctorId").notEmpty().withMessage("Doctor ID required"),
  body("serviceId").notEmpty().withMessage("Service ID required"),
  body("date").isDate().withMessage("Valid date required"),
  body("timeSlot").notEmpty().withMessage("Time slot required"),
  body("name").trim().notEmpty().withMessage("Patient name required"),
  body("email").isEmail().withMessage("Valid email required"),
  body("phone").notEmpty().withMessage("Phone required"),
];

const slotsRules = [query("doctorId").notEmpty(), query("date").isDate()];

module.exports = { bookRules, slotsRules };
