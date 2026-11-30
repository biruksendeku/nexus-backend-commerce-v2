import mongoose from "mongoose";

const errorLogSchema = new mongoose.Schema(
  {
    message: {
      type: String,
      required: true,
    },
    stack: String,
    statusCode: Number,
    method: String,
    path: String,
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    body: Object,
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

errorLogSchema.index({ createdAt: -1 });
errorLogSchema.index({ statusCode: 1 });

const ErrorLog =
  mongoose.models.ErrorLog || mongoose.model("ErrorLog", errorLogSchema);

export default ErrorLog;
