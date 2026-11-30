import { route } from "@/lib/api";
import * as accountController from "@/server/controllers/account";

export const dynamic = "force-dynamic";

export const POST = route(
  (request) => accountController.addPasswordToSocialAccount(request),
  { limiter: "api" },
);
