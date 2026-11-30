// Thin adapter that sends an email payload through the SendGrid client.
const sgMail = require("../config/email/sendgrid");

const { NOREPLY_EMAIL } = process.env;

/**
 * Delivers a single email using the configured transactional sender.
 * @param {{ to: string, subject: string, body: string }} payload
 */
const emailAdapter = async (payload) => {
  return sgMail.send({
    to: payload.to,
    from: NOREPLY_EMAIL,
    subject: payload.subject,
    html: payload.body,
  });
};

module.exports = emailAdapter;
