import { route } from "@/lib/api";

export const dynamic = "force-dynamic";

export const GET = route(() => ({
  status: 200,
  body: {
    status: "ok",
    uptime: process.uptime(),
    timestamp: Date.now(),
  },
}));
