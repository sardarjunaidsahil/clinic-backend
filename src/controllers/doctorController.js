const DoctorModel = require("../models/DoctorModel");
const UserModel = require("../models/UserModel");
const { uploadImage } = require("../services/uploadService");
const { hashPassword } = require("../utils/hashPassword");
const { query } = require("../database/db");
const { success, error } = require("../utils/formatResponse");

const getDoctors = async (req, res) => {
  try {
    const { specialty, available } = req.query;
    const docs = await DoctorModel.findAll({
      specialty,
      available: available !== undefined ? available === "true" : undefined,
    });
    return success(res, docs);
  } catch (err) {
    return error(res, err.message);
  }
};

const getDoctorById = async (req, res) => {
  try {
    const doc = await DoctorModel.findById(req.params.id);
    if (!doc) return error(res, "Doctor not found", 404);
    return success(res, doc);
  } catch (err) {
    return error(res, err.message);
  }
};

const addDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      specialty,
      qualification,
      experience_years,
      consultation_fee,
      bio,
    } = req.body;
    const exists = await UserModel.findByEmail(email);
    if (exists) return error(res, "Email already exists", 409);
    const hashed = await hashPassword(password || "doctor123");
    let photo_url = null;
    if (req.file) {
      const up = await uploadImage(req.file.buffer, "wellness-clinic/doctors");
      photo_url = up.url;
    }
    const user = await UserModel.create({
      name,
      email,
      password: hashed,
      phone: phone || null,
      role: "DOCTOR",
    });
    const doc = await DoctorModel.create(user.id, {
      specialty: specialty || "",
      qualification: qualification || "",
      experience_years: +experience_years || 1,
      consultation_fee: +consultation_fee || 0,
      bio: bio || null,
      photo_url: photo_url || null,
    });

    for (let d = 1; d <= 5; d++) {
      await query(
        `INSERT INTO doctor_schedules (doctor_id,day_of_week,start_time,end_time,slot_duration,is_available) VALUES ($1,$2,'09:00','17:00',30,true) ON CONFLICT (doctor_id,day_of_week) DO NOTHING`,
        [doc.id, d],
      );
    }
    return success(res, { user, doctor: doc }, "Doctor added", 201);
  } catch (err) {
    return error(res, err.message);
  }
};

const updateDoctor = async (req, res) => {
  try {
    let data = { ...req.body };
    if (req.file) {
      const up = await uploadImage(req.file.buffer, "wellness-clinic/doctors");
      data.photo_url = up.url;
    }
    const doc = await DoctorModel.update(req.params.id, data);
    return success(res, doc, "Doctor updated");
  } catch (err) {
    return error(res, err.message);
  }
};

const setSchedule = async (req, res) => {
  try {
    const { schedule } = req.body;
    const results = await Promise.all(
      schedule.map((s) =>
        query(
          `INSERT INTO doctor_schedules (doctor_id,day_of_week,start_time,end_time,slot_duration,is_available) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (doctor_id,day_of_week) DO UPDATE SET start_time=EXCLUDED.start_time,end_time=EXCLUDED.end_time,slot_duration=EXCLUDED.slot_duration,is_available=EXCLUDED.is_available RETURNING *`,
          [
            req.params.id,
            s.day_of_week,
            s.start_time,
            s.end_time,
            s.slot_duration || 30,
            s.is_available,
          ],
        ),
      ),
    );
    return success(
      res,
      results.map((r) => r.rows[0]),
      "Schedule updated",
    );
  } catch (err) {
    return error(res, err.message);
  }
};
const deleteDoctor = async (req, res) => {
  try {
    const doctor = await DoctorModel.findById(req.params.id);
    if (!doctor) return error(res, "Doctor not found", 404);
    await DoctorModel.delete(req.params.id);
    return success(res, null, "Doctor deleted successfully");
  } catch (err) {
    return error(res, err.message);
  }
};
module.exports = {
  getDoctors,
  getDoctorById,
  addDoctor,
  updateDoctor,
  setSchedule,
  deleteDoctor,
};
