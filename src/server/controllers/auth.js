import { cookies, NextResponse } from "next/server";

import User from "../../models/user.js";
import emailService from "../../services/emailService.js";
import { formatName, getFirstName } from "../../utils/string/formatName.js";
import generateHash from "../../utils/math/generateHash.js";
import generateToken from "../../utils/math/generateToken.js";
import comparePassword from "../../utils/math/comparePassword.js";
import tokenExpiration from "../../utils/date/tokenExpiration.js";
import { readBody, wantsJson } from "../../lib/http.js";
import {
  validate,
  z,
  emailSchema,
  passwordSchema,
} from "../../lib/validation.js";
import {
  BadRequestError,
  UnauthorizedError,
} from "../../lib/errors.js";
import {
  createSession,
  startUserSession,
  destroySession,
  clearSessionCookie,
} from "../../lib/auth.js";

const OAUTH_STATE_COOKIE = "nexus.oauth_state";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Name is required")
      .min(2, "Name must be between 2-100 characters")
      .max(100, "Name must be between 2-100 characters"),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().trim().min(1, "Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password mismatch",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().trim().min(1, "Missing credentials"),
});

export async function register(request) {
  const body = await readBody(request);
  const { name, email, password } = validate(registerSchema, body);

  const lowerCaseEmail = email.toLowerCase();
  const existingUser = await User.findOne({ email: lowerCaseEmail });

  if (existingUser) {
    if (existingUser.password) {
      throw new BadRequestError("Email already registered, Login to continue");
    }

    // OAuth account adding a password.
    existingUser.password = await generateHash(
      password,
      process.env.SALT || 10,
    );
    existingUser.authProvider.push("local");
    await existingUser.save();

    const response = wantsJson(request)
      ? NextResponse.json(
          { success: true, message: "Password added, you are now logged in", redirect: "/" },
          { status: 201 },
        )
      : NextResponse.redirect(new URL("/", request.url));

    await startUserSession(response, existingUser._id);
    return response;
  }

  const verificationToken = generateToken(
    Number(process.env.TOKEN_STRING_LENGTH) || 32,
  );
  const verificationDate = tokenExpiration(
    process.env.TOKEN_EXPIRATION_DAY || 1,
  );

  const firstName = getFirstName(name);
  const userName = formatName(name);

  const newUser = new User({
    name: userName,
    email: lowerCaseEmail,
    password: await generateHash(password, process.env.SALT || 10),
    verificationToken,
    verificationDate,
    isVerified: false,
  });

  newUser.authProvider.push("local");
  await newUser.save();

  await emailService.sendVerificationEmail(
    email,
    verificationToken,
    userName || firstName,
  );

  return {
    status: 201,
    body: {
      success: true,
      message:
        "User created successfully, please check your email to verify your account!",
    },
  };
}

export async function login(request) {
  const body = await readBody(request);
  const { email, password } = validate(loginSchema, body);

  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    throw new UnauthorizedError("Email not registered");
  }

  if (!user.password) {
    const lastUsed = user.authProvider[user.authProvider.length - 1];
    throw new BadRequestError(
      `Signup to set password or use your last Auth Provider ${formatName(lastUsed)}`,
    );
  }

  const isValid = await comparePassword(password, user.password);

  if (!isValid) {
    throw new UnauthorizedError("Incorrect email or password");
  }

  const response = wantsJson(request)
    ? NextResponse.json({
        success: true,
        message: "Logged in successfully",
        redirect: "/",
      })
    : NextResponse.redirect(new URL("/", request.url));

  await startUserSession(response, user._id);
  return response;
}

export async function google(request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const callbackUrl =
    process.env.GOOGLE_CALLBACK_URL ||
    `${process.env.BASE_URL || "http://localhost:8000"}/auth/google/callback`;

  if (!clientId) {
    throw new BadRequestError("Google OAuth is not configured");
  }

  const state = generateToken(24);
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    response_type: "code",
    scope: "openid profile email",
    state,
    access_type: "offline",
    prompt: "consent",
  });

  const response = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  );

  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });

  return response;
}

export async function googleCallback(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");

  if (error) {
    throw new UnauthorizedError(`Google authentication failed: ${error}`);
  }

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    throw new UnauthorizedError("Invalid OAuth state");
  }

  const callbackUrl =
    process.env.GOOGLE_CALLBACK_URL ||
    `${process.env.BASE_URL || "http://localhost:8000"}/auth/google/callback`;

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirect_uri: callbackUrl,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenResponse.ok) {
    throw new UnauthorizedError("Google token exchange failed");
  }

  const tokens = await tokenResponse.json();

  const profileResponse = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    },
  );

  if (!profileResponse.ok) {
    throw new UnauthorizedError("Could not load Google profile");
  }

  const profile = await profileResponse.json();
  const email = profile.email?.toLowerCase();

  if (!email) {
    throw new UnauthorizedError("Google account has no email address");
  }

  let user = await User.findOne({ email });

  if (user) {
    if (!user.googleId) {
      user.googleId = profile.sub;
      user.isVerified = true;
      user.verifiedAt = new Date();
      if (!user.authProvider.includes("google")) {
        user.authProvider.push("google");
      }
      await user.save();
    }
  } else {
    user = new User({
      name: profile.name ? formatName(profile.name) : `GoogleUser-${Date.now()}`,
      email,
      googleId: profile.sub,
      avatar: profile.picture || null,
      isVerified: true,
      verifiedAt: new Date(),
    });

    user.authProvider.push("google");
    await user.save();
  }

  const response = NextResponse.redirect(new URL("/", request.url));
  await startUserSession(response, user._id);
  response.cookies.set(OAUTH_STATE_COOKIE, "", { path: "/", maxAge: 0 });

  return response;
}

export async function logout(request) {
  await destroySession();

  const response = wantsJson(request)
    ? NextResponse.json({ success: true, message: "Logged out", redirect: "/login" })
    : NextResponse.redirect(new URL("/login", request.url));

  clearSessionCookie(response);
  return response;
}

export default { register, login, google, googleCallback, logout };
