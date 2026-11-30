import calculatePercentage from "./calculatePercentage.js";

export const comparison = (current, previous) => ({
  current,
  previous,
  change: calculatePercentage(current, previous),
  isIncrease: calculatePercentage(current, previous) >= 0,
});

export default comparison;
