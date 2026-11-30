import mongoose from "mongoose";

/**
 * Server-side session store.
 *
 * The Express app used express-session + connect-mongo. Next.js route handlers
 * do not run a global middleware stack, so the session is modelled explicitly:
 * a random opaque token is stored in an HTTP-only cookie and the matching
 * document (including the cart) lives in MongoDB.
 */
const sessionSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    cart: {
      type: Array,
      default: [],
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // Mongo TTL index
    },
  },
  { timestamps: true },
);

sessionSchema.index({ user: 1 });

const Session = mongoose.models.Session || mongoose.model("Session", sessionSchema);

export default Session;
