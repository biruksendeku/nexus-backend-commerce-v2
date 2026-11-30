import { route } from "@/lib/api";
import * as verificationController from "@/server/controllers/verification";

export const dynamic = "force-dynamic";

export const POST = route(
  (request) => verificationController.resendVerification(request),
  { limiter: "public" },
);
