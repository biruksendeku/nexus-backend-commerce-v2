import User from "../../models/user.js";
import emailService from "../../services/emailService.js";
import extractDeviceInfo from "../../services/extractDeviceInfo.js";
import getLocationFromIP from "../../services/geolocationService.js";
import { formatName, getFirstName } from "../../utils/string/formatName.js";
import generateToken from "../../utils/math/generateToken.js";
import generateHash from "../../utils/math/generateHash.js";
import tokenExpiration from "../../utils/date/tokenExpiration.js";
import { readBody } from "../../lib/http.js";
import {
  validate,
  z,
  emailSchema,
  passwordSchema,
  tokenSchema,
} from "../../lib/validation.js";
import {
  AppError,
  BadRequestError,
  UnauthorizedError,
} from "../../lib/errors.js";

const forgotPasswordSchema = z
  .object({
    email: emailSchema,
    newPassword: passwordSchema,
    confirmNewPassword: z
      .string()
      .trim()
      .min(1, "Password confirmation is required"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Password mismatch",
    path: ["confirmNewPassword"],
  });

const resetTokenSchema = z.object({ token: tokenSchema });

export async function forgotPassword(request) {
  const body = await readBody(request);
  const { email, newPassword } = validate(forgotPasswordSchema, body);

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    throw new UnauthorizedError("Invalid credentials");
  }

  if (!user.isVerified) {
    throw new BadRequestError(
      "Email not verified, please verify email first",
    );
  }

  if (!user.password) {
    let authProvider = user.authProvider[user.authProvider.length - 1];
    authProvider = formatName(authProvider);

    throw new BadRequestError(
      `Signup or use your last Auth Provider ${authProvider}`,
    );
  }

  const resetToken = generateToken(
    Number(process.env.TOKEN_STRING_LENGTH) || 32,
  );
  const resetDate = tokenExpiration(process.env.TOKEN_EXPIRATION_DAY || 1);

  user.resetToken = resetToken;
  user.resetDate = resetDate;
  user.newPassword = await generateHash(
    newPassword,
    process.env.SALT || 10,
  );

  await user.save();

  const firstName = getFirstName(user.name);
  const userName = formatName(firstName);

  const deviceInfo = extractDeviceInfo(request);
  deviceInfo.location = await getLocationFromIP(deviceInfo.ip);

  await emailService.resetApprovalEmail(
    email,
    resetToken,
    deviceInfo,
    userName,
  );

  return {
    status: 201,
    body: {
      success: true,
      message:
        "Reset approval link sent, check your email to approve password reset",
    },
  };
}

export async function getResetToken(request, context) {
  const { token } = validate(resetTokenSchema, context.params);

  const user = await User.findOne({
    resetToken: token,
    resetDate: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError("Invalid or expired verification link", 401);
  }

  if (!user.isVerified) {
    throw new AppError(
      "Unverified users cannot reset password, verify first",
      401,
    );
  }

  const newPassword = user.newPassword;

  if (!newPassword) {
    throw new BadRequestError(
      "No new password found, try setting it again",
    );
  }

  user.password = newPassword;
  user.resetToken = null;
  user.resetDate = null;
  user.newPassword = null;
  await user.save();

  const firstName = getFirstName(user.name);
  const userName = formatName(firstName);

  await emailService.resetSuccessEmail(user.email, userName);

  return {
    success: true,
    message:
      "Password updated successfully, now login with your new password",
  };
}

export default { forgotPassword, getResetToken };
