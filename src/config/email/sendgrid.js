// Configure the SendGrid client used for outgoing transactional and marketing emails.
const sgMail = require("@sendgrid/mail");

const { SENDGRID_API_KEY } = process.env;

// The API key is required for all email requests.
sgMail.setApiKey(SENDGRID_API_KEY);

module.exports = sgMail;
