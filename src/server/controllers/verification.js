import { NextResponse } from "next/server";

import User from "../../models/user.js";
import emailService from "../../services/emailService.js";
import generateToken from "../../utils/math/generateToken.js";
import tokenExpiration from "../../utils/date/tokenExpiration.js";
import { formatName, getFirstName } from "../../utils/string/formatName.js";
import { startUserSession } from "../../lib/auth.js";
import { readBody } from "../../lib/http.js";
import { validate, z, emailSchema, tokenSchema } from "../../lib/validation.js";
import {
  AppError,
  BadRequestError,
  UnauthorizedError,
} from "../../lib/errors.js";

const verifyEmailSchema = z.object({ token: tokenSchema });
const resendVerificationSchema = z.object({ email: emailSchema });

export async function verifyEmail(request, context) {
  const { token } = validate(verifyEmailSchema, context.params);

  const user = await User.findOne({
    verificationToken: token,
    verificationDate: { $gt: Date.now() },
  });

  if (!user) {
    throw new AppError(
      'Invalid or expired verification link, request new link on /api/verify/resend-verification',
      401,
    );
  }

  if (user.isVerified) {
    user.verificationToken = null;
    user.verificationDate = null;
    await user.save();
    throw new BadRequestError("Email already verified");
  }

  user.verificationToken = null;
  user.verificationDate = null;
  user.isVerified = true;
  user.verifiedAt = new Date();
  await user.save();

  const response = NextResponse.redirect(new URL("/", request.url));
  await startUserSession(response, user._id);

  return response;
}

export async function resendVerification(request) {
  const body = await readBody(request);
  const { email } = validate(resendVerificationSchema, body);

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    throw new UnauthorizedError("Invalid credentials");
  }

  if (user.isVerified) {
    throw new BadRequestError("Email already verified");
  }

  const verificationToken = generateToken(
    Number(process.env.TOKEN_STRING_LENGTH) || 32,
  );
  const verificationDate = tokenExpiration(
    process.env.TOKEN_EXPIRATION_DAY || 1,
  );

  user.verificationToken = verificationToken;
  user.verificationDate = verificationDate;

  const firstName = getFirstName(user.name);
  const userName = formatName(firstName);

  await user.save();
  await emailService.sendVerificationEmail(
    email,
    verificationToken,
    userName,
  );

  return {
    success: true,
    message: "Verification link sent, check your email to verify",
  };
}

export default { verifyEmail, resendVerification };
