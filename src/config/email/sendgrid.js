import sgMail from "@sendgrid/mail";

const { SENDGRID_API_KEY } = process.env;

if (!SENDGRID_API_KEY) {
  console.warn("SENDGRID_API_KEY is not set. Transactional email will fail.");
}

sgMail.setApiKey(SENDGRID_API_KEY || "");

export default sgMail;
