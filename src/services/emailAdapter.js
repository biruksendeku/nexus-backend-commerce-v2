import sgMail from "../config/email/sendgrid.js";

const { NOREPLY_EMAIL } = process.env;

/**
 * Delivers a single email using the configured transactional sender.
 */
const emailAdapter = async (payload) => {
  return sgMail.send({
    to: payload.to,
    from: NOREPLY_EMAIL,
    subject: payload.subject,
    html: payload.body,
  });
};

export default emailAdapter;
