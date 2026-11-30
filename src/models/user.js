import mongoose from "mongoose";
import validator from "validator";

const { isEmail } = validator;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name field is required"],
    },
    email: {
      type: String,
      required: [true, "Email field is required"],
      unique: true,
      lowercase: true,
      validate: [isEmail, "Invalid email address"],
    },
    avatar: String,
    password: {
      // Not required - users may sign up with Google only.
      type: String,
      default: null,
    },
    newPassword: {
      type: String,
      default: null,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    userRole: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    getEmail: {
      type: Boolean,
      default: true,
    },
    authProvider: {
      type: [String],
      required: [true, "Auth provider is required"],
      enum: ["google", "local"],
    },
    googleId: String,
    verificationToken: String,
    verificationDate: Date,
    resetToken: String,
    resetDate: Date,
    wishlist: {
      type: Array,
      default: [],
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
