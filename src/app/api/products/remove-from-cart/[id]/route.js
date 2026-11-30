import { route } from "@/lib/api";
import * as productController from "@/server/controllers/product";

export const dynamic = "force-dynamic";

export const POST = route(
  (request, context) => productController.removeFromCart(request, context),
  { limiter: "api" },
);
