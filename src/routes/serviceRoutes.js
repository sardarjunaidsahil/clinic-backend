const r = require('express').Router()
const c = require('../controllers/serviceController')
const { protect } = require('../middleware/authMiddleware')
const { adminOnly } = require('../middleware/adminMiddleware')
r.get('/', c.getServices)
r.get('/:slug', c.getServiceBySlug)
r.post('/', protect, adminOnly, c.createService)
r.put('/:id', protect, adminOnly, c.updateService)
module.exports = r