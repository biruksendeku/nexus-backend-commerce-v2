import User from "../../models/user.js";
import Product from "../../models/product.js";
import Order from "../../models/order.js";
import buildSearchQuery from "../../utils/query/buildSearchQuery.js";
import buildSort from "../../utils/query/buildSort.js";
import buildFilter from "../../utils/query/buildFilter.js";
import { requireVerifiedUser } from "../../lib/auth.js";
import { getSearchParams, readBody } from "../../lib/http.js";
import {
  validate,
  z,
  mongoIdSchema,
} from "../../lib/validation.js";
import { BadRequestError, NotFoundError } from "../../lib/errors.js";

const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  sort: z
    .enum(["newest", "oldest", "price_high", "price_low", "price_asc", "price_desc", "name_asc", "name_desc"])
    .optional(),
  name: z.string().trim().optional(),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

const quantitySchema = z.object({
  quantity: z.coerce
    .number()
    .int("Quantity must be a positive integer")
    .min(1, "Quantity must be a positive integer")
    .max(999, "Quantity must be a positive integer"),
});

const idSchema = z.object({ id: mongoIdSchema });

export async function products(request) {
  await requireVerifiedUser();

  const query = validate(listQuerySchema, getSearchParams(request));
  const filter = buildFilter(query);
  const sort = buildSort(query.sort);

  const pageNum = query.page;
  const limitNum = query.limit;

  const [productsList, totalCount] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .select("-__v")
      .lean()
      .setOptions({ signal: request.signal }),
    Product.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalCount / limitNum);

  return {
    success: true,
    data: productsList,
    pagination: {
      page: pageNum,
      limit: limitNum,
      totalItems: totalCount,
      totalPages,
      hasNextPage: pageNum < totalPages,
      hasPrevPage: pageNum > 1,
    },
  };
}

export async function addToCart(request, context) {
  const { session } = await requireVerifiedUser();
  const { id } = validate(idSchema, context.params);
  const { quantity = 1 } = validate(quantitySchema.partial().default({}), await readBody(request));

  const product = await Product.findById(id);

  if (!product) {
    throw new NotFoundError("Product");
  }

  if (product.quantity <= 0) {
    throw new BadRequestError("Product out of stock");
  }

  session.cart = session.cart || [];

  const existingProduct = session.cart.find(
    (item) => String(item.id) === id,
  );

  const requestedQuantity = quantity || 1;

  if (existingProduct) {
    if (existingProduct.quantity + requestedQuantity > product.quantity) {
      throw new BadRequestError("Product out of stock");
    }

    existingProduct.quantity += requestedQuantity;
  } else {
    session.cart.push({
      id: String(product._id),
      name: product.name,
      price: product.price,
      quantity: requestedQuantity,
      imageUrl:
        product.images && product.images[0]
          ? product.images[0].url || product.images[0]
          : "/images/default-product-image.jpg",
    });
  }

  session.markModified("cart");
  await session.save();

  return {
    status: 201,
    body: {
      success: true,
      message: "Item added to cart",
      cartCount: session.cart.reduce(
        (total, item) => total + item.quantity,
        0,
      ),
    },
  };
}

export async function cart() {
  const { session } = await requireVerifiedUser();
  const cartItems = session.cart || [];

  if (!cartItems || cartItems.length === 0) {
    return { status: 204 };
  }

  const total = cartItems.reduce(
    (sum, product) => sum + product.price * product.quantity,
    0,
  );

  return {
    success: true,
    cart: cartItems,
    total,
    message: "Your cart",
  };
}

export async function updateCart(request, context) {
  const { session } = await requireVerifiedUser();
  const { id } = validate(idSchema, context.params);
  const { quantity } = validate(quantitySchema, await readBody(request));

  const product = await Product.findById(id);

  if (!product) {
    throw new NotFoundError("Product");
  }

  session.cart = session.cart || [];

  const productIndex = session.cart.findIndex(
    (item) => String(item.id) === id,
  );

  if (productIndex === -1) {
    return { status: 204 };
  }

  if (quantity <= 0) {
    session.cart.splice(productIndex, 1);
    session.markModified("cart");
    await session.save();
    return { status: 204 };
  }

  if (quantity > product.quantity) {
    throw new BadRequestError(`Only ${product.quantity} available in stock`);
  }

  session.cart[productIndex].quantity = quantity;
  session.markModified("cart");
  await session.save();

  return { success: true, message: "Cart updated successfully" };
}

export async function removeFromCart(request, context) {
  const { session } = await requireVerifiedUser();
  const { id } = validate(idSchema, context.params);

  const product = await Product.findById(id);

  if (!product) {
    throw new NotFoundError("Product");
  }

  if (session.cart) {
    session.cart = session.cart.filter(
      (item) => String(item.id) !== id,
    );
    session.markModified("cart");
    await session.save();

    return { success: true, message: "Item removed from cart" };
  }

  session.cart = [];
  session.markModified("cart");
  await session.save();

  return { success: true, message: "Looks like your cart is empty" };
}

export async function orderHistory(request) {
  const { user } = await requireVerifiedUser();

  const orders = await Order.find({ user: user._id })
    .populate("user", "name email")
    .populate("items.product", "name price")
    .sort({ createdAt: -1 })
    .setOptions({ signal: request.signal })
    .exec();

  if (orders.length === 0) {
    return { status: 204 };
  }

  return {
    success: true,
    message: "Your journey with us",
    orders,
    user,
  };
}

export async function singleOrderHistory(request, context) {
  const { user } = await requireVerifiedUser();
  const { id } = validate(idSchema, context.params);

  const order = await Order.findOne({
    _id: id,
    user: user._id,
  })
    .populate("items.product", "name images price category")
    .setOptions({ signal: request.signal })
    .exec();

  if (!order) {
    throw new NotFoundError("Order");
  }

  return {
    success: true,
    order,
    message: "Your order details",
  };
}

export async function addToWishlist(request, context) {
  const { user } = await requireVerifiedUser();
  const { id } = validate(idSchema, context.params);

  const product = await Product.findById(id);

  if (!product) {
    throw new NotFoundError("Product");
  }

  const updatedUser = await User.findByIdAndUpdate(
    user._id,
    { $addToSet: { wishlist: product._id } },
    { new: true },
  );

  return {
    status: 201,
    body: {
      success: true,
      product,
      wishlist: updatedUser?.wishlist || [],
      message: "Product added to wishlist",
    },
  };
}

export { buildSearchQuery };

export default {
  products,
  addToCart,
  cart,
  updateCart,
  removeFromCart,
  orderHistory,
  singleOrderHistory,
  addToWishlist,
};
