import stripe from "../../config/payment/stripe.js";
import {
  handleCheckoutCompleted,
  handlePaymentFailed,
  handleRefund,
} from "../../utils/payment/webhookHandlers.js";
import Product from "../../models/product.js";
import Order from "../../models/order.js";
import { requireVerifiedUser } from "../../lib/auth.js";
import { readBody } from "../../lib/http.js";
import {
  validate,
  z,
  mongoIdSchema,
} from "../../lib/validation.js";
import {
  AppError,
  BadRequestError,
  NotFoundError,
} from "../../lib/errors.js";

const createPaymentSchema = z.object({
  items: z
    .array(
      z.object({
        productId: mongoIdSchema,
        quantity: z.coerce.number().int().min(1).max(100),
        variant: z.string().trim().optional(),
      }),
    )
    .min(1, "At least one item is required"),
  shippingAddress: z
    .object({
      street: z.string().trim().min(1).optional(),
      city: z.string().trim().min(1).optional(),
      state: z.string().trim().min(1).optional(),
      zipCode: z
        .string()
        .trim()
        .regex(/^[0-9]{4,10}$/, "Invalid zip code format")
        .optional(),
      country: z.string().trim().min(2).max(60).optional(),
    })
    .optional(),
  couponCode: z.string().trim().optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function createPayment(request) {
  const { user } = await requireVerifiedUser();
  const body = await readBody(request);
  const { items, shippingAddress, notes } = validate(createPaymentSchema, body);

  let subtotal = 0;
  const lineItems = [];
  const orderItems = [];

  for (const item of items) {
    const product = await Product.findById(item.productId).setOptions({
      signal: request.signal,
    });

    if (!product) {
      throw new NotFoundError(`Product ${item.productId}`);
    }

    if (product.status === "out of stock") {
      throw new BadRequestError(`${product.name} is out of stock`);
    }

    if (product.quantity < item.quantity) {
      throw new BadRequestError(
        `Only ${product.quantity} units of ${product.name} available`,
      );
    }

    const itemTotal = product.price * item.quantity;
    subtotal += itemTotal;

    const primaryImage =
      Array.isArray(product.images) && product.images[0]
        ? product.images[0].url || product.images[0]
        : null;

    lineItems.push({
      price_data: {
        currency: "usd",
        product_data: {
          name: product.name,
          ...(primaryImage ? { images: [primaryImage] } : {}),
          metadata: {
            productId: product._id.toString(),
          },
        },
        unit_amount: Math.round(product.price * 100),
      },
      quantity: item.quantity,
    });

    orderItems.push({
      product: product._id,
      name: product.name,
      price: product.price,
      quantity: item.quantity,
      image: primaryImage || "",
    });
  }

  const shippingCost = 0;
  const tax =
    Math.round(subtotal * Number(process.env.TAX_PERCENT || 0)) / 100;
  const total = subtotal + shippingCost + tax;

  const order = new Order({
    user: user._id,
    items: orderItems,
    subtotal,
    shippingCost,
    tax,
    total,
    shippingAddress: shippingAddress || {},
    notes,
    orderStatus: "pending",
    paymentStatus: "pending",
  });

  const appUrl = process.env.BASE_URL || "http://localhost:8000";

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ["card"],
    mode: "payment",
    line_items: lineItems,
    metadata: {
      orderId: order._id.toString(),
      userId: user._id.toString(),
    },
    customer_email: user.email,
    success_url: `${appUrl}/payment/success?orderId=${order._id}`,
    cancel_url: `${appUrl}/payment/cancel?orderId=${order._id}`,
  }, {
    idempotencyKey: `nexus-order-${order._id}`,
  });

  order.stripeSessionId = session.id;
  await order.save();

  return {
    success: true,
    sessionId: session.id,
    url: session.url,
    orderId: order._id,
  };
}

export async function webhook(request) {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    throw new BadRequestError("Missing Stripe signature");
  }

  const rawBody = await request.text();

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error("Webhook signature verification failed:", error.message);
    throw new BadRequestError(`Webhook Error: ${error.message}`);
  }

  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object);
      break;

    case "payment_intent.payment_failed":
      await handlePaymentFailed(event.data.object);
      break;

    case "charge.refunded":
      await handleRefund(event.data.object);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }

  return { received: true };
}

export { AppError };

export default { createPayment, webhook };
