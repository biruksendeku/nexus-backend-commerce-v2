import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product-Name field is required"],
    },
    price: {
      type: Number,
      required: [true, "Product-Price is required"],
      min: [0, "Product price cannot be negative"],
    },
    quantity: {
      type: Number,
      required: [true, "Product-Quantity is required"],
      min: [0, "Product quantity cannot be negative"],
    },
    purchaseCount: {
      type: Number,
      default: 0,
    },
    images: {
      type: Array,
      required: [true, "Product-Image is required"],
      validate: {
        validator: (arr) =>
          arr.length > 0 &&
          arr.length <= (parseInt(process.env.MAX_IMAGE_LIMIT, 10) || 5),
        message: () =>
          `A product must have between 1 and ${parseInt(process.env.MAX_IMAGE_LIMIT, 10) || 5} images.`,
      },
    },
    category: {
      type: String,
      lowercase: true,
      required: [true, "Product category is required"],
      enum: [
        "clothing",
        "electronics",
        "books",
        "home",
        "sports",
        "beauty",
        "toys",
        "other",
      ],
    },
    productInfo: {
      type: String,
      required: [true, "Product information is required"],
    },
    deliveryTime: {
      type: String,
      required: [true, "Product delivery-time is required"],
    },
    status: {
      type: String,
      required: [true, "Product current status is required"],
      enum: ["in stock", "out of stock", "pre-order"],
      default: "in stock",
    },
    orderedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  { timestamps: true },
);

// Indexing for search functionality
productSchema.index({ name: "text", category: "text" });

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;
