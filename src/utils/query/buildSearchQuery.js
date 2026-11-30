import sanitizeInput from "../string/sanitize.js";

export const buildSearchQuery = (name) => {
  if (!name || name.trim() === "") return {};

  const safeName = sanitizeInput(name);

  return {
    name: {
      $regex: safeName.trim(),
      $options: "i",
    },
  };
};

export default buildSearchQuery;
