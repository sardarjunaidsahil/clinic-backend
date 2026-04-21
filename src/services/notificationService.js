const { sendEmail } = require('./emailService')
const env = require('../config/env')

const notifyAdmin = async (subject, html) => {
  if (!env.EMAIL_USER) return
  await sendEmail(env.EMAIL_USER, subject, html)
}

const sendAppointmentReminder = async (email, data) => {
  const html = `
    <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:32px;background:#FDFAF5">
      <div style="font-size:22px;font-weight:600;color:#2D2D2D;margin-bottom:6px">Appointment Reminder</div>
      <div style="font-size:11px;letter-spacing:0.2em;color:#7D9B76;text-transform:uppercase;margin-bottom:20px">Wellness Clinic</div>
      <p style="font-size:14px;color:#6B6B6B;margin-bottom:16px">This is a reminder for your upcoming appointment:</p>
      <div style="background:#F5EFE6;padding:16px;margin-bottom:16px">
        <div style="margin-bottom:8px"><strong>Service:</strong> ${data.service}</div>
        <div style="margin-bottom:8px"><strong>Doctor:</strong> ${data.doctor}</div>
        <div><strong>Date & Time:</strong> ${data.date} at ${data.time}</div>
      </div>
      <p style="font-size:12px;color:#6B6B6B">Please arrive 10 minutes early. To cancel: +92 300 123 4567</p>
    </div>
  `
  await sendEmail(email, 'Appointment Reminder — Wellness Clinic', html)
}

const sendCancellationEmail = async (email, data) => {
  const html = `
    <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:32px;background:#FDFAF5">
      <div style="font-size:22px;font-weight:600;color:#2D2D2D;margin-bottom:20px">Appointment Cancelled</div>
      <p style="font-size:14px;color:#6B6B6B;margin-bottom:16px">Your appointment has been cancelled:</p>
      <div style="background:#F5EFE6;padding:16px;margin-bottom:16px">
        <div style="margin-bottom:8px"><strong>Service:</strong> ${data.service}</div>
        <div style="margin-bottom:8px"><strong>Doctor:</strong> ${data.doctor}</div>
        <div><strong>Date:</strong> ${data.date} at ${data.time}</div>
      </div>
      <p style="font-size:12px;color:#6B6B6B">To rebook: <a href="${env.FRONTEND_URL}/appointment" style="color:#7D9B76">Book New Appointment</a></p>
    </div>
  `
  await sendEmail(email, 'Appointment Cancelled — Wellness Clinic', html)
}

module.exports = { notifyAdmin, sendAppointmentReminder, sendCancellationEmail }