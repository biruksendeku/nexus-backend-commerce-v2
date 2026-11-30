import Order from "../../models/order.js";
import Product from "../../models/product.js";
import { AppError } from "../../lib/errors.js";
import emailService from "../../services/emailService.js";

/**
 * Retry helper for transient DB failures.
 */
const retry = async (
  fn,
  retries = Number(process.env.MAX_RETRIES) || 3,
  delay = Number(process.env.RETRY_DELAY) || 1000,
) => {
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay * (i + 1)));
    }
  }
};

/**
 * Handle completed checkouts: mark the order paid, decrement stock and email
 * the customer. The transaction makes the stock/order updates atomic.
 */
export async function handleCheckoutCompleted(session) {
  const { orderId, userId } = session.metadata;

  const dbSession = await Order.startSession();

  try {
    await dbSession.withTransaction(async () => {
      const order = await Order.findById(orderId).session(dbSession);

      if (!order) {
        throw new AppError(`Order ${orderId} not found`, 404);
      }

      // Idempotency check - prevent double processing.
      if (order.paymentStatus === "paid") {
        console.log(`[INFO] Order ${orderId} already processed - skipping`);
        return;
      }

      await retry(async () => {
        order.paymentStatus = "paid";
        order.paymentIntentId = session.payment_intent;
        order.paidAt = new Date();
        order.orderStatus = "confirmed";
        await order.save({ session: dbSession });
      });

      for (const item of order.items) {
        await retry(async () => {
          const product = await Product.findById(item.product).session(dbSession);

          if (!product) {
            throw new AppError(`Product ${item.product} not found`, 404);
          }

          // Atomic update - only succeeds if enough stock remains.
          const updatedProduct = await Product.findOneAndUpdate(
            {
              _id: item.product,
              quantity: { $gte: item.quantity },
            },
            {
              $inc: {
                quantity: -item.quantity,
                purchaseCount: item.quantity,
              },
              $push: { orderedBy: userId },
            },
            { session: dbSession, new: true },
          );

          if (!updatedProduct) {
            throw new AppError(`Insufficient stock for ${product.name}`, 400);
          }
        });
      }

      await order.populate("user", "email name");
      await emailService.sendOrderConfirmation(order);

      console.log(`[SUCCESS] Order ${orderId} processed successfully`);
    });
  } catch (error) {
    console.error("[CRITICAL] Failed to process checkout:", {
      orderId,
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    });

    throw error;
  } finally {
    await dbSession.endSession();
  }
}

/**
 * Handle failed payments.
 */
export async function handlePaymentFailed(paymentIntent) {
  try {
    const order = await Order.findOne({
      paymentIntentId: paymentIntent.id,
    }).populate("user", "email name");

    if (order) {
      order.paymentStatus = "failed";
      order.lastError = paymentIntent.last_payment_error?.message;
      await order.save();

      await emailService.sendPaymentFailed(order);

      console.log(`[INFO] Payment failed for order ${order._id}`);
    }
  } catch (error) {
    console.error("[ERROR] Handle payment failure error:", {
      paymentIntentId: paymentIntent.id,
      error: error.message,
    });
    throw error;
  }
}

/**
 * Handle refunds. The idempotency check protects against Stripe retrying the
 * same webhook and restoring stock more than once.
 */
export async function handleRefund(charge) {
  try {
    const order = await Order.findOne({
      paymentIntentId: charge.payment_intent,
    }).populate("user", "email name");

    if (order) {
      if (order.paymentStatus === "refunded") {
        console.log(`[INFO] Refund for order ${order._id} already processed - skipping`);
        return;
      }

      order.paymentStatus = "refunded";
      order.orderStatus = "cancelled";
      await order.save();

      const isFullRefund =
        typeof charge.amount === "number" &&
        typeof charge.amount_refunded === "number"
          ? charge.amount_refunded >= charge.amount
          : true;

      if (isFullRefund) {
        for (const item of order.items) {
          await Product.findByIdAndUpdate(item.product, {
            $inc: {
              quantity: item.quantity,
              purchaseCount: -item.quantity,
            },
            $pull: { orderedBy: order.user._id },
          });
        }
      }

      await emailService.sendRefundEmail(order);

      console.log(`[INFO] Refund processed for order ${order._id}`);
    }
  } catch (error) {
    console.error("[ERROR] Handle refund error:", {
      chargeId: charge.id,
      error: error.message,
    });
    throw error;
  }
}

export default {
  handleCheckoutCompleted,
  handlePaymentFailed,
  handleRefund,
};
