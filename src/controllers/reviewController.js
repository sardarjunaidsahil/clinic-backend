const ReviewModel = require("../models/ReviewModel");
const DoctorModel = require("../models/DoctorModel");
const AppointmentModel = require("../models/AppointmentModel");
const { success, error } = require("../utils/formatResponse");

const addReview = async (req, res) => {
  try {
    const { appointment_id, doctor_id, rating, comment } = req.body;
    const apt = await AppointmentModel.findById(appointment_id);
    if (!apt || apt.patient_id !== req.user.id)
      return error(res, "Not authorized", 403);
    if (apt.status !== "COMPLETED")
      return error(res, "Can only review completed appointments", 400);
    const existing = await ReviewModel.findByAppointment(appointment_id);
    if (existing) return error(res, "Already reviewed", 409);
    const review = await ReviewModel.create({
      patient_id: req.user.id,
      doctor_id,
      appointment_id,
      rating: +rating,
      comment,
    });
    await DoctorModel.updateRating(doctor_id);
    return success(res, review, "Review added", 201);
  } catch (err) {
    return error(res, err.message);
  }
};

const getDoctorReviews = async (req, res) => {
  try {
    return success(res, await ReviewModel.findByDoctor(req.params.doctorId));
  } catch (err) {
    return error(res, err.message);
  }
};

module.exports = { addReview, getDoctorReviews };
