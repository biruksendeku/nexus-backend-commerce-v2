import { route } from "@/lib/api";
import * as authController from "@/server/controllers/auth";

export const dynamic = "force-dynamic";

export const POST = route((request) => authController.login(request), {
  limiter: "auth",
});
