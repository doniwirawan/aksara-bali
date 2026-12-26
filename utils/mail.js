// Outgoing mail. Uses SMTP_* when set, otherwise the server's own sendmail.
import nodemailer from 'nodemailer'
import { setting } from './db'

export function sendMail(message) {
  const host = setting('SMTP_HOST')
  const port = Number(setting('SMTP_PORT', '465'))
  const transport = nodemailer.createTransport(host
    ? { host, port, secure: port === 465, auth: { user: setting('SMTP_USER'), pass: setting('SMTP_PASSWORD') } }
    : { sendmail: true, path: '/usr/sbin/sendmail' })
  return transport.sendMail({ from: setting('MAIL_FROM', 'Aksara Bali <noreply@aksarabali.org>'), ...message })
}
