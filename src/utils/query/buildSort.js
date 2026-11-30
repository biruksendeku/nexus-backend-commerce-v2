const sortOptions = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  price_high: { price: -1 },
  price_low: { price: 1 },
  name_asc: { name: 1 },
  name_desc: { name: -1 },
};

export const buildSort = (sortBy) => {
  return sortOptions[sortBy] || sortOptions.newest;
};

export default buildSort;
