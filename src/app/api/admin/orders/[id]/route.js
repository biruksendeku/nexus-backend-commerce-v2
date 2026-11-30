import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const GET = route((request, context) =>
  adminController.getOneOrder(request, context),
);

export const PATCH = route((request, context) =>
  adminController.updateOrder(request, context),
);
