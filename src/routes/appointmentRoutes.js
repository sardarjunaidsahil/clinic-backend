const r = require('express').Router()
const c = require('../controllers/appointmentController')
const { protect } = require('../middleware/authMiddleware')
const { adminOnly } = require('../middleware/adminMiddleware')

r.get('/slots', c.getSlots)
r.post('/book', c.bookAppointment)
r.get('/my', protect, c.getMyAppointments)
r.get('/records', protect, c.getMyRecords)
r.put('/:id/cancel', protect, c.cancelAppointment)
r.get('/all', protect, adminOnly, c.getAllAppointments)
r.put('/:id/status', protect, adminOnly, c.updateStatus)

module.exports = r