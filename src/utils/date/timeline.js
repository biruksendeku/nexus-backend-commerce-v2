/**
 * Build dashboard/revenue time boundaries at request time.
 *
 * This used to be a module-level object in the Express app, which was fine for
 * a long-running process that imported it once. Next.js server modules are
 * reused too, but computing this per request keeps dashboards accurate.
 */
export function getTimeline(now = new Date()) {
  // daily
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setHours(0, 0, 0, 0);

  const yesterdayEnd = new Date(yesterday);
  yesterdayEnd.setHours(23, 59, 59, 999);

  // weekly
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const lastWeekStart = new Date(weekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);

  const lastWeekEnd = new Date(weekStart);
  lastWeekEnd.setDate(lastWeekEnd.getDate() - 1);
  lastWeekEnd.setHours(23, 59, 59, 999);

  // monthly
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    0,
    23,
    59,
    59,
    999,
  );

  // yearly
  const yearStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
  const lastYearStart = new Date(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0);
  const lastYearEnd = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);

  return {
    today,
    yesterday,
    yesterdayEnd,
    weekStart,
    lastWeekStart,
    lastWeekEnd,
    monthStart,
    lastMonthStart,
    lastMonthEnd,
    yearStart,
    lastYearStart,
    lastYearEnd,
  };
}

export default getTimeline;
