const baseUrl = process.env.BASE_URL || "http://localhost:8000";

const productSchema = {
  type: "object",
  properties: {
    _id: { type: "string" },
    name: { type: "string" },
    price: { type: "number" },
    quantity: { type: "integer" },
    images: { type: "array", items: { type: "object" } },
    category: { type: "string" },
    productInfo: { type: "string" },
    deliveryTime: { type: "string" },
    status: { type: "string" },
    purchaseCount: { type: "integer" },
    createdAt: { type: "string", format: "date-time" },
    updatedAt: { type: "string", format: "date-time" },
  },
};

const userSchema = {
  type: "object",
  properties: {
    _id: { type: "string" },
    name: { type: "string" },
    email: { type: "string" },
    avatar: { type: "string" },
    isVerified: { type: "boolean" },
    userRole: { type: "string", enum: ["user", "admin"] },
    authProvider: { type: "array", items: { type: "string" } },
    verifiedAt: { type: "string", format: "date-time" },
    createdAt: { type: "string", format: "date-time" },
  },
};

const orderSchema = {
  type: "object",
  properties: {
    _id: { type: "string" },
    user: { type: "string" },
    items: { type: "array", items: { type: "object" } },
    orderStatus: { type: "string" },
    paymentStatus: { type: "string" },
    subtotal: { type: "number" },
    tax: { type: "number" },
    total: { type: "number" },
    shippingAddress: { type: "object" },
    createdAt: { type: "string", format: "date-time" },
  },
};

const jsonResponse = (description) => ({
  description,
  content: { "application/json": { schema: { type: "object" } } },
});

const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string" },
};

const tokenParam = {
  name: "token",
  in: "path",
  required: true,
  schema: { type: "string" },
};

const pageParams = [
  { name: "page", in: "query", schema: { type: "integer", minimum: 1 } },
  { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100 } },
  { name: "sort", in: "query", schema: { type: "string" } },
];

export const openApiSpec = {
  openapi: "3.0.0",
  info: {
    title: process.env.YOUR_COMPANY_NAME || "Nexus",
    version: "2.0.0",
    description:
      "Next.js App Router API for the Nexus e-commerce platform. Session authentication uses the `nexus.sid` HTTP-only cookie.",
  },
  servers: [{ url: baseUrl, description: "Application server" }],
  tags: [
    { name: "Health" },
    { name: "Auth" },
    { name: "Account" },
    { name: "Verification" },
    { name: "Password" },
    { name: "Products" },
    { name: "Payment" },
    { name: "Admin" },
  ],
  components: {
    securitySchemes: {
      cookieAuth: { type: "apiKey", in: "cookie", name: "nexus.sid" },
    },
    schemas: {
      Product: productSchema,
      User: userSchema,
      Order: orderSchema,
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Check API health",
        responses: { 200: jsonResponse("API is running") },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password", "confirmPassword"],
                properties: {
                  name: { type: "string" },
                  email: { type: "string", format: "email" },
                  password: { type: "string", format: "password" },
                  confirmPassword: { type: "string", format: "password" },
                },
              },
            },
          },
        },
        responses: {
          201: jsonResponse("User created"),
          400: jsonResponse("Validation error"),
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login with email and password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email" },
                  password: { type: "string", format: "password" },
                },
              },
            },
          },
        },
        responses: {
          200: jsonResponse("Logged in"),
          302: { description: "Redirects to / when the client is a browser form" },
          401: jsonResponse("Invalid credentials"),
        },
      },
    },
    "/api/auth/google": {
      get: {
        tags: ["Auth"],
        summary: "Start Google OAuth",
        responses: { 302: { description: "Redirects to Google" } },
      },
    },
    "/api/auth/google/callback": {
      get: {
        tags: ["Auth"],
        summary: "Google OAuth callback",
        responses: { 302: { description: "Redirects to / on success" } },
      },
    },
    "/api/auth/logout": {
      get: {
        tags: ["Auth"],
        summary: "Log out",
        security: [{ cookieAuth: [] }],
        responses: { 302: { description: "Redirects to /login" } },
      },
    },
    "/api/account/profile": {
      get: {
        tags: ["Account"],
        summary: "Get current profile",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Profile"), 401: jsonResponse("Not authenticated") },
      },
      patch: {
        tags: ["Account"],
        summary: "Update profile",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Profile updated") },
      },
    },
    "/api/account/change-password": {
      patch: {
        tags: ["Account"],
        summary: "Change password",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Password changed") },
      },
    },
    "/api/account/add-password": {
      post: {
        tags: ["Account"],
        summary: "Add a password to a social-only account",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Password added") },
      },
    },
    "/api/account/settings": {
      get: {
        tags: ["Account"],
        summary: "Get account settings",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Settings") },
      },
    },
    "/api/account/delete": {
      delete: {
        tags: ["Account"],
        summary: "Delete account",
        security: [{ cookieAuth: [] }],
        responses: { 204: { description: "Deleted" } },
      },
    },
    "/api/account/unsubscribe": {
      get: {
        tags: ["Account"],
        summary: "Unsubscribe from marketing email",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Unsubscribed") },
      },
    },
    "/api/verify/email/{token}": {
      get: {
        tags: ["Verification"],
        summary: "Verify email",
        parameters: [tokenParam],
        responses: { 302: { description: "Redirects to / on success" } },
      },
    },
    "/api/verify/resend-verification": {
      post: {
        tags: ["Verification"],
        summary: "Resend verification email",
        responses: { 200: jsonResponse("Sent") },
      },
    },
    "/api/password/forgot-password": {
      post: {
        tags: ["Password"],
        summary: "Request a password reset link",
        responses: { 201: jsonResponse("Reset link sent") },
      },
    },
    "/api/password/reset/{token}": {
      get: {
        tags: ["Password"],
        summary: "Apply a password reset",
        parameters: [tokenParam],
        responses: { 200: jsonResponse("Password updated") },
      },
    },
    "/api/products": {
      get: {
        tags: ["Products"],
        summary: "List products",
        security: [{ cookieAuth: [] }],
        parameters: pageParams,
        responses: { 200: jsonResponse("Products") },
      },
    },
    "/api/products/cart": {
      get: {
        tags: ["Products"],
        summary: "Get the session cart",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Cart"), 204: { description: "Empty cart" } },
      },
    },
    "/api/products/add-to-cart/{id}": {
      post: {
        tags: ["Products"],
        summary: "Add a product to the cart",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 201: jsonResponse("Added"), 404: jsonResponse("Not found") },
      },
    },
    "/api/products/update-cart/{id}": {
      patch: {
        tags: ["Products"],
        summary: "Update a cart line",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Updated"), 204: { description: "Removed" } },
      },
    },
    "/api/products/remove-from-cart/{id}": {
      post: {
        tags: ["Products"],
        summary: "Remove a cart line",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Removed") },
      },
    },
    "/api/products/order-history": {
      get: {
        tags: ["Products"],
        summary: "List the current user's orders",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Orders"), 204: { description: "No orders" } },
      },
    },
    "/api/products/order-history/{id}": {
      get: {
        tags: ["Products"],
        summary: "Get one order",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Order"), 404: jsonResponse("Not found") },
      },
    },
    "/api/products/add-to-wishlist/{id}": {
      post: {
        tags: ["Products"],
        summary: "Add a product to the wishlist",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 201: jsonResponse("Added") },
      },
    },
    "/api/payment/create-payment": {
      post: {
        tags: ["Payment"],
        summary: "Create a Stripe checkout session",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Stripe session"), 400: jsonResponse("Cart error") },
      },
    },
    "/api/payment/webhook": {
      post: {
        tags: ["Payment"],
        summary: "Stripe webhook",
        responses: { 200: jsonResponse("Received") },
      },
    },
    "/api/admin/dashboard": {
      get: {
        tags: ["Admin"],
        summary: "Dashboard metrics",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Dashboard") },
      },
    },
    "/api/admin/products": {
      get: {
        tags: ["Admin"],
        summary: "List all products with stats",
        security: [{ cookieAuth: [] }],
        parameters: pageParams,
        responses: { 200: jsonResponse("Products") },
      },
    },
    "/api/admin/products/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Get one product",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Product") },
      },
      patch: {
        tags: ["Admin"],
        summary: "Update a product",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Updated") },
      },
      delete: {
        tags: ["Admin"],
        summary: "Delete a product",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Deleted") },
      },
    },
    "/api/admin/create": {
      post: {
        tags: ["Admin"],
        summary: "Create a product (multipart/form-data)",
        security: [{ cookieAuth: [] }],
        responses: { 201: jsonResponse("Created") },
      },
    },
    "/api/admin/orders": {
      get: {
        tags: ["Admin"],
        summary: "List orders with analytics",
        security: [{ cookieAuth: [] }],
        parameters: pageParams,
        responses: { 200: jsonResponse("Orders") },
      },
    },
    "/api/admin/orders/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Get one order",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Order") },
      },
      patch: {
        tags: ["Admin"],
        summary: "Update order status",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Updated") },
      },
    },
    "/api/admin/revenue": {
      get: {
        tags: ["Admin"],
        summary: "Revenue analytics",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Revenue") },
      },
    },
    "/api/admin/users": {
      get: {
        tags: ["Admin"],
        summary: "List users",
        security: [{ cookieAuth: [] }],
        parameters: pageParams,
        responses: { 200: jsonResponse("Users") },
      },
    },
    "/api/admin/users/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Get one user",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("User") },
      },
      patch: {
        tags: ["Admin"],
        summary: "Update user role or email preference",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Updated") },
      },
      delete: {
        tags: ["Admin"],
        summary: "Delete a user",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Deleted") },
      },
    },
    "/api/admin/errors": {
      get: {
        tags: ["Admin"],
        summary: "List critical error logs",
        security: [{ cookieAuth: [] }],
        responses: { 200: jsonResponse("Errors") },
      },
    },
    "/api/admin/errors/{id}": {
      get: {
        tags: ["Admin"],
        summary: "Get one error log",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Error") },
      },
      delete: {
        tags: ["Admin"],
        summary: "Delete an error log",
        security: [{ cookieAuth: [] }],
        parameters: [idParam],
        responses: { 200: jsonResponse("Deleted") },
      },
    },
  },
};

export default openApiSpec;
