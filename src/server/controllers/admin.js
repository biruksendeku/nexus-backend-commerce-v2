import User from "../../models/user.js";
import Product from "../../models/product.js";
import Order from "../../models/order.js";
import ErrorLog from "../../models/errorLog.js";
import cloudinary from "../../config/storage/cloudinary.js";
import buildFilter from "../../utils/query/buildFilter.js";
import buildSort from "../../utils/query/buildSort.js";
import calculateTopSellingProducts from "../../utils/query/calculateTopSellingProducts.js";
import getRevenue from "../../utils/query/getRevenue.js";
import comparison from "../../utils/math/compareData.js";
import getTimeline from "../../utils/date/timeline.js";
import { requireAdmin } from "../../lib/auth.js";
import { getSearchParams, readBody } from "../../lib/http.js";
import { validate, z, mongoIdSchema } from "../../lib/validation.js";
import { uploadProductImages, destroyImages } from "../../lib/upload.js";
import {
  BadRequestError,
  NotFoundError,
} from "../../lib/errors.js";

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  sort: z.string().trim().optional(),
  name: z.string().trim().optional(),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  status: z.string().trim().optional(),
});

const idSchema = z.object({ id: mongoIdSchema });

const createProductSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .min(2, "Product name must be between 2-200 characters long")
    .max(200, "Product name must be between 2-200 characters long"),
  price: z.coerce
    .number()
    .min(0, "Price must be a positive number")
    .max(999999.99, "Price must be a positive number"),
  quantity: z.coerce
    .number()
    .int("Quantity must be a positive integer")
    .min(0, "Quantity must be a positive integer"),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(100, "Category cannot exceed 100 characters"),
  deliveryTime: z
    .string()
    .trim()
    .regex(
      /^\d+-\d+\s+(?:days|hours|weeks)$/,
      'Invalid delivery time format (e.g., "2-3 days")',
    )
    .optional()
    .default("3-5 days"),
  productInfo: z
    .string()
    .trim()
    .max(2000, "Product info cannot exceed 2000 characters")
    .min(1, "Product information is required"),
  status: z
    .enum(["in stock", "out of stock", "pre-order"])
    .optional()
    .default("in stock"),
});

const updateProductSchema = z.object({
  name: z.string().trim().optional(),
  price: z.coerce.number().min(0).max(999999.99).optional(),
  quantity: z.coerce.number().int().min(0).optional(),
  category: z.string().trim().optional(),
  deliveryTime: z
    .string()
    .trim()
    .regex(/^\d+-\d+(?:\s+(?:days|hours|weeks))?$/, "Invalid delivery time format")
    .optional(),
  productInfo: z.string().trim().max(2000).optional(),
  status: z.enum(["in stock", "out of stock", "pre-order"]).optional(),
  deleteImages: z.unknown().optional(),
  order: z.unknown().optional(),
});

const updateOrderSchema = z.object({
  orderStatus: z
    .enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"])
    .optional(),
  paymentStatus: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
});

const updateUserSchema = z.object({
  userRole: z.enum(["user", "admin"]).optional(),
  getEmail: z
    .union([z.boolean(), z.enum(["true", "false"])])
    .transform((value) => value === true || value === "true")
    .optional(),
});

function toArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [value];
    } catch {
      return [value];
    }
  }
  return [];
}

async function requireSignal(request) {
  return request.signal;
}

export async function dashboard(request) {
  await requireAdmin();

  const signal = request.signal;
  const timeline = getTimeline();
  const daysAgo = new Date(
    Date.now() - Number(process.env.RECENT_DAY_AGE || 7) * 86400000,
  );

  const [
    products,
    totalCustomers,
    totalProducts,
    inStock,
    outOfStock,
    recentUsers,
    recentOrders,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
  ] = await Promise.all([
    Product.find().lean().setOptions({ signal }),
    User.countDocuments(),
    Product.countDocuments(),
    Product.countDocuments({ status: "in stock" }),
    Product.countDocuments({ status: "out of stock" }),
    User.find({ createdAt: { $gte: daysAgo } })
      .sort({ createdAt: -1 })
      .lean()
      .setOptions({ signal }),
    Order.find({ createdAt: { $gte: daysAgo } })
      .sort({ createdAt: -1 })
      .lean()
      .setOptions({ signal }),
    Order.find({ orderStatus: "pending" })
      .sort({ createdAt: 1 })
      .lean()
      .setOptions({ signal }),
    Order.find({ orderStatus: "delivered" })
      .sort({ createdAt: 1 })
      .lean()
      .setOptions({ signal }),
    Order.find({ orderStatus: "cancelled" })
      .sort({ createdAt: -1 })
      .lean()
      .setOptions({ signal }),
  ]);

  const [
    todayRevenue,
    yesterdayRevenue,
    allTimeRevenue,
    todayOrders,
    yesterdayOrders,
    topSellingData,
  ] = await Promise.all([
    getRevenue(
      { paymentStatus: "paid", createdAt: { $gte: timeline.today } },
      signal,
    ),
    getRevenue(
      {
        paymentStatus: "paid",
        createdAt: { $gte: timeline.yesterday, $lte: timeline.yesterdayEnd },
      },
      signal,
    ),
    getRevenue({ paymentStatus: "paid" }, signal),
    Order.find({
      orderStatus: "delivered",
      createdAt: { $gte: timeline.today },
    })
      .sort({ createdAt: -1 })
      .lean()
      .setOptions({ signal }),
    Order.find({
      orderStatus: "delivered",
      createdAt: { $gte: timeline.yesterday, $lte: timeline.yesterdayEnd },
    })
      .sort({ createdAt: -1 })
      .lean()
      .setOptions({ signal }),
    calculateTopSellingProducts(signal),
  ]);

  return {
    success: true,
    data: {
      orders: {
        recent: recentOrders,
        pending: pendingOrders,
        cancelled: cancelledOrders,
        today: todayOrders,
        yesterday: yesterdayOrders,
        dailyChange: comparison(todayOrders.length, yesterdayOrders.length),
        topSelling: topSellingData,
      },
      revenue: {
        today: todayRevenue,
        yesterday: yesterdayRevenue,
        dailyChange: comparison(todayRevenue, yesterdayRevenue),
        allTime: allTimeRevenue,
      },
      products: {
        products,
        total: totalProducts,
        inStock,
        outOfStock,
      },
      users: {
        total: totalCustomers,
        recent: recentUsers,
      },
    },
  };
}

export async function getAllProducts(request) {
  await requireAdmin();

  const query = validate(listQuerySchema, getSearchParams(request));
  const filter = buildFilter(query, true);
  const sort = buildSort(query.sort);
  const page = query.page;
  const limit = query.limit;

  const [productsList, totalProducts, inStock, outOfStock, popular] =
    await Promise.all([
      Product.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .setOptions({ signal: request.signal }),
      Product.countDocuments(filter),
      Product.countDocuments({ status: "in stock" }),
      Product.countDocuments({ status: "out of stock" }),
      Product.countDocuments({
        purchaseCount: { $gt: Number(process.env.POPULAR_PRODUCTS_SOLD || 10) },
      }),
    ]);

  const totalPages = Math.ceil(totalProducts / limit);

  return {
    success: true,
    data: productsList,
    stats: {
      total: totalProducts,
      inStock,
      outOfStock,
      popular,
    },
    pagination: {
      page,
      limit,
      totalItems: totalProducts,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function getOneProduct(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const product = await Product.findById(id).lean();

  if (!product) throw new NotFoundError("Product");

  return { success: true, data: product };
}

export async function getAllOrders(request) {
  await requireAdmin();

  const query = validate(listQuerySchema, getSearchParams(request));
  const page = query.page;
  const limit = query.limit;
  const sort = buildSort(query.sort);

  const filter = {};
  if (query.status) filter.orderStatus = query.status;

  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email")
      .lean()
      .setOptions({ signal: request.signal }),
    Order.countDocuments(filter),
  ]);

  const matchForAnalytics = filter.orderStatus
    ? { orderStatus: filter.orderStatus }
    : {};

  const timeline = getTimeline();

  const [
    todayOrders,
    yesterdayOrders,
    thisWeekOrders,
    lastWeekOrders,
    thisMonthOrders,
    lastMonthOrders,
    thisYearOrders,
    lastYearOrders,
    allTimeOrders,
  ] = await Promise.all([
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.today },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.yesterday, $lte: timeline.yesterdayEnd },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.weekStart },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.lastWeekStart, $lte: timeline.lastWeekEnd },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.monthStart },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.lastMonthStart, $lte: timeline.lastMonthEnd },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.yearStart },
    }),
    Order.countDocuments({
      ...matchForAnalytics,
      createdAt: { $gte: timeline.lastYearStart, $lte: timeline.lastYearEnd },
    }),
    Order.countDocuments({ ...matchForAnalytics }),
  ]);

  const totalPages = Math.ceil(totalOrders / limit);

  return {
    success: true,
    data: orders,
    analytics: {
      daily: comparison(todayOrders, yesterdayOrders),
      weekly: comparison(thisWeekOrders, lastWeekOrders),
      monthly: comparison(thisMonthOrders, lastMonthOrders),
      yearly: comparison(thisYearOrders, lastYearOrders),
      allTime: allTimeOrders,
    },
    pagination: {
      page,
      limit,
      totalItems: totalOrders,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function getOneOrder(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const order = await Order.findById(id)
    .populate("user", "name email")
    .lean()
    .setOptions({ signal: request.signal });

  if (!order) throw new NotFoundError("Order");

  return { success: true, data: order };
}

export async function updateOrder(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);
  const body = await readBody(request);
  const { orderStatus, paymentStatus } = validate(updateOrderSchema, body);

  if (!orderStatus && !paymentStatus) {
    throw new BadRequestError(
      "At least one field required (orderStatus or paymentStatus)",
    );
  }

  const update = {};
  if (orderStatus) update.orderStatus = orderStatus;
  if (paymentStatus) update.paymentStatus = paymentStatus;

  const order = await Order.findByIdAndUpdate(id, update, {
    new: true,
    runValidators: true,
  })
    .populate("user", "name email")
    .lean();

  if (!order) throw new NotFoundError("Order");

  return { success: true, data: order };
}

export async function getAllRevenue(request) {
  await requireAdmin();

  const signal = request.signal;
  const timeline = getTimeline();

  const [
    todayRevenue,
    yesterdayRevenue,
    thisWeekRevenue,
    lastWeekRevenue,
    thisMonthRevenue,
    lastMonthRevenue,
    thisYearRevenue,
    lastYearRevenue,
    allTimeRevenue,
    todayOrders,
    yesterdayOrders,
    thisWeekOrders,
    thisMonthOrders,
    thisYearOrders,
    allTimeOrders,
    topSellingData,
  ] = await Promise.all([
    getRevenue(
      { paymentStatus: "paid", createdAt: { $gte: timeline.today } },
      signal,
    ),
    getRevenue(
      {
        paymentStatus: "paid",
        createdAt: { $gte: timeline.yesterday, $lte: timeline.yesterdayEnd },
      },
      signal,
    ),
    getRevenue(
      { paymentStatus: "paid", createdAt: { $gte: timeline.weekStart } },
      signal,
    ),
    getRevenue(
      {
        paymentStatus: "paid",
        createdAt: { $gte: timeline.lastWeekStart, $lte: timeline.lastWeekEnd },
      },
      signal,
    ),
    getRevenue(
      { paymentStatus: "paid", createdAt: { $gte: timeline.monthStart } },
      signal,
    ),
    getRevenue(
      {
        paymentStatus: "paid",
        createdAt: { $gte: timeline.lastMonthStart, $lte: timeline.lastMonthEnd },
      },
      signal,
    ),
    getRevenue(
      { paymentStatus: "paid", createdAt: { $gte: timeline.yearStart } },
      signal,
    ),
    getRevenue(
      {
        paymentStatus: "paid",
        createdAt: { $gte: timeline.lastYearStart, $lte: timeline.lastYearEnd },
      },
      signal,
    ),
    getRevenue({ paymentStatus: "paid" }, signal),
    Order.countDocuments({ createdAt: { $gte: timeline.today } }),
    Order.countDocuments({
      createdAt: { $gte: timeline.yesterday, $lte: timeline.yesterdayEnd },
    }),
    Order.countDocuments({ createdAt: { $gte: timeline.weekStart } }),
    Order.countDocuments({ createdAt: { $gte: timeline.monthStart } }),
    Order.countDocuments({ createdAt: { $gte: timeline.yearStart } }),
    Order.countDocuments({}),
    calculateTopSellingProducts(signal),
  ]);

  return {
    success: true,
    data: {
      revenue: {
        daily: comparison(todayRevenue, yesterdayRevenue),
        weekly: comparison(thisWeekRevenue, lastWeekRevenue),
        monthly: comparison(thisMonthRevenue, lastMonthRevenue),
        yearly: comparison(thisYearRevenue, lastYearRevenue),
        allTime: allTimeRevenue,
      },
      orders: {
        today: todayOrders,
        yesterday: yesterdayOrders,
        thisWeek: thisWeekOrders,
        thisMonth: thisMonthOrders,
        thisYear: thisYearOrders,
        allTime: allTimeOrders,
      },
      products: {
        topSelling: topSellingData,
      },
    },
  };
}

export async function createProduct(request) {
  await requireAdmin();

  const body = await readBody(request);
  const data = validate(createProductSchema, body);
  const files = toArray(body.images);

  if (files.length === 0) {
    throw new BadRequestError("At least one product image is required");
  }

  const images = await uploadProductImages(files);

  try {
    const newProduct = await Product.create({
      name: data.name,
      price: data.price,
      quantity: data.quantity,
      images,
      category: data.category,
      productInfo: data.productInfo,
      deliveryTime: data.deliveryTime,
      status: data.status,
    });

    return { status: 201, body: { success: true, data: newProduct } };
  } catch (error) {
    await destroyImages(images.map((image) => image.public_id));
    throw error;
  }
}

export async function updateProduct(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);
  const body = await readBody(request);
  const data = validate(updateProductSchema, body);

  const product = await Product.findById(id);

  if (!product) throw new NotFoundError("Product");

  const files = toArray(body.images);
  const deleteImages = toArray(body.deleteImages);
  const orderIds = toArray(body.order);

  const imagesToKeep = deleteImages.length
    ? product.images.filter((image) => !deleteImages.includes(image.public_id))
    : [...product.images];

  const maxImages = Number(process.env.MAX_IMAGE_LIMIT || 5);

  if (imagesToKeep.length + files.length > maxImages) {
    throw new BadRequestError(`Max ${maxImages} images allowed`);
  }

  if (imagesToKeep.length + files.length < 1) {
    throw new BadRequestError("Product must have at least one image");
  }

  let newlyUploaded = [];

  try {
    if (files.length > 0) {
      newlyUploaded = await uploadProductImages(files);
    }

    product.images = imagesToKeep;
    if (newlyUploaded.length) {
      product.images.push(...newlyUploaded);
    }

    if (data.name !== undefined) product.name = data.name;
    if (data.price !== undefined) product.price = data.price;
    if (data.quantity !== undefined) product.quantity = data.quantity;
    if (data.category !== undefined) product.category = data.category;
    if (data.productInfo !== undefined) product.productInfo = data.productInfo;
    if (data.deliveryTime !== undefined) product.deliveryTime = data.deliveryTime;
    if (data.status !== undefined) product.status = data.status;

    if (orderIds.length) {
      const currentIds = product.images.map((image) => image.public_id);
      const isValidOrder =
        orderIds.length === currentIds.length &&
        orderIds.every((publicId) => currentIds.includes(publicId));

      if (!isValidOrder) {
        throw new BadRequestError(
          "Order array must contain exactly the current image IDs",
        );
      }

      product.images.sort(
        (a, b) =>
          orderIds.indexOf(a.public_id) - orderIds.indexOf(b.public_id),
      );
    }

    await product.save();

    if (deleteImages.length) {
      await destroyImages(deleteImages);
    }

    return {
      success: true,
      message: "Product updated successfully",
      data: { id: product._id },
    };
  } catch (error) {
    if (newlyUploaded.length) {
      await destroyImages(newlyUploaded.map((image) => image.public_id));
    }
    throw error;
  }
}

export async function deleteProduct(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const product = await Product.findById(id);

  if (!product) throw new NotFoundError("Product");

  if (product.images?.length) {
    await Promise.all(
      product.images.map((image) => cloudinary.uploader.destroy(image.public_id)),
    );
  }

  await Product.findByIdAndDelete(id);

  return { success: true, data: null };
}

export async function getAllUsers(request) {
  await requireAdmin();

  const query = validate(listQuerySchema, getSearchParams(request));
  const page = query.page;
  const limit = query.limit;
  const sort = buildSort(query.sort);

  const [users, total] = await Promise.all([
    User.find()
      .select("-password -__v")
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean()
      .setOptions({ signal: request.signal }),
    User.countDocuments(),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    success: true,
    data: users,
    pagination: {
      page,
      limit,
      totalItems: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export async function updateUser(request, context) {
  const { user: adminUser } = await requireAdmin();
  const { id } = validate(idSchema, context.params);
  const body = await readBody(request);
  const { userRole, getEmail } = validate(updateUserSchema, body);

  if (userRole === undefined && getEmail === undefined) {
    throw new BadRequestError("Nothing to update");
  }

  const user = await User.findById(id);

  if (!user) throw new NotFoundError("User");

  if (userRole !== undefined) user.userRole = userRole;
  if (getEmail !== undefined) user.getEmail = getEmail;

  await user.save();

  return {
    success: true,
    message: "User updated",
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        userRole: user.userRole,
        getEmail: user.getEmail,
      },
    },
  };
}

export async function getOneUser(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const user = await User.findById(id)
    .select("-password -__v")
    .lean()
    .setOptions({ signal: request.signal });

  if (!user) throw new NotFoundError("User");

  return { success: true, data: { user } };
}

export async function deleteUser(request, context) {
  const { user: adminUser } = await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const user = await User.findById(id);

  if (!user) throw new NotFoundError("User");

  if (user._id.toString() === adminUser._id.toString()) {
    throw new BadRequestError("Cannot delete your own account from here");
  }

  await User.findByIdAndDelete(id);

  return {
    success: true,
    message: "User deleted",
    data: { user: { id: user._id, email: user.email } },
  };
}

export async function getCriticalErrors(request) {
  await requireAdmin();

  const query = validate(listQuerySchema, getSearchParams(request));
  const page = query.page;
  const limit = query.limit;
  const sort = query.sort === "oldest" ? 1 : -1;
  const skip = (page - 1) * limit;

  const errors = await ErrorLog.find()
    .sort({ createdAt: sort })
    .skip(skip)
    .limit(limit)
    .populate("userId", "name email")
    .select("-__v");

  const total = await ErrorLog.countDocuments();

  return {
    success: true,
    count: errors.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    errors,
  };
}

export async function getErrorDetail(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const error = await ErrorLog.findById(id).populate("userId", "name email");

  if (!error) {
    throw new NotFoundError("Error log");
  }

  return { success: true, error };
}

export async function deleteError(request, context) {
  await requireAdmin();
  const { id } = validate(idSchema, context.params);

  const error = await ErrorLog.findByIdAndDelete(id);

  if (!error) {
    throw new NotFoundError("Error log");
  }

  return { success: true, message: "Error log deleted successfully" };
}

export { requireSignal };

export default {
  dashboard,
  getAllProducts,
  getOneProduct,
  getAllOrders,
  getOneOrder,
  updateOrder,
  getAllRevenue,
  createProduct,
  updateProduct,
  deleteProduct,
  getAllUsers,
  updateUser,
  getOneUser,
  deleteUser,
  getCriticalErrors,
  getErrorDetail,
  deleteError,
};
