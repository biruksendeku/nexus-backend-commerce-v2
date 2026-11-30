import crypto from "node:crypto";
import { cookies } from "next/headers";

import Session from "../models/session.js";
import User from "../models/user.js";
import { ForbiddenError, UnauthorizedError } from "./errors.js";

export const SESSION_COOKIE = "nexus.sid";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  };
}

/**
 * Create a fresh server-side session for a user.
 */
export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await Session.create({
    token,
    user: userId,
    cart: [],
    expiresAt,
  });

  return { token, expiresAt };
}

/**
 * Create a cart-only session if one does not exist yet.
 */
export async function getOrCreateSession() {
  let session = await getSession();

  if (session) return session;

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  session = await Session.create({
    token,
    user: null,
    cart: [],
    expiresAt,
  });

  return session;
}

export function applySessionCookie(response, token) {
  response.cookies.set(SESSION_COOKIE, token, cookieOptions());
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(SESSION_COOKIE, "", {
    ...cookieOptions(),
    maxAge: 0,
  });
  return response;
}

/**
 * Read the current session document (if any) from the cookie.
 */
export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  if (!token) return null;

  return Session.findOne({
    token,
    expiresAt: { $gt: new Date() },
  });
}

/**
 * Resolve the authenticated user (lean document) for the current request.
 */
export async function getSessionUser() {
  const session = await getSession();

  if (!session?.user) {
    return { session, user: null };
  }

  const user = await User.findById(session.user)
    .select("-password -newPassword -verificationToken -resetToken -resetDate -verificationDate")
    .lean();

  if (!user) {
    return { session: null, user: null };
  }

  return { session, user };
}

export async function requireUser() {
  const context = await getSessionUser();

  if (!context.user) {
    throw new UnauthorizedError("Invalid credentials");
  }

  return context;
}

export async function requireVerifiedUser() {
  const context = await requireUser();

  if (!context.user.isVerified) {
    throw new UnauthorizedError(
      'Please verify your email first, or request a resend at "/api/verify/resend-verification"',
    );
  }

  return context;
}

export async function requireAdmin() {
  const context = await requireVerifiedUser();

  if (context.user.userRole !== "admin") {
    throw new ForbiddenError("Forbidden");
  }

  return context;
}

/**
 * Rotate the session token after a successful login to reduce fixation risk.
 */
export async function startUserSession(response, userId) {
  const existing = await getSession();

  if (existing) {
    existing.user = userId;
    existing.cart = existing.cart || [];
    existing.expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await existing.save();
    applySessionCookie(response, existing.token);
    return existing;
  }

  const { token } = await createSession(userId);
  applySessionCookie(response, token);

  return Session.findOne({ token });
}

export async function destroySession() {
  const session = await getSession();

  if (session) {
    await Session.deleteOne({ _id: session._id });
  }
}
