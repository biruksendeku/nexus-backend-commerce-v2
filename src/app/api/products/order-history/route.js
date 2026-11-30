import { route } from "@/lib/api";
import * as productController from "@/server/controllers/product";

export const dynamic = "force-dynamic";

export const GET = route((request) => productController.orderHistory(request), {
  limiter: "api",
});
