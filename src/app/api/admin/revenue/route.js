import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const GET = route((request) => adminController.getAllRevenue(request), {
  limiter: "api",
});
