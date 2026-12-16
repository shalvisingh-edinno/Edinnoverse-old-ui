import {
  clearFireResponseLabProgress,
  FIRE_ASSEMBLY_SESSION_KEY,
  readFireLocalStage,
  writeFireLocalStage,
} from './projects/fire-response-robot/labProgress';
import {
  clearFoodDeliveryLabProgress,
  FOOD_DELIVERY_ASSEMBLY_SESSION_KEY,
  readFoodDeliveryLocalStage,
  writeFoodDeliveryLocalStage,
} from './projects/food-delivery-robot/labProgress';
import {
  clearSmartWiperLabProgress,
  readWiperLocalStage,
  WIPER_ASSEMBLY_SESSION_KEY,
  writeWiperLocalStage,
} from './projects/smart-car-wiper/labProgress';
import {
  clearSmartFloorLabProgress,
  FLOOR_ASSEMBLY_SESSION_KEY,
  readFloorLocalStage,
  writeFloorLocalStage,
} from './projects/smart-floor-cleaning/labProgress';
import {
  clearPulseLabProgress,
  PULSE_ASSEMBLY_SESSION_KEY,
  readPulseLocalStage,
  writePulseLocalStage,
} from './projects/smart-pulse-rate-monitoring/labProgress';
import {
  clearSmartSatelliteLabProgress,
  readSatelliteLocalStage,
  SATELLITE_ASSEMBLY_SESSION_KEY,
  writeSatelliteLocalStage,
} from './projects/smart-satellite-landing/labProgress';
import {
  clearSmartSeedLabProgress,
  readSeedLocalStage,
  SEED_ASSEMBLY_SESSION_KEY,
  writeSeedLocalStage,
  type SeedLocalStage,
} from './projects/smart-seed-sorting/labProgress';

export type Class10LocalStage = SeedLocalStage;

const EMPTY_STAGE: Class10LocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function isClass10TrackedSession(key?: string | null): boolean {
  return (
    key === SEED_ASSEMBLY_SESSION_KEY ||
    key === FLOOR_ASSEMBLY_SESSION_KEY ||
    key === WIPER_ASSEMBLY_SESSION_KEY ||
    key === FIRE_ASSEMBLY_SESSION_KEY ||
    key === SATELLITE_ASSEMBLY_SESSION_KEY ||
    key === FOOD_DELIVERY_ASSEMBLY_SESSION_KEY ||
    key === PULSE_ASSEMBLY_SESSION_KEY
  );
}

export function readClass10LocalStage(key?: string | null): Class10LocalStage {
  if (key === SEED_ASSEMBLY_SESSION_KEY) return readSeedLocalStage();
  if (key === FLOOR_ASSEMBLY_SESSION_KEY) return readFloorLocalStage();
  if (key === WIPER_ASSEMBLY_SESSION_KEY) return readWiperLocalStage();
  if (key === FIRE_ASSEMBLY_SESSION_KEY) return readFireLocalStage();
  if (key === SATELLITE_ASSEMBLY_SESSION_KEY) return readSatelliteLocalStage();
  if (key === FOOD_DELIVERY_ASSEMBLY_SESSION_KEY) return readFoodDeliveryLocalStage();
  if (key === PULSE_ASSEMBLY_SESSION_KEY) return readPulseLocalStage();
  return { ...EMPTY_STAGE };
}

export function writeClass10LocalStage(key: string | undefined, patch: Partial<Class10LocalStage>) {
  if (key === SEED_ASSEMBLY_SESSION_KEY) writeSeedLocalStage(patch);
  if (key === FLOOR_ASSEMBLY_SESSION_KEY) writeFloorLocalStage(patch);
  if (key === WIPER_ASSEMBLY_SESSION_KEY) writeWiperLocalStage(patch);
  if (key === FIRE_ASSEMBLY_SESSION_KEY) writeFireLocalStage(patch);
  if (key === SATELLITE_ASSEMBLY_SESSION_KEY) writeSatelliteLocalStage(patch);
  if (key === FOOD_DELIVERY_ASSEMBLY_SESSION_KEY) writeFoodDeliveryLocalStage(patch);
  if (key === PULSE_ASSEMBLY_SESSION_KEY) writePulseLocalStage(patch);
}

export function clearClass10LocalProgress(key?: string | null) {
  if (key === SEED_ASSEMBLY_SESSION_KEY) clearSmartSeedLabProgress();
  if (key === FLOOR_ASSEMBLY_SESSION_KEY) clearSmartFloorLabProgress();
  if (key === WIPER_ASSEMBLY_SESSION_KEY) clearSmartWiperLabProgress();
  if (key === FIRE_ASSEMBLY_SESSION_KEY) clearFireResponseLabProgress();
  if (key === SATELLITE_ASSEMBLY_SESSION_KEY) clearSmartSatelliteLabProgress();
  if (key === FOOD_DELIVERY_ASSEMBLY_SESSION_KEY) clearFoodDeliveryLabProgress();
  if (key === PULSE_ASSEMBLY_SESSION_KEY) clearPulseLabProgress();
}
