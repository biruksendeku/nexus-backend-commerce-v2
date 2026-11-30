import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const GET = route((request) => adminController.getAllProducts(request), {
  limiter: "api",
});
