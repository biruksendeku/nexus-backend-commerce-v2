import { route } from "@/lib/api";
import * as accountController from "@/server/controllers/account";

export const dynamic = "force-dynamic";

export const GET = route(() => accountController.getProfile(), {
  limiter: "api",
});

export const PATCH = route(
  (request) => accountController.updateProfile(request),
  { limiter: "api" },
);
