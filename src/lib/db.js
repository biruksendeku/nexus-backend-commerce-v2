import mongoose from "mongoose";

/**
 * Next.js hot-reloads modules in development and serverless functions can be
 * reused between invocations, so the connection is cached on `globalThis`.
 */
const globalForMongoose = globalThis;

if (!globalForMongoose.__nexusMongoose) {
  globalForMongoose.__nexusMongoose = { conn: null, promise: null };
}

const cached = globalForMongoose.__nexusMongoose;

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error(
        "MONGODB_URI is not set. Copy .env.example to .env and add your connection string.",
      );
    }

    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10_000,
      })
      .then((instance) => instance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectDB;
