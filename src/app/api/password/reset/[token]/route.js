import { route } from "@/lib/api";
import * as passwordController from "@/server/controllers/password";

export const dynamic = "force-dynamic";

export const GET = route((request, context) =>
  passwordController.getResetToken(request, context),
);
