import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const GET = route((request, context) =>
  adminController.getErrorDetail(request, context),
);

export const DELETE = route((request, context) =>
  adminController.deleteError(request, context),
);
