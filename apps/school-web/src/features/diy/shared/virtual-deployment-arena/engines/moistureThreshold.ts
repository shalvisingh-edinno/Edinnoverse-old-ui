/** Rounded moisture reading used in Arduino trace and threshold checks. */
export function roundedMoisture(moisture: number): number {
  return Math.round(moisture);
}

/**
 * Opening pitch moisture so the match starts safe: LED off, players on.
 * Class 7: moisture % equals THRESHOLD.
 * Class 6 analog: moisture % such that analogRead ≤ THRESHOLD.
 */
export function startingMoistureAtThreshold(
  threshold: number,
  options?: { analogAboveThreshold?: boolean; fallbackMoisture?: number },
): number {
  if (options?.analogAboveThreshold) {
    const analogT = roundedMoisture(threshold);
    if (analogT > 100) {
      return Math.min(98, Math.max(5, Math.ceil(100 * (1 - analogT / 1023))));
    }
    return roundedMoisture(options.fallbackMoisture ?? 42);
  }
  return roundedMoisture(threshold);
}

/** Single view of sensor reading vs block-program THRESHOLD (same scale, same integer). */
export interface MoistureThresholdState {
  moistureVal: number;
  threshold: number;
  /** moistureVal equals THRESHOLD from Part B */
  matched: boolean;
  below: boolean;
  above: boolean;
}

export function resolveMoistureThresholdState(
  moisture: number,
  threshold: number,
): MoistureThresholdState {
  const moistureVal = roundedMoisture(moisture);
  const thresholdVal = roundedMoisture(threshold);
  const matched = moistureVal === thresholdVal;
  return {
    moistureVal,
    threshold: thresholdVal,
    matched,
    below: moistureVal < thresholdVal,
    above: moistureVal > thresholdVal,
  };
}

/** LED ON / dry branch when moistureVal < THRESHOLD (IF_DRY). */
export function isMoistureAtThreshold(moisture: number, threshold: number): boolean {
  return resolveMoistureThresholdState(moisture, threshold).below;
}

/** Pitch alert when moistureVal is below THRESHOLD. */
export function isMoistureBelowThreshold(moisture: number, threshold: number): boolean {
  return resolveMoistureThresholdState(moisture, threshold).below;
}

export function thresholdMatchTraceLine(moisture: number, threshold: number): string {
  const state = resolveMoistureThresholdState(moisture, threshold);
  if (state.matched) {
    return `moistureVal (${state.moistureVal}) matches THRESHOLD (${state.threshold})`;
  }
  return `if (moistureVal < THRESHOLD) → ${state.below ? 'TRUE' : 'FALSE'}`;
}

/** @deprecated Use resolveMoistureThresholdState */
export function isLedDryBranch(moisture: number, threshold: number): boolean {
  return resolveMoistureThresholdState(moisture, threshold).below;
}

/** @deprecated Use resolveMoistureThresholdState */
export function isSoilDryAlert(moisture: number, threshold: number): boolean {
  return resolveMoistureThresholdState(moisture, threshold).below;
}

/** @deprecated Use thresholdMatchTraceLine */
export function dryConditionTraceLine(moisture: number, threshold: number): string {
  return thresholdMatchTraceLine(moisture, threshold);
}
