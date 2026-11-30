import { route } from "@/lib/api";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export const GET = route(() => ({
  status: 200,
  body: {
    status: "ok",
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    uptime: process.uptime(),
    timestamp: Date.now(),
  },
}));
