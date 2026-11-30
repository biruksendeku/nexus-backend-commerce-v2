import assert from "node:assert/strict";
import test from "node:test";

import {
  emailSchema,
  mongoIdSchema,
  passwordSchema,
  tokenSchema,
  validate,
  z,
} from "../src/lib/validation.js";
import { getClientIp, getSearchParams, readBody } from "../src/lib/http.js";
import { emailWrapper, button } from "../src/utils/email/base.js";
import generateHash from "../src/utils/math/generateHash.js";
import comparePassword from "../src/utils/math/comparePassword.js";
import generateToken from "../src/utils/math/generateToken.js";
import tokenExpiration from "../src/utils/date/tokenExpiration.js";
import buildFilter from "../src/utils/query/buildFilter.js";
import buildSearchQuery from "../src/utils/query/buildSearchQuery.js";
import buildSort from "../src/utils/query/buildSort.js";
import User from "../src/models/user.js";
import Product from "../src/models/product.js";
import Order from "../src/models/order.js";

test("validation normalizes valid emails", () => {
  assert.equal(validate(emailSchema, "  Buyer@Example.COM "), "buyer@example.com");
  try {
    validate(emailSchema, "not-an-email");
    assert.fail("Expected validation to fail");
  } catch (error) {
    assert.deepEqual(error.errors.general || error.errors, ["Invalid email address"]);
  }
});

test("password validation accepts whitespace while enforcing complexity", () => {
  assert.equal(validate(passwordSchema, " Password1 "), " Password1 ");

  for (const password of ["short1", "Password1".repeat(6)]) {
    try {
      validate(passwordSchema, password);
      assert.fail("Expected validation to fail");
    } catch (error) {
      assert.ok(JSON.stringify(error.errors).includes("8-50 characters"));
    }
  }

  try {
    validate(passwordSchema, "passwordonly");
    assert.fail("Expected validation to fail");
  } catch (error) {
    assert.ok(JSON.stringify(error.errors).includes("letter and one number"));
  }
});

test("Mongo IDs and auth tokens are strictly validated", () => {
  assert.equal(validate(mongoIdSchema, "507f1f77bcf86cd799439011"), "507f1f77bcf86cd799439011");
  try {
    validate(mongoIdSchema, "bad-id");
    assert.fail("Expected validation to fail");
  } catch (error) {
    assert.ok(JSON.stringify(error.errors).includes("Invalid MongoDB id format"));
  }
  assert.equal(validate(tokenSchema, "AbC_123-def"), "AbC_123-def");
  try {
    validate(tokenSchema, "token with spaces");
    assert.fail("Expected validation to fail");
  } catch (error) {
    assert.ok(JSON.stringify(error.errors).includes("invalid characters"));
  }
});

test("validation aggregates field errors", () => {
  const schema = z.object({
    email: emailSchema,
    quantity: z.number().int().positive("Quantity must be positive"),
  });

  try {
    validate(schema, { email: "invalid", quantity: -1 });
    assert.fail("Expected validation to fail");
  } catch (error) {
    assert.equal(error.statusCode, 400);
    assert.deepEqual(error.errors.email, ["Invalid email address"]);
    assert.deepEqual(error.errors.quantity, ["Quantity must be positive"]);
  }
});

test("readBody parses JSON, form, and multipart requests", async () => {
  const jsonRequest = new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "buyer@example.com" }),
  });
  assert.deepEqual(await readBody(jsonRequest), { email: "buyer@example.com" });

  const formRequest = new Request("http://localhost/api/test", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ name: "Buyer", quantity: "2" }),
  });
  assert.deepEqual(await readBody(formRequest), { name: "Buyer", quantity: "2" });

  const form = new FormData();
  form.append("category", "electronics");
  form.append("tags[]", "sale");
  form.append("tags[]", "featured");
  const multipartRequest = new Request("http://localhost/api/test", {
    method: "POST",
    body: form,
  });
  assert.deepEqual(await readBody(multipartRequest), {
    category: "electronics",
    tags: ["sale", "featured"],
  });
});

test("request helpers return search params and trusted client IP", () => {
  const request = new Request("http://localhost/api/products?search=laptop&limit=5", {
    headers: {
      "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      "x-real-ip": "198.51.100.2",
    },
  });

  assert.deepEqual(getSearchParams(request), { search: "laptop", limit: "5" });
  assert.equal(getClientIp(request), "203.0.113.10");
});

test("password hashing and comparison work end to end", async () => {
  const password = "SecurePass1";
  const hash = await generateHash(password, 4);

  assert.notEqual(hash, password);
  assert.equal(await comparePassword(password, hash), true);
  assert.equal(await comparePassword("WrongPass1", hash), false);
  assert.equal(await comparePassword("", hash), false);
});

test("generated tokens and expiration dates are usable", () => {
  const token = generateToken(32);
  assert.match(token, /^[a-f0-9]+$/);
  assert.equal(token.length, 64);

  const before = Date.now();
  const expiresAt = tokenExpiration(1);
  assert.ok(expiresAt >= before + 23 * 60 * 60 * 1000);
  assert.ok(expiresAt <= Date.now() + 24 * 60 * 60 * 1000);
});

test("product filters compose search, category, price, and stock constraints", () => {
  const filter = buildFilter({
    search: "Laptop",
    category: "electronics",
    minPrice: 0,
    maxPrice: 900,
  });

  assert.deepEqual(filter.name, { $regex: "Laptop", $options: "i" });
  assert.equal(filter.category, "electronics");
  assert.deepEqual(filter.price, { $gte: 0, $lte: 900 });
  assert.deepEqual(filter.quantity, { $gt: 0 });

  assert.deepEqual(buildFilter({}, true), {});
});

test("search escapes regex metacharacters", () => {
  assert.deepEqual(buildSearchQuery("laptop (pro)+"), {
    name: {
      $regex: "laptop \\(pro\\)\\+",
      $options: "i",
    },
  });
  assert.deepEqual(buildSearchQuery(""), {});
});

test("sort helper returns known sort mappings and newest fallback", () => {
  assert.deepEqual(buildSort("price_low"), { price: 1 });
  assert.deepEqual(buildSort("unknown"), { createdAt: -1 });
});

test("email wrapper renders safe HTML structure and account unsubscribe link", () => {
  const html = emailWrapper("Verify account", button("https://example.com/verify", "Verify"));

  assert.match(html, /^<!DOCTYPE html>/);
  assert.match(html, /Verify account/);
  assert.match(html, /https:\/\/example\.com\/verify/);
  assert.match(html, /\/account\/unsubscribe/);
});

test("user schema enforces unique email and supported roles", async () => {
  assert.equal(User.schema.path("email").options.unique, true);
  assert.equal(User.schema.path("name").isRequired, true);
  assert.deepEqual(User.schema.path("userRole").enumValues, ["user", "admin"]);

  const user = new User({ name: "Buyer", email: "buyer@example.com", authProvider: ["local"] });
  await user.validate();
});

test("product schema validates inventory and image constraints", async () => {
  process.env.MAX_IMAGE_LIMIT = "5";
  const product = new Product({
    name: "Laptop",
    price: 100,
    quantity: 2,
    images: [{ url: "https://example.com/laptop.jpg", public_id: "laptop" }],
    category: "electronics",
    productInfo: "A product",
    deliveryTime: "3-5 days",
  });

  await product.validate();
  product.quantity = -1;
  await assert.rejects(() => product.validate(), (error) =>
    error.errors.quantity instanceof Error,
  );
});

test("order schema requires customer, items, and Stripe session", async () => {
  const order = new Order({
    user: "507f1f77bcf86cd799439011",
    stripeSessionId: "cs_test_123",
    items: [{
      product: "507f1f77bcf86cd799439012",
      name: "Laptop",
      price: 100,
      quantity: 1,
      image: "https://example.com/laptop.jpg",
    }],
    subtotal: 100,
    total: 115,
  });

  await order.validate();
  const invalid = new Order({});
  await assert.rejects(() => invalid.validate(), (error) =>
    error.errors.stripeSessionId instanceof Error &&
    error.errors.user instanceof Error,
  );
});
