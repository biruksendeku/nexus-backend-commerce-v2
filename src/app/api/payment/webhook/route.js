import { route } from "@/lib/api";
import * as paymentController from "@/server/controllers/payment";

export const dynamic = "force-dynamic";

// Stripe requires the raw request body for signature verification. The
// controller reads `request.text()` directly and the route helper only
// connects to MongoDB before dispatching.
export const POST = route((request) => paymentController.webhook(request));
