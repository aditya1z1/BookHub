import nodemailer from 'nodemailer'

function createTransport() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASSWORD) return null
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
  })
}

export async function sendPasswordReset(email, resetUrl) {
  const transport = createTransport()
  if (!transport) {
    if (process.env.NODE_ENV === 'production') throw new Error('Password reset email is not configured.')
    return false
  }
  await transport.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Reset your BookHub password',
    text: `Use this link to reset your BookHub password. It expires in 30 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
  })
  return true
}
