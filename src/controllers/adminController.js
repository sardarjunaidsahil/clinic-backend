const UserModel = require("../models/UserModel");
const AppointmentModel = require("../models/AppointmentModel");
const DoctorModel = require("../models/DoctorModel");
const ContactModel = require("../models/ContactModel");
const { success, error } = require("../utils/formatResponse");

const getStats = async (req, res) => {
  try {
    const [
      totalPatients,
      totalDoctors,
      todayApts,
      pendingApts,
      totalApts,
      unreadContacts,
    ] = await Promise.all([
      UserModel.countByRole("PATIENT"),
      DoctorModel.count(),
      AppointmentModel.countToday(),
      AppointmentModel.countByStatus("PENDING"),
      AppointmentModel.countAll(),
      ContactModel.countUnread(),
    ]);
    return success(res, {
      totalPatients,
      totalDoctors,
      todayApts,
      pendingApts,
      totalApts,
      unreadContacts,
    });
  } catch (err) {
    return error(res, err.message);
  }
};

const getPatients = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const { rows, total } = await UserModel.findAll({
      role: "PATIENT",
      search,
      limit: +limit,
      offset: +offset,
    });
    return success(res, { patients: rows, total, page: +page });
  } catch (err) {
    return error(res, err.message);
  }
};

module.exports = { getStats, getPatients };
