import { route } from "@/lib/api";
import * as accountController from "@/server/controllers/account";

export const dynamic = "force-dynamic";

export const GET = route(() => accountController.getSettings(), {
  limiter: "api",
});
