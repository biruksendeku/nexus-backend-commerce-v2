import { NextResponse } from "next/server";

import User from "../../models/user.js";
import emailService from "../../services/emailService.js";
import extractDeviceInfo from "../../services/extractDeviceInfo.js";
import getLocationFromIP from "../../services/geolocationService.js";
import { formatName, getFirstName } from "../../utils/string/formatName.js";
import generateHash from "../../utils/math/generateHash.js";
import comparePassword from "../../utils/math/comparePassword.js";
import { requireVerifiedUser, destroySession, clearSessionCookie } from "../../lib/auth.js";
import { readBody } from "../../lib/http.js";
import { validate, z, passwordSchema } from "../../lib/validation.js";
import {
  AppError,
  BadRequestError,
  NotFoundError,
} from "../../lib/errors.js";

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .min(2, "Name must be between 2-100 characters")
    .max(100, "Name must be between 2-100 characters"),
  avatar: z
    .string()
    .trim()
    .url("Avatar must be a valid URL")
    .optional()
    .or(z.literal("")),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().trim().min(1, "Current password is required"),
    newPassword: passwordSchema,
    confirmNewPassword: z.string().trim().min(1, "Confirm password is required"),
  })
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "Password mismatch",
    path: ["confirmNewPassword"],
  });

const addPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().trim().min(1, "Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password mismatch",
    path: ["confirmPassword"],
  });

const deleteAccountSchema = z.object({
  password: z.string().trim().optional(),
});

export async function getProfile() {
  const { user } = await requireVerifiedUser();

  return {
    success: true,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        isVerified: user.isVerified,
        userRole: user.userRole,
        authProvider: user.authProvider,
        verifiedAt: user.verifiedAt,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    },
  };
}

export async function updateProfile(request) {
  const { user } = await requireVerifiedUser();
  const body = await readBody(request);
  const { name, avatar } = validate(updateProfileSchema, body);

  const updateData = { name: formatName(name) };
  if (avatar) updateData.avatar = avatar;

  const updatedUser = await User.findByIdAndUpdate(user._id, updateData, {
    new: true,
    runValidators: true,
  }).select(
    "-password -newPassword -verificationToken -resetToken -resetDate -verificationDate",
  );

  if (!updatedUser) {
    throw new NotFoundError("Updated User");
  }

  return {
    success: true,
    message: "Profile updated successfully",
    data: { user: updatedUser },
  };
}

export async function changePassword(request) {
  const { user } = await requireVerifiedUser();
  const body = await readBody(request);
  const { currentPassword, newPassword } = validate(changePasswordSchema, body);

  const currentUser = await User.findById(user._id);

  if (!currentUser) {
    throw new AppError("Invalid credentials", 401);
  }

  if (!currentUser.authProvider.includes("local")) {
    throw new BadRequestError(
      "This account uses social login only. Add password first.",
    );
  }

  const isPasswordValid = await comparePassword(
    currentPassword,
    currentUser.password,
  );

  if (!isPasswordValid) {
    throw new BadRequestError("Incorrect current password");
  }

  const isPasswordSameAsBefore = await comparePassword(
    newPassword,
    currentUser.password,
  );

  if (isPasswordSameAsBefore) {
    throw new BadRequestError(
      "New password cannot be same as old password",
    );
  }

  currentUser.password = await generateHash(
    newPassword,
    process.env.SALT || 10,
  );
  await currentUser.save();

  const firstName = getFirstName(currentUser.name);
  const userName = formatName(firstName);

  const deviceInfo = extractDeviceInfo(request);
  deviceInfo.location = await getLocationFromIP(deviceInfo.ip);

  await emailService.passwordChangedEmail(
    currentUser.email,
    userName,
    deviceInfo,
  );

  return { success: true, message: "Password changed successfully" };
}

export async function deleteAccount(request) {
  const { user } = await requireVerifiedUser();
  const body = await readBody(request);
  const { password } = validate(deleteAccountSchema, body);

  const currentUser = await User.findById(user._id);

  if (!currentUser) {
    throw new AppError("Invalid credentials", 401);
  }

  if (currentUser.authProvider.includes("local")) {
    if (!password) {
      throw new BadRequestError("Password required to delete account");
    }

    const isPasswordValid = await comparePassword(
      password,
      currentUser.password,
    );

    if (!isPasswordValid) {
      throw new AppError("Invalid credentials", 401);
    }
  }

  const firstName = getFirstName(currentUser.name);
  const userName = formatName(firstName);

  await emailService.accountDeletedEmail(currentUser.email, userName);
  await User.findByIdAndDelete(currentUser._id);
  await destroySession();

  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(response);
  return response;
}

export async function getSettings() {
  const { user } = await requireVerifiedUser();

  return {
    success: true,
    data: {
      settings: {
        email: user.email,
        isVerified: user.isVerified,
        userRole: user.userRole,
        authProvider: user.authProvider,
        verifiedAt: user.verifiedAt,
        hasPassword: user.authProvider.includes("local"),
      },
    },
  };
}

export async function addPasswordToSocialAccount(request) {
  const { user } = await requireVerifiedUser();
  const body = await readBody(request);
  const { password } = validate(addPasswordSchema, body);

  const currentUser = await User.findById(user._id);

  if (!currentUser) {
    throw new AppError("Invalid credentials", 401);
  }

  if (currentUser.authProvider.includes("local")) {
    throw new BadRequestError("Password already set for this account");
  }

  currentUser.password = await generateHash(password, process.env.SALT || 10);
  currentUser.authProvider.push("local");
  await currentUser.save();

  const firstName = getFirstName(currentUser.name);
  const userName = formatName(firstName);

  await emailService.passwordAddedEmail(currentUser.email, userName);

  return {
    success: true,
    message: "Password added successfully. You can now login with email and password.",
  };
}

export async function unsubscribeEmail() {
  const { user } = await requireVerifiedUser();

  const currentUser = await User.findById(user._id);

  if (!currentUser) {
    throw new NotFoundError("User");
  }

  if (!currentUser.getEmail) {
    throw new BadRequestError(
      "You already unsubscribed from marketing email services!",
    );
  }

  currentUser.getEmail = false;
  await currentUser.save();

  return {
    success: true,
    message: "Successfully unsubscribed from email services",
  };
}

export default {
  getProfile,
  updateProfile,
  changePassword,
  deleteAccount,
  getSettings,
  addPasswordToSocialAccount,
  unsubscribeEmail,
};
