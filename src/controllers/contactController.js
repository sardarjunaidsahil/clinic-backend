const ContactModel = require('../models/ContactModel')
const { sendEmail, contactReceivedEmail } = require('../services/emailService')
const { success, error } = require('../utils/formatResponse')

const submitContact = async (req, res) => {
  try {
    const { name, email, phone, subject, message } = req.body
    if (!name || !email || !subject || !message) {
      return error(res, 'Name, email, subject and message are required', 400)
    }
    const contact = await ContactModel.create({ name, email, phone, subject, message })
    // Notify admin
    sendEmail(
      process.env.EMAIL_USER,
      `New Contact from ${req.body.name}: ${req.body.subject}`,
      `<p><b>${req.body.name}</b> (${req.body.email}, ${req.body.phone || 'N/A'})</p><p>${req.body.message}</p>`
    ).catch(() => { })
    // Confirm to user
    contactReceivedEmail(req.body.email, {
      subject: req.body.subject,
      message: req.body.message,
    }).catch(() => { })
    return success(res, contact, 'Message sent successfully', 201)
  } catch (err) {
    console.error('submitContact:', err.message)
    return error(res, err.message)
  }
}

const getContacts = async (req, res) => {
  try {
    const contacts = await ContactModel.findAll()
    return success(res, contacts)
  } catch (err) {
    return error(res, err.message)
  }
}

const markRead = async (req, res) => {
  try {
    const contact = await ContactModel.markRead(req.params.id)
    return success(res, contact, 'Marked as read')
  } catch (err) {
    return error(res, err.message)
  }
}

module.exports = { submitContact, getContacts, markRead }