// @ts-check
// The clock lives here, not in core/ (core never reads the time). Daily challenges use the UTC date.

/** @param {Date} [now] @returns {string} YYYY-MM-DD in UTC */
export const utcDate = (now = new Date()) => now.toISOString().slice(0, 10);

/** Milliseconds until the next UTC midnight (for the countdown; local display only). @param {Date} [now] */
export const msToNextDaily = (now = new Date()) => {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return next - now.getTime();
};

/** @param {number} ms @returns {string} like 5h 12m */
export const countdownText = (ms) => `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
