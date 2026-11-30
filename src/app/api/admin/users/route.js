import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const GET = route((request) => adminController.getAllUsers(request), {
  limiter: "api",
});
