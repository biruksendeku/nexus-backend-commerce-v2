import { route } from "@/lib/api";
import * as verificationController from "@/server/controllers/verification";

export const dynamic = "force-dynamic";

export const GET = route((request, context) =>
  verificationController.verifyEmail(request, context),
);
