import emailAdapter from "./emailAdapter.js";
import {
  verificationEmailTemplate,
  resetSuccessTemplate,
  resetApprovalTemplate,
  passwordAddedTemplate,
  accountDeletedTemplate,
  passwordChangedTemplate,
  orderConfirmationTemplate,
  paymentFailedTemplate,
  refundTemplate,
} from "../utils/email/index.js";

const appUrl = () => process.env.BASE_URL || "http://localhost:8000";

export async function sendVerificationEmail(email, token, userName) {
  const verificationUrl = `${appUrl()}/api/verify/email/${token}`;

  await emailAdapter({
    to: email.toLowerCase(),
    subject: "Verify Your Email",
    body: verificationEmailTemplate(verificationUrl, userName),
  });
}

export async function resetSuccessEmail(email, userName) {
  await emailAdapter({
    to: email.toLowerCase(),
    subject: "Password Reset Success",
    body: resetSuccessTemplate(userName),
  });
}

export async function resetApprovalEmail(email, token, deviceInfo, userName) {
  const resetLink = `${appUrl()}/password/reset/${token}`;

  await emailAdapter({
    to: email.toLowerCase(),
    subject: "Password Reset Request",
    body: resetApprovalTemplate(resetLink, deviceInfo, userName),
  });
}

export async function passwordAddedEmail(email, name) {
  await emailAdapter({
    to: email.toLowerCase(),
    subject: "Password Added Successfully",
    body: passwordAddedTemplate(name),
  });
}

export async function accountDeletedEmail(email, name) {
  await emailAdapter({
    to: email.toLowerCase(),
    subject: "Account Deleted",
    body: accountDeletedTemplate(name),
  });
}

export async function passwordChangedEmail(email, userName, deviceInfo) {
  await emailAdapter({
    to: email.toLowerCase(),
    subject: "Password Changed Successfully",
    body: passwordChangedTemplate(userName, deviceInfo),
  });
}

export async function sendOrderConfirmation(order) {
  await emailAdapter({
    to: order.user.email.toLowerCase(),
    subject: `Order Confirmed - #${order._id.toString().slice(-8).toUpperCase()}`,
    body: orderConfirmationTemplate(order),
  });
}

export async function sendPaymentFailed(order) {
  await emailAdapter({
    to: order.user.email.toLowerCase(),
    subject: `Payment Failed - Order #${order._id.toString().slice(-8).toUpperCase()}`,
    body: paymentFailedTemplate(order),
  });
}

export async function sendRefundEmail(order) {
  await emailAdapter({
    to: order.user.email.toLowerCase(),
    subject: `Refund Processed - Order #${order._id.toString().slice(-8).toUpperCase()}`,
    body: refundTemplate(order),
  });
}

const emailServices = {
  sendVerificationEmail,
  resetApprovalEmail,
  resetSuccessEmail,
  passwordAddedEmail,
  accountDeletedEmail,
  passwordChangedEmail,
  sendOrderConfirmation,
  sendPaymentFailed,
  sendRefundEmail,
};

export default emailServices;
