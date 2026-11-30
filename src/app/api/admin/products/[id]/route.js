import { route } from "@/lib/api";
import * as adminController from "@/server/controllers/admin";

export const dynamic = "force-dynamic";

export const GET = route((request, context) =>
  adminController.getOneProduct(request, context),
);

export const PATCH = route((request, context) =>
  adminController.updateProduct(request, context),
);

export const DELETE = route((request, context) =>
  adminController.deleteProduct(request, context),
);
