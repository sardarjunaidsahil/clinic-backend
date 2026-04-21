const r = require('express').Router()
const c = require('../controllers/contactController')
const { protect } = require('../middleware/authMiddleware')
const { adminOnly } = require('../middleware/adminMiddleware')

r.post('/', c.submitContact)
r.get('/', protect, adminOnly, c.getContacts)
r.put('/:id/read', protect, adminOnly, c.markRead)

module.exports = r