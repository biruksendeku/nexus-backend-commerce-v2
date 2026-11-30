import { route } from "@/lib/api";
import * as productController from "@/server/controllers/product";

export const dynamic = "force-dynamic";

export const PATCH = route(
  (request, context) => productController.updateCart(request, context),
  { limiter: "api" },
);
