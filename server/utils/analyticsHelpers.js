/**
 * Pure helper utilities for Admin Dashboard analytics calculations.
 * Kept separate from Express controllers so they can be unit tested directly.
 */

const VALID_RANGES = ["all", "30d", "90d", "6m", "1y", "custom"];

/**
 * Computes accurate growth metrics without producing misleading percentages:
 * - Zero previous baseline + positive current -> `status: "new_baseline"`, `percentage: null` (never 100%)
 * - Incomplete calendar month with 0 current submissions + positive previous -> `status: "month_in_progress"`, `percentage: null` (never -100%)
 * - Zero in both periods -> `status: "no_activity"`, `percentage: 0`
 * - Positive baseline + comparable current -> `status: "comparable"`, exact integer percentage
 */
const calculateMonthlyGrowth = (
  currentCount,
  previousCount,
  { isIncompleteCurrentPeriod = false, comparisonLabel = "vs prev month" } = {}
) => {
  const current = Number(currentCount) || 0;
  const previous = Number(previousCount) || 0;

  if (previous === 0) {
    if (current > 0) {
      return {
        percentage: null,
        status: "new_baseline",
        isNewBaseline: true,
        hasPreviousData: false,
        currentCount: current,
        previousCount: 0,
        comparisonLabel
      };
    }
    return {
      percentage: 0,
      status: "no_activity",
      isNewBaseline: false,
      hasPreviousData: false,
      currentCount: 0,
      previousCount: 0,
      comparisonLabel
    };
  }

  if (current === 0 && isIncompleteCurrentPeriod) {
    return {
      percentage: null,
      status: "month_in_progress",
      isNewBaseline: false,
      hasPreviousData: true,
      currentCount: 0,
      previousCount: previous,
      comparisonLabel
    };
  }

  const percentage = Math.round(((current - previous) / previous) * 100);
  return {
    percentage,
    status: "comparable",
    isNewBaseline: false,
    hasPreviousData: true,
    currentCount: current,
    previousCount: previous,
    comparisonLabel
  };
};

/**
 * Resolves a preset date range (`30d`, `90d`, `6m`, `1y`, `all`) or explicit
 * `startDate`/`endDate` strings into validated Date bounds.
 */
const resolveAnalyticsDateRange = ({ range = "all", startDate, endDate } = {}, now = new Date()) => {
  const normalizedRange = VALID_RANGES.includes(range) ? range : "all";

  if (startDate || endDate) {
    const parsedStart = startDate ? new Date(startDate) : null;
    const parsedEnd = endDate ? new Date(endDate) : null;

    if (parsedStart && Number.isNaN(parsedStart.getTime())) {
      return { error: "Invalid start date format." };
    }
    if (parsedEnd && Number.isNaN(parsedEnd.getTime())) {
      return { error: "Invalid end date format." };
    }
    if (parsedStart && parsedEnd && parsedStart > parsedEnd) {
      return { error: "Start date cannot be after end date." };
    }

    if (parsedStart) {
      parsedStart.setHours(0, 0, 0, 0);
    }
    if (parsedEnd) {
      parsedEnd.setHours(23, 59, 59, 999);
    }

    return {
      range: "custom",
      startDate: parsedStart,
      endDate: parsedEnd
    };
  }

  if (normalizedRange === "all") {
    return { range: "all", startDate: null, endDate: null };
  }

  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (normalizedRange === "30d") {
    start.setDate(start.getDate() - 29);
  } else if (normalizedRange === "90d") {
    start.setDate(start.getDate() - 89);
  } else if (normalizedRange === "6m") {
    start.setMonth(start.getMonth() - 6);
  } else if (normalizedRange === "1y") {
    start.setFullYear(start.getFullYear() - 1);
  }

  return {
    range: normalizedRange,
    startDate: start,
    endDate: end
  };
};

/**
 * Given a bounded date range `{ startDate, endDate }`, returns the immediately
 * preceding equal-duration period `{ startDate, endDate }` for period-over-period comparison.
 */
const getPreviousPeriodBounds = ({ startDate, endDate } = {}) => {
  if (!startDate || !endDate) return null;
  const durationMs = endDate.getTime() - startDate.getTime() + 1;
  const prevEnd = new Date(startDate.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs + 1);
  return { startDate: prevStart, endDate: prevEnd };
};

/**
 * Builds a MongoDB `createdAt` match object for the resolved date range.
 */
const buildDateMatch = ({ startDate, endDate } = {}) => {
  if (!startDate && !endDate) {
    return {};
  }
  const createdAt = {};
  if (startDate) createdAt.$gte = startDate;
  if (endDate) createdAt.$lte = endDate;
  return { createdAt };
};

module.exports = {
  VALID_RANGES,
  calculateMonthlyGrowth,
  resolveAnalyticsDateRange,
  getPreviousPeriodBounds,
  buildDateMatch
};
