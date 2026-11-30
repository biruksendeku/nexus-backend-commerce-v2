import { route } from "@/lib/api";
import * as passwordController from "@/server/controllers/password";

export const dynamic = "force-dynamic";

export const POST = route(
  (request) => passwordController.forgotPassword(request),
  { limiter: "public" },
);
