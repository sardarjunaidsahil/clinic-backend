const r = require('express').Router()
const c = require('../controllers/authController')
const { protect } = require('../middleware/authMiddleware')

r.post('/register', c.register)
r.post('/verify-otp', c.verifyOTP)
r.post('/resend-otp', c.resendOTP)
r.post('/login', c.login)
r.get('/me', protect, c.getMe)
r.put('/update', protect, c.updateProfile)
r.post('/forgot-password', c.forgotPassword)
r.post('/verify-reset-otp', c.verifyResetOTP)
r.post('/reset-password', c.resetPassword)

module.exports = r