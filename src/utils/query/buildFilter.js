import buildSearchQuery from "./buildSearchQuery.js";

export const buildFilter = (query = {}, includeOutOfStock = false) => {
  const { search, name, category, minPrice, maxPrice } = query;
  const filter = {};
  const searchTerm = search || name;

  if (searchTerm && searchTerm.trim() !== "") {
    Object.assign(filter, buildSearchQuery(searchTerm));
  }

  if (category && category.trim() !== "") {
    filter.category = category.trim();
  }

  if (
    (minPrice !== undefined && minPrice !== null && minPrice !== "") ||
    (maxPrice !== undefined && maxPrice !== null && maxPrice !== "")
  ) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== null && minPrice !== "") {
      filter.price.$gte = parseFloat(minPrice);
    }
    if (maxPrice !== undefined && maxPrice !== null && maxPrice !== "") {
      filter.price.$lte = parseFloat(maxPrice);
    }
  }

  // Storefront listings hide sold-out items by default. Admin views pass
  // `includeOutOfStock = true` so inventory can still be managed.
  if (!includeOutOfStock) {
    filter.quantity = { $gt: 0 };
  }

  return filter;
};

export default buildFilter;
