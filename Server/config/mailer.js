import nodemailer from 'nodemailer';
import { env } from './env.js';

let cachedTransporter = null;

function getTransporter() {
  if (!env.smtp.host) {
    return null;
  }
  if (!cachedTransporter) {
    const config = {
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
    };
    if (env.smtp.user && env.smtp.pass) {
      config.auth = { user: env.smtp.user, pass: env.smtp.pass };
    }
    cachedTransporter = nodemailer.createTransport(config);
  }
  return cachedTransporter;
}

export async function sendMailSafely({ to, subject, html, text }) {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      status: 'not_configured',
      message: 'Email server is not configured. Order confirmation is displayed in-app.',
    };
  }

  try {
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });
    return {
      sent: true,
      status: 'sent',
      messageId: info.messageId,
    };
  } catch (err) {
    return {
      sent: false,
      status: 'failed',
      message: err.message || 'Email delivery failed.',
    };
  }
}
