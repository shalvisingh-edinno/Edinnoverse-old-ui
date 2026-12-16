import type { EnvironmentConditions } from '../types';

export interface EnvironmentRates {
  sunDryRate: number;
  rainWetRate: number;
  waterPourRate: number;
  cloudDampen: number;
  cloudMoistureRate: number;
  recoveryRate: number;
  visualLerp: number;
  heatDryRate: number;
  coldSlowRate: number;
}

export const DEFAULT_ENV_RATES: EnvironmentRates = {
  sunDryRate: 4.5,
  rainWetRate: 8,
  waterPourRate: 12,
  cloudDampen: 0.75,
  cloudMoistureRate: 3,
  recoveryRate: 1.2,
  visualLerp: 2.8,
  heatDryRate: 6,
  coldSlowRate: 0.35,
};

export interface EnvironmentInputs {
  sunActive: boolean;
  rainActive: boolean;
  cloudActive: boolean;
  wateringActive: boolean;
  heatActive: boolean;
  coldActive: boolean;
  temperature: number;
  humidity: number;
  speed: number;
  /** Multiplier applied to all drying (cold < 1, heat handled separately) */
  evaporationScale?: number;
}

export function createInitialConditions(moisture = 42): EnvironmentConditions {
  const m = clamp(moisture, 0, 100);
  return {
    moisture: m,
    sunIntensity: 0,
    rainIntensity: 0,
    cloudCover: 0,
    soilWetnessVisual: m / 100,
    temperature: 28,
    humidity: 55,
    crackLevel: moistureToCrack(m),
  };
}

export function moistureToCrack(moisture: number): number {
  if (moisture >= 45) return 0;
  if (moisture >= 30) return lerp(0, 0.35, (45 - moisture) / 15);
  if (moisture >= 18) return lerp(0.35, 0.75, (30 - moisture) / 12);
  return lerp(0.75, 1, (18 - moisture) / 18);
}

export function groundConditionLabel(moisture: number): string {
  if (moisture >= 70) return 'Moist Soil';
  if (moisture >= 50) return 'Healthy Grass';
  if (moisture >= 35) return 'Dry Soil';
  if (moisture >= 22) return 'Very Dry Soil';
  return 'Cracked Ground';
}

/** Football pitch label aligned with the student moisture threshold. */
export function footballGroundConditionLabel(
  moisture: number,
  threshold: number,
  crackLevel = 0,
): string {
  if (crackLevel > 0.6) return 'Cracked — Unsafe';
  const m = Math.round(moisture);
  if (m > threshold + 18) return 'Well Watered';
  if (m >= threshold) return 'Tournament Ready';
  return 'Below Threshold — Dry';
}

export function stepEnvironment(
  prev: EnvironmentConditions,
  inputs: EnvironmentInputs,
  delta: number,
  rates: EnvironmentRates = DEFAULT_ENV_RATES,
): EnvironmentConditions {
  const dt = delta * inputs.speed;
  let moisture = prev.moisture;

  const targetSun = inputs.sunActive ? 1 : 0;
  const targetRain = inputs.rainActive ? 1 : 0;
  const targetCloud = inputs.cloudActive ? 1 : 0;

  const sunIntensity = lerp(prev.sunIntensity, targetSun, 1 - Math.exp(-dt * 1.4));
  const rainIntensity = lerp(prev.rainIntensity, targetRain, 1 - Math.exp(-dt * 2.2));
  const cloudCover = lerp(prev.cloudCover, targetCloud, 1 - Math.exp(-dt * 1.6));

  const tempFactor = clamp((inputs.temperature - 15) / 35, 0.2, 1.4);
  const humidityFactor = clamp(1 - (inputs.humidity - 20) / 80, 0.35, 1.25);

  const evaporationScale = inputs.evaporationScale ?? 1;
  const sunDryFactor = sunIntensity * (1 - cloudCover * rates.cloudDampen);

  // Moisture only changes while a simulation tool (or watering) is active — never drifts on its own.
  if (inputs.sunActive && sunDryFactor > 0.01) {
    moisture -= rates.sunDryRate * sunDryFactor * tempFactor * humidityFactor * evaporationScale * dt;
  }

  if (inputs.heatActive) {
    moisture -= rates.heatDryRate * tempFactor * evaporationScale * dt * 1.6;
  }

  if (inputs.coldActive) {
    moisture += rates.coldSlowRate * dt * 0.15;
  }

  if (inputs.rainActive && rainIntensity > 0.01) {
    moisture += rates.rainWetRate * rainIntensity * dt;
  }

  if (inputs.cloudActive) {
    moisture += rates.cloudMoistureRate * dt;
  }

  if (inputs.wateringActive) {
    moisture += rates.waterPourRate * dt;
  }

  if (
    inputs.sunActive ||
    inputs.rainActive ||
    inputs.cloudActive ||
    inputs.wateringActive ||
    inputs.heatActive ||
    inputs.coldActive
  ) {
    moisture = clamp(moisture, 5, 98);
  }

  const targetWetness = moisture / 100;
  const soilWetnessVisual = lerp(prev.soilWetnessVisual, targetWetness, 1 - Math.exp(-dt * rates.visualLerp));
  const targetCrack = moistureToCrack(moisture);
  const crackLevel = lerp(prev.crackLevel, targetCrack, 1 - Math.exp(-dt * 1.8));

  const temperature = inputs.sunActive
    ? lerp(
        prev.temperature,
        Math.min(42, inputs.temperature + 8),
        1 - Math.exp(-dt * 0.8),
      )
    : inputs.temperature;

  const humidity = inputs.rainActive
    ? lerp(
        prev.humidity,
        Math.min(95, inputs.humidity + 15),
        1 - Math.exp(-dt * 0.6),
      )
    : inputs.humidity;

  return {
    moisture,
    sunIntensity,
    rainIntensity,
    cloudCover,
    soilWetnessVisual,
    temperature,
    humidity,
    crackLevel,
  };
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}
