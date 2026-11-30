import { route } from "@/lib/api";
import * as authController from "@/server/controllers/auth";

export const dynamic = "force-dynamic";

export const GET = route((request) => authController.logout(request));
export const POST = route((request) => authController.logout(request));
