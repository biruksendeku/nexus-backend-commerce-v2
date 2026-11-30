import sanitizeInput from "../string/sanitize.js";

export const buildSearchQuery = (name) => {
  if (!name || name.trim() === "") return {};

  const safeName = sanitizeInput(name);
  const escapedName = safeName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  return {
    name: {
      $regex: escapedName.trim(),
      $options: "i",
    },
  };
};

export default buildSearchQuery;
