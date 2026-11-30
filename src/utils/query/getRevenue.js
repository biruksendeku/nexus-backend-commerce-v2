import Order from "../../models/order.js";

export const getRevenue = async (match, signal) => {
  const [result] = await Order.aggregate([
    { $match: match },
    { $group: { _id: null, total: { $sum: "$total" } } },
  ])
    .option(signal ? { signal } : {})
    .exec();

  return result?.total || 0;
};

export default getRevenue;
