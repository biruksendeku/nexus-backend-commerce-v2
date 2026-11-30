import { route } from "@/lib/api";
import * as accountController from "@/server/controllers/account";

export const dynamic = "force-dynamic";

export const DELETE = route(
  (request) => accountController.deleteAccount(request),
  { limiter: "api" },
);
