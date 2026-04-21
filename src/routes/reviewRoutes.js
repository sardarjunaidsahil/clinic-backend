const r = require('express').Router()
const c = require('../controllers/reviewController')
const { protect } = require('../middleware/authMiddleware')
r.post('/', protect, c.addReview)
r.get('/doctor/:doctorId', c.getDoctorReviews)
module.exports = r