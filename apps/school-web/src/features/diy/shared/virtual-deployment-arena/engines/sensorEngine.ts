import type { SensorReading } from '../types';

/** Soil moisture sensors read HIGH when dry, LOW when wet */
export function createMoistureSensor(
  rawMoisture: number,
  threshold: number,
  probeDeployed: boolean,
): SensorReading {
  const value = probeDeployed ? rawMoisture : 0;
  const analogValue = Math.round((1 - value / 100) * 1023);
  return {
    id: 'soil-moisture',
    label: 'Moisture',
    value,
    analogValue,
    digitalValue: value < threshold ? 1 : 0,
    unit: '%',
  };
}

export function interpolateSensorValue(current: number, target: number, delta: number, rate = 3.5): number {
  const t = 1 - Math.exp(-delta * rate);
  return current + (target - current) * t;
}
