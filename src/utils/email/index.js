import * as auth from "./authTemplates.js";
import * as orders from "./orderTemplates.js";

export default {
  ...auth,
  ...orders,
};

export * from "./authTemplates.js";
export * from "./orderTemplates.js";
