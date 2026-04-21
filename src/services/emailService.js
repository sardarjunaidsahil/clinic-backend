const nodemailer = require('nodemailer')
const logger = require('../utils/logger')

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: +process.env.EMAIL_PORT || 587,
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
})

// ── Base HTML template ──
const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>Wellness Clinic</title>
</head>
<body style="margin:0;padding:0;background:#F5EFE6;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F5EFE6;padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

        <!-- Header -->
        <tr><td style="background:#2D2D2D;padding:28px 36px;text-align:center;">
          <div style="display:inline-flex;align-items:center;gap:10px;">
            <div style="width:32px;height:32px;">
              <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M14 2C14 2 4 8 4 16C4 21.5 8.5 26 14 26C19.5 26 24 21.5 24 16C24 8 14 2 14 2Z" fill="#7D9B76" opacity="0.4"/>
                <path d="M14 2C14 2 4 8 4 16C4 21.5 8.5 26 14 26" stroke="#7D9B76" stroke-width="1.5" fill="none"/>
                <path d="M14 26V10M14 10C14 10 18 13 20 17" stroke="#7D9B76" stroke-width="1.5" stroke-linecap="square"/>
              </svg>
            </div>
            <div>
              <div style="font-family:Georgia,serif;font-size:20px;font-weight:600;color:#FDFAF5;line-height:1;">Wellness</div>
              <div style="font-size:8px;letter-spacing:0.22em;color:#7D9B76;text-transform:uppercase;margin-top:2px;">Clinic</div>
            </div>
          </div>
        </td></tr>

        <!-- Body -->
        <tr><td style="background:#FDFAF5;padding:40px 36px;">
          ${content}
        </td></tr>

        <!-- Footer -->
        <tr><td style="background:#2D2D2D;padding:20px 36px;text-align:center;">
          <p style="margin:0 0 6px;font-size:11px;color:rgba(253,250,245,0.4);letter-spacing:0.05em;">
            Wellness Clinic · F-7 Markaz, Islamabad, Pakistan
          </p>
          <p style="margin:0;font-size:11px;color:rgba(253,250,245,0.3);">
            +92 300 123 4567 · hello@wellnessclinic.com
          </p>
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
`

// ── OTP block ──
const otpBlock = (otp, minutes = 10) => `
  <div style="background:#F5EFE6;border:1px solid #E8DDD0;padding:28px;text-align:center;margin:24px 0;">
    <div style="font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#C9896A;margin-bottom:12px;">Your OTP Code</div>
    <div style="font-family:Georgia,serif;font-size:48px;font-weight:700;color:#7D9B76;letter-spacing:0.3em;line-height:1;">${otp}</div>
    <div style="margin-top:12px;display:inline-block;padding:4px 14px;background:#2D2D2D;font-size:11px;color:rgba(253,250,245,0.7);letter-spacing:0.1em;">
      Expires in ${minutes} minutes
    </div>
  </div>
`

// ── Generic info row ──
const infoRow = (label, value) => `
  <tr>
    <td style="padding:10px 0;border-bottom:1px solid #F5EFE6;width:35%;">
      <span style="font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#7D9B76;">${label}</span>
    </td>
    <td style="padding:10px 0 10px 16px;border-bottom:1px solid #F5EFE6;">
      <span style="font-size:13px;color:#2D2D2D;">${value}</span>
    </td>
  </tr>
`

// ── Send helper ──
const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"Wellness Clinic" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    })
    logger.success(`Email sent to ${to}`)
  } catch (err) {
    logger.error(`Email failed to ${to}: ${err.message}`)
  }
}

// ── Appointment Confirmation ──
const confirmationEmail = (to, data) => {
  const html = baseTemplate(`
    <div style="margin-bottom:8px;">
      <div style="display:inline-block;padding:3px 12px;background:#F5EFE6;border:1px solid #7D9B76;font-size:9px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#7D9B76;">
        Appointment Confirmed
      </div>
    </div>
    <h1 style="font-family:Georgia,serif;font-size:28px;font-weight:400;color:#2D2D2D;margin:14px 0 8px;letter-spacing:-0.01em;">
      Your appointment is <em style="color:#7D9B76;">confirmed</em>
    </h1>
    <p style="font-size:14px;color:#6B6B6B;line-height:1.7;margin:0 0 24px;">
      Hello, here are the details for your upcoming appointment at Wellness Clinic.
    </p>

    <table width="100%" cellpadding="0" cellspacing="0">
      ${infoRow('Service', data.service)}
      ${infoRow('Doctor', data.doctor)}
      ${infoRow('Date', data.date)}
      ${infoRow('Time', data.time)}
      ${infoRow('Conf. Code', `<strong style="font-size:15px;color:#7D9B76;">${data.code}</strong>`)}
    </table>

    <div style="margin:28px 0;padding:16px;background:#F5EFE6;border-left:3px solid #7D9B76;">
      <p style="margin:0;font-size:12px;color:#6B6B6B;line-height:1.6;">
        📍 Please arrive <strong>10 minutes early</strong> with your confirmation code.<br/>
        To cancel or reschedule, call us at <strong>+92 300 123 4567</strong>.
      </p>
    </div>

    <a href="${process.env.FRONTEND_URL}/dashboard" style="display:inline-block;padding:13px 28px;background:#7D9B76;color:#FDFAF5;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;text-decoration:none;">
      View Dashboard
    </a>
  `)
  return sendEmail(to, 'Appointment Confirmed ✓ — Wellness Clinic', html)
}

// ── Email Verification OTP ──
const verificationEmail = (to, name, otp) => {
  const html = baseTemplate(`
    <h1 style="font-family:Georgia,serif;font-size:28px;font-weight:400;color:#2D2D2D;margin:0 0 8px;">
      Welcome, <em style="color:#7D9B76;">${name}</em>
    </h1>
    <p style="font-size:14px;color:#6B6B6B;line-height:1.7;margin:0 0 4px;">
      Thank you for joining Wellness Clinic. Use the OTP below to verify your email address and activate your account.
    </p>
    ${otpBlock(otp, 10)}
    <p style="font-size:12px;color:#6B6B6B;line-height:1.6;margin:0;">
      If you did not create an account with Wellness Clinic, please ignore this email.
    </p>
  `)
  return sendEmail(to, 'Verify Your Email — Wellness Clinic', html)
}

// ── Password Reset OTP ──
const resetOTPEmail = (to, otp) => {
  const html = baseTemplate(`
    <h1 style="font-family:Georgia,serif;font-size:28px;font-weight:400;color:#2D2D2D;margin:0 0 8px;">
      Reset Your <em style="color:#7D9B76;">Password</em>
    </h1>
    <p style="font-size:14px;color:#6B6B6B;line-height:1.7;margin:0 0 4px;">
      We received a request to reset your Wellness Clinic password. Use the OTP below to proceed.
    </p>
    ${otpBlock(otp, 10)}
    <div style="padding:14px 16px;background:#FEF2F2;border:1px solid #FECACA;margin-bottom:20px;">
      <p style="margin:0;font-size:12px;color:#B91C1C;line-height:1.6;">
        ⚠️ If you did not request a password reset, please ignore this email. Your password will not be changed.
      </p>
    </div>
    <p style="font-size:11px;color:#6B6B6B;">
      This OTP expires in <strong>10 minutes</strong> for security reasons.
    </p>
  `)
  return sendEmail(to, 'Password Reset OTP — Wellness Clinic', html)
}

// ── Password Changed Confirmation ──
const passwordChangedEmail = (to, name) => {
  const html = baseTemplate(`
    <div style="text-align:center;margin-bottom:24px;">
      <div style="width:56px;height:56px;background:#7D9B76;display:inline-flex;align-items:center;justify-content:center;margin-bottom:16px;">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path d="M5 12l5 5L19 7" stroke="#FDFAF5" stroke-width="2" stroke-linecap="square"/>
        </svg>
      </div>
    </div>
    <h1 style="font-family:Georgia,serif;font-size:28px;font-weight:400;color:#2D2D2D;margin:0 0 8px;text-align:center;">
      Password <em style="color:#7D9B76;">Changed</em>
    </h1>
    <p style="font-size:14px;color:#6B6B6B;line-height:1.7;margin:0 0 24px;text-align:center;">
      Hi ${name}, your Wellness Clinic password has been successfully changed.
    </p>
    <div style="padding:14px 16px;background:#FEF2F2;border:1px solid #FECACA;margin-bottom:24px;">
      <p style="margin:0;font-size:12px;color:#B91C1C;line-height:1.6;">
        If you did not make this change, please contact us immediately at <strong>+92 300 123 4567</strong>.
      </p>
    </div>
    <div style="text-align:center;">
      <a href="${process.env.FRONTEND_URL}/login" style="display:inline-block;padding:13px 28px;background:#7D9B76;color:#FDFAF5;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;text-decoration:none;">
        Sign In Now
      </a>
    </div>
  `)
  return sendEmail(to, 'Password Changed — Wellness Clinic', html)
}

// ── Appointment Cancellation ──
const cancellationEmail = (to, data) => {
  const html = baseTemplate(`
    <div style="margin-bottom:8px;">
      <div style="display:inline-block;padding:3px 12px;background:#FEF2F2;border:1px solid #FECACA;font-size:9px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#B91C1C;">
        Appointment Cancelled
      </div>
    </div>
    <h1 style="font-family:Georgia,serif;font-size:28px;font-weight:400;color:#2D2D2D;margin:14px 0 8px;">
      Appointment <em style="color:#B91C1C;">Cancelled</em>
    </h1>
    <p style="font-size:14px;color:#6B6B6B;line-height:1.7;margin:0 0 24px;">
      Your appointment has been cancelled. Here's a summary:
    </p>
    <table width="100%" cellpadding="0" cellspacing="0">
      ${infoRow('Service', data.service)}
      ${infoRow('Doctor', data.doctor)}
      ${infoRow('Date', data.date)}
      ${infoRow('Time', data.time)}
    </table>
    <div style="margin:24px 0;">
      <a href="${process.env.FRONTEND_URL}/appointment" style="display:inline-block;padding:13px 28px;background:#7D9B76;color:#FDFAF5;font-size:12px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;text-decoration:none;">
        Book New Appointment
      </a>
    </div>
  `)
  return sendEmail(to, 'Appointment Cancelled — Wellness Clinic', html)
}

// ── Contact Form Received ──
const contactReceivedEmail = (to, data) => {
  const html = baseTemplate(`
    <h1 style="font-family:Georgia,serif;font-size:26px;font-weight:400;color:#2D2D2D;margin:0 0 8px;">
      Message <em style="color:#7D9B76;">Received</em>
    </h1>
    <p style="font-size:14px;color:#6B6B6B;line-height:1.7;margin:0 0 24px;">
      Thank you for contacting Wellness Clinic. We will get back to you within 24 hours.
    </p>
    <table width="100%" cellpadding="0" cellspacing="0">
      ${infoRow('Subject', data.subject)}
      ${infoRow('Message', data.message)}
    </table>
    <div style="margin:24px 0;padding:16px;background:#F5EFE6;border-left:3px solid #7D9B76;">
      <p style="margin:0;font-size:12px;color:#6B6B6B;line-height:1.6;">
        📞 For urgent queries call: <strong>+92 300 123 4567</strong><br/>
        🕐 Office Hours: Mon–Sat, 9am – 6pm
      </p>
    </div>
  `)
  return sendEmail(to, 'We Received Your Message — Wellness Clinic', html)
}

module.exports = {
  sendEmail,
  confirmationEmail,
  verificationEmail,
  resetOTPEmail,
  passwordChangedEmail,
  cancellationEmail,
  contactReceivedEmail,
}