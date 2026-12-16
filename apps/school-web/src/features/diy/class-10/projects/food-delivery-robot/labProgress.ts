import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  saveAssemblySnapshot,
  type AssemblyLayoutSnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';

export const FOOD_DELIVERY_ASSEMBLY_SESSION_KEY = 'class10-food-delivery-robot-v1';
export const FOOD_DELIVERY_BLOCK_STORAGE_KEY = 'class10-blocks-food-delivery-robot';

const BLOCK_LOCAL_KEY = `edinnoverse:block-program:${FOOD_DELIVERY_BLOCK_STORAGE_KEY}`;
const STAGE_LOCAL_KEY = 'edinnoverse:diy-local-stage:class10-food-delivery-robot';

export interface FoodDeliveryLocalStage {
  quiz: boolean;
  assembly: boolean;
  programming: boolean;
  simulation: boolean;
}

const EMPTY_LAYOUT: AssemblyLayoutSnapshot = {
  components: [],
  wires: [],
  platform: { position: [0, 0, 0], size: [1, 1, 1] },
};

export function saveFoodDeliveryAssembly(input: {
  placedComponents: string[];
  connections: Record<string, string>;
  probeConnections: Record<string, string>;
  assemblyComplete: boolean;
}) {
  saveAssemblySnapshot(
    FOOD_DELIVERY_ASSEMBLY_SESSION_KEY,
    buildSnapshotFromSession(
      FOOD_DELIVERY_ASSEMBLY_SESSION_KEY,
      'food-delivery-robot',
      input.placedComponents,
      input.connections,
      input.probeConnections,
      EMPTY_LAYOUT,
      input.assemblyComplete,
    ),
  );
}

export function loadFoodDeliveryAssembly() {
  return loadAssemblySnapshot(FOOD_DELIVERY_ASSEMBLY_SESSION_KEY);
}

export function readFoodDeliveryBlockProgram(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return (
      window.localStorage.getItem(BLOCK_LOCAL_KEY) ??
      window.sessionStorage.getItem(FOOD_DELIVERY_BLOCK_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

export function writeFoodDeliveryBlockProgram(serialized: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (!serialized) {
      window.localStorage.removeItem(BLOCK_LOCAL_KEY);
      window.sessionStorage.removeItem(FOOD_DELIVERY_BLOCK_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(BLOCK_LOCAL_KEY, serialized);
    window.sessionStorage.setItem(FOOD_DELIVERY_BLOCK_STORAGE_KEY, serialized);
  } catch {
    /* ignore */
  }
}

const EMPTY_LOCAL_STAGE: FoodDeliveryLocalStage = {
  quiz: false,
  assembly: false,
  programming: false,
  simulation: false,
};

export function readFoodDeliveryLocalStage(): FoodDeliveryLocalStage {
  if (typeof window === 'undefined') return { ...EMPTY_LOCAL_STAGE };
  try {
    const raw = window.localStorage.getItem(STAGE_LOCAL_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STAGE };
    const parsed = JSON.parse(raw) as Partial<FoodDeliveryLocalStage>;
    return {
      quiz: Boolean(parsed.quiz),
      assembly: Boolean(parsed.assembly),
      programming: Boolean(parsed.programming),
      simulation: Boolean(parsed.simulation),
    };
  } catch {
    return { ...EMPTY_LOCAL_STAGE };
  }
}

export function writeFoodDeliveryLocalStage(patch: Partial<FoodDeliveryLocalStage>) {
  if (typeof window === 'undefined') return;
  try {
    const next = { ...readFoodDeliveryLocalStage(), ...patch };
    window.localStorage.setItem(STAGE_LOCAL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function clearFoodDeliveryLabProgress() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`edinnoverse:assembly-snapshot:${FOOD_DELIVERY_ASSEMBLY_SESSION_KEY}`);
    window.localStorage.removeItem(STAGE_LOCAL_KEY);
    writeFoodDeliveryBlockProgram(null);
  } catch {
    /* ignore */
  }
}
