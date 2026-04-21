const AppointmentModel = require('../models/AppointmentModel')
const UserModel = require('../models/UserModel')
const { getAvailableSlots } = require('../services/slotService')
const { confirmationEmail } = require('../services/emailService')
const { generateConfirmationCode } = require('../utils/generateCode')
const { hashPassword } = require('../utils/hashPassword')
const { success, error, paginated } = require('../utils/formatResponse')

// GET /api/appointments/slots?doctorId=&date=
const getSlots = async (req, res) => {
  try {
    const { doctorId, date } = req.query
    if (!doctorId || !date) return error(res, 'doctorId and date required', 400)
    const slots = await getAvailableSlots(doctorId, date)
    return success(res, slots)
  } catch (err) {
    console.error('getSlots error:', err.message)
    return error(res, err.message)
  }
}

// POST /api/appointments/book
const bookAppointment = async (req, res) => {
  try {
    const { doctorId, serviceId, date, timeSlot, name, email, phone, symptoms } = req.body
    if (!doctorId || !serviceId || !date || !timeSlot || !email) {
      return error(res, 'Missing required fields: doctorId, serviceId, date, timeSlot, email', 400)
    }

    // Check slot availability
    const taken = await AppointmentModel.slotTaken(doctorId, date, timeSlot)
    if (taken) return error(res, 'This time slot is no longer available. Please choose another.', 409)

    // Find or create patient user
    let patient = await UserModel.findByEmail(email)
    if (!patient) {
      const tmpPass = await hashPassword(Math.random().toString(36).slice(2) + Date.now())
      patient = await UserModel.create({
        name: name || email.split('@')[0],
        email, phone, password: tmpPass, role: 'PATIENT',
      })
    }

    const code = generateConfirmationCode()
    const apt = await AppointmentModel.create({
      patient_id: patient.id,
      doctor_id: doctorId,
      service_id: serviceId,
      date,
      time_slot: timeSlot,
      symptoms: symptoms || null,
      confirmation_code: code,
    })

    const full = await AppointmentModel.findById(apt.id)

    // Send confirmation email (non-blocking)
    confirmationEmail(email, {
      service: full.service_name,
      doctor: full.doctor_name,
      date: new Date(date).toLocaleDateString('en-PK', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
      }),
      time: timeSlot,
      code,
    }).catch(e => console.error('Email error:', e.message))

    return success(res, { appointment: full, confirmationCode: code }, 'Appointment booked successfully', 201)
  } catch (err) {
    console.error('bookAppointment error:', err.message)
    return error(res, err.message)
  }
}

// GET /api/appointments/my  (protected)
const getMyAppointments = async (req, res) => {
  try {
    const apts = await AppointmentModel.findByPatient(req.user.id)
    return success(res, apts)
  } catch (err) {
    return error(res, err.message)
  }
}

// GET /api/appointments/records  (protected)
const getMyRecords = async (req, res) => {
  try {
    const records = await AppointmentModel.findRecordsByPatient(req.user.id)
    return success(res, records)
  } catch (err) {
    return error(res, err.message)
  }
}

// PUT /api/appointments/:id/cancel  (protected)
const cancelAppointment = async (req, res) => {
  try {
    const apt = await AppointmentModel.findById(req.params.id)
    if (!apt) return error(res, 'Appointment not found', 404)
    if (apt.patient_id !== req.user.id && req.user.role !== 'ADMIN') {
      return error(res, 'Not authorized to cancel this appointment', 403)
    }
    if (['COMPLETED', 'CANCELLED'].includes(apt.status)) {
      return error(res, `Cannot cancel a ${apt.status.toLowerCase()} appointment`, 400)
    }
    const updated = await AppointmentModel.updateStatus(req.params.id, 'CANCELLED')
    return success(res, updated, 'Appointment cancelled successfully')
  } catch (err) {
    return error(res, err.message)
  }
}

// GET /api/appointments/all  (admin)
const getAllAppointments = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, doctorId, date, search } = req.query
    const offset = (page - 1) * limit
    const { rows, total } = await AppointmentModel.findAll({
      status, doctorId, date, search,
      limit: +limit, offset: +offset,
    })
    return paginated(res, rows, total, page, limit)
  } catch (err) {
    return error(res, err.message)
  }
}

// PUT /api/appointments/:id/status  (admin)
const updateStatus = async (req, res) => {
  try {
    const { status, notes } = req.body
    const validStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']
    if (!validStatuses.includes(status?.toUpperCase())) {
      return error(res, `Invalid status. Must be one of: ${validStatuses.join(', ')}`, 400)
    }
    const apt = await AppointmentModel.findById(req.params.id)
    if (!apt) return error(res, 'Appointment not found', 404)
    const updated = await AppointmentModel.updateStatus(req.params.id, status.toUpperCase(), notes)
    return success(res, updated, 'Status updated successfully')
  } catch (err) {
    return error(res, err.message)
  }
}

module.exports = {
  getSlots, bookAppointment, getMyAppointments, getMyRecords,
  cancelAppointment, getAllAppointments, updateStatus,
}