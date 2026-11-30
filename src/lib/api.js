import { NextResponse } from "next/server";

import { connectDB } from "./db.js";
import { AppError } from "./errors.js";
import { enforceRateLimit } from "./rateLimit.js";
import ErrorLog from "../models/errorLog.js";

/**
 * Wrap a route handler with:
 *  - MongoDB connection management
 *  - rate limiting
 *  - JSON/Response normalisation
 *  - centralized error handling + critical-error logging
 *
 * Handlers can return a plain object (sent as JSON), or a full Response
 * (useful for redirects / 204 responses).
 */
export function route(handler, options = {}) {
  return async function wrappedRoute(request, context) {
    try {
      await connectDB();

      if (options.limiter) {
        await enforceRateLimit(request, options.limiter);
      }

      // In Next.js 15/16 dynamic route params are async.
      const params = context?.params ? await context.params : {};

      const result = await handler(request, { ...context, params });

      if (result instanceof Response) {
        return result;
      }

      const status = result?.status ?? 200;

      if (status === 204) {
        return new Response(null, { status: 204 });
      }

      const body = result && Object.prototype.hasOwnProperty.call(result, "body")
        ? result.body
        : result;

      return NextResponse.json(body, { status });
    } catch (error) {
      return handleRouteError(error, request);
    }
  };
}

async function handleRouteError(error, request) {
  // Client disconnected - there is nobody left to answer.
  if (error?.name === "AbortError" || request?.signal?.aborted) {
    return new Response(null, { status: 499 });
  }

  // Log only unexpected/server errors, like the Express error handler did.
  if (!error.statusCode || error.statusCode >= 500) {
    console.error("Error message:", error.message);
    console.error("Error stack:", error.stack);

    try {
      await ErrorLog.create({
        message: error.message,
        stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
        statusCode: error.statusCode || 500,
        method: request?.method,
        path: request?.nextUrl?.pathname,
        body: undefined,
      });
    } catch (logError) {
      console.error("Failed to log error:", logError.message);
    }
  }

  if (error?.code === 11000) {
    return NextResponse.json(
      { success: false, message: "Duplicate value error" },
      { status: 409 },
    );
  }

  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        message: error.message,
        ...(error.errors ? { errors: error.errors } : {}),
      },
      { status: error.statusCode },
    );
  }

  // Mongoose schema ValidationError
  if (error?.name === "ValidationError") {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 400 },
    );
  }

  console.error("Error message:", error?.message);
  console.error("Error stack:", error?.stack);

  return NextResponse.json(
    {
      success: false,
      message:
        process.env.NODE_ENV === "development"
          ? error?.message || "Internal server error"
          : "Internal server error",
    },
    { status: 500 },
  );
}

export function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function noContent() {
  return new Response(null, { status: 204 });
}

export function redirect(url, status = 307) {
  return NextResponse.redirect(url, status);
}
