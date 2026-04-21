const r = require('express').Router()
const c = require('../controllers/adminController')
const { protect } = require('../middleware/authMiddleware')
const { adminOnly } = require('../middleware/adminMiddleware')
r.use(protect, adminOnly)
r.get('/stats', c.getStats)
r.get('/patients', c.getPatients)
module.exports = r