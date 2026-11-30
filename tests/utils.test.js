import assert from "node:assert/strict";
import test from "node:test";

import comparison from "../src/utils/math/compareData.js";
import getTimeline from "../src/utils/date/timeline.js";
import buildFilter from "../src/utils/query/buildFilter.js";
import {
  formatName,
  getFirstName,
} from "../src/utils/string/formatName.js";

test("formatName normalises spacing and capitalisation", () => {
  assert.equal(formatName("  jOHN   mICHAEL  doe "), "John Michael Doe");
  assert.equal(formatName(""), "");
});

test("getFirstName returns the capitalised first word", () => {
  assert.equal(getFirstName("jane mary doe"), "Jane");
  assert.equal(getFirstName(""), "");
});

test("buildFilter builds a search, category, and price filter", () => {
  const filter = buildFilter({
    search: "  Laptop  ",
    category: "electronics",
    minPrice: "100",
    maxPrice: "900",
  });

  assert.deepEqual(filter.name, { $regex: "Laptop", $options: "i" });
  assert.equal(filter.category, "electronics");
  assert.deepEqual(filter.price, { $gte: 100, $lte: 900 });
  assert.deepEqual(filter.quantity, { $gt: 0 });
});

test("buildFilter ignores empty optional fields", () => {
  const filter = buildFilter({});

  assert.deepEqual(filter, { quantity: { $gt: 0 } });
});

test("comparison reports direction and percentage change", () => {
  const increase = comparison(150, 100);
  assert.equal(increase.current, 150);
  assert.equal(increase.previous, 100);
  assert.equal(increase.change, 50);
  assert.equal(increase.isIncrease, true);

  const noPrevious = comparison(10, 0);
  assert.equal(noPrevious.change, 0);
});

test("getTimeline returns day boundaries for a supplied date", () => {
  const timeline = getTimeline(new Date("2026-11-30T12:00:00.000Z"));

  assert.equal(timeline.today.getHours(), 0);
  assert.equal(timeline.today.getMinutes(), 0);
  assert.ok(timeline.yesterday < timeline.today);
  assert.ok(timeline.yesterdayEnd < timeline.today);
});
