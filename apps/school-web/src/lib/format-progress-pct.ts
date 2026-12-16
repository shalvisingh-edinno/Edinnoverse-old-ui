/** Clamp LMS progress to 0–100 without rounding away decimals. */
export function clampProgressPct(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/**
 * Format progress for UI — at most 2 digits after the decimal (e.g. 7.9968 → "8").
 * Does not Math.round to a whole number when decimals are meaningful (10.32 → "10.32").
 */
export function formatProgressPct(value: number | null | undefined): string {
  const n = clampProgressPct(value);
  if (Number.isInteger(n)) return String(n);
  // Cap at 2 decimal places; strip trailing zeros (7.90 → "7.9", 8.00 → "8").
  return String(parseFloat(n.toFixed(2)));
}
