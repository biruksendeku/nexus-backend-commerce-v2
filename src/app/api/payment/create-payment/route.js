import { route } from "@/lib/api";
import * as paymentController from "@/server/controllers/payment";

export const dynamic = "force-dynamic";

export const POST = route(
  (request) => paymentController.createPayment(request),
  { limiter: "api" },
);
