/**
 * Capitalises the first letter of each word and lowercases the rest.
 */
export const formatName = (name) => {
  if (!name || name.trim().length === 0) return "";

  return name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
};

/**
 * Returns only the first word of a name, properly capitalised.
 * e.g. "john michael doe" -> "John"
 */
export const getFirstName = (fullName) => {
  if (!fullName || fullName.trim().length === 0) return "";

  const firstWord = fullName.trim().split(/\s+/)[0];
  return formatName(firstWord);
};

export default { formatName, getFirstName };
