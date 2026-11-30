import Order from "../../models/order.js";

export const calculateTopSellingProducts = async (signal) => {
  return Order.aggregate([
    { $match: { orderStatus: { $in: ["confirmed", "processing", "shipped", "delivered"] } } },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        count: { $sum: "$items.quantity" },
        totalRevenue: {
          $sum: { $multiply: ["$items.price", "$items.quantity"] },
        },
        name: { $first: "$items.name" },
        image: { $first: "$items.image" },
      },
    },
    { $sort: { count: -1 } },
    { $limit: Number(process.env.TOP_SELLING_PRODUCTS || 3) },
    {
      $lookup: {
        from: "products",
        localField: "_id",
        foreignField: "_id",
        as: "productDetails",
      },
    },
    { $unwind: { path: "$productDetails", preserveNullAndEmptyArrays: true } },
  ])
    .option(signal ? { signal } : {})
    .exec();
};

export default calculateTopSellingProducts;
