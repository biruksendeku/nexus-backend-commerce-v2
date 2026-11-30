import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const POST = route((request) => adminController.createProduct(request), {
  limiter: "api",
});
