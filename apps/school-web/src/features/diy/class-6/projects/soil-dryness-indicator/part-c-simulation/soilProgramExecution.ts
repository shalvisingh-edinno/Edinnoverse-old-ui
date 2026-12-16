import type { PlacedBlock } from '@/features/diy/shared/block-programming/types';
import { soilDrynessBlockConfig } from '@/features/diy/class-6/shared/blockConfigs';
import {
  CORRECT_LOOP as CLASS7_CORRECT_LOOP,
  getSimBehavior as getClass7SimBehavior,
  isSimEffective as isClass7SimEffective,
} from '@/features/diy/class-7/projects/soil-dryness-detection/part-b-block-programming/blocks';
import { loadSoilProgram } from '@/features/diy/class-7/projects/soil-dryness-detection/programStorage';
import { loadClass6SoilProgram } from '../programStorage';
import {
  createBlockProgramRuntime,
  runArduinoLoop,
} from '@/features/diy/shared/virtual-deployment-arena/engines/arduinoEngine';
import type { ArduinoExecutionResult } from '@/features/diy/shared/virtual-deployment-arena/config/projectDeploymentTypes';

const SOIL_RUNTIME = createBlockProgramRuntime({
  sensorPin: 'A0',
  ledPin: 7,
  dryOledText: 'Soil Dry!',
  wetOledText: 'Soil Wet',
  incompleteHint: 'Complete Part B: READ_ANALOG → SERIAL_PRINT → IF_DRY → LED_ON → ELSE_WET → LED_OFF → END_IF → DELAY_500',
  analogAboveThreshold: true,
});

const CLASS7_SOIL_RUNTIME = createBlockProgramRuntime({
  sensorPin: 'A0',
  ledPin: 7,
  dryOledText: 'Soil Dry!',
  wetOledText: 'Soil Wet',
  incompleteHint: 'Complete Part B: READ_SENSOR → IF_DRY → LED_ON + OLED DRY → ELSE → LED_OFF + OLED WET → END_IF',
});

const CLASS6_DEFAULT_LOOP: PlacedBlock[] = [
  'READ_ANALOG',
  'SERIAL_PRINT',
  'IF_DRY',
  'LED_ON',
  'ELSE_WET',
  'LED_OFF',
  'END_IF',
  'DELAY_500',
].map((type, index) => ({ type, id: `class6-default-${index}` }));

export { CLASS6_DEFAULT_LOOP };

export type SoilProgramVariant = 'class6' | 'class7';

export interface ResolvedSoilProgram {
  variant: SoilProgramVariant;
  loopBlocks: PlacedBlock[];
  threshold: number;
  showOled: boolean;
  getSimBehavior: (blocks: PlacedBlock[]) => ReturnType<typeof getClass7SimBehavior>;
  isSimEffective: (behavior: ReturnType<typeof getClass7SimBehavior>) => boolean;
}

const CLASS7_DEFAULT_LOOP: PlacedBlock[] = CLASS7_CORRECT_LOOP.map((type, index) => ({
  type,
  id: `class7-default-${index}`,
}));

export function resolveSoilProgram(preferred: SoilProgramVariant = 'class6'): ResolvedSoilProgram {
  const class7Saved = loadSoilProgram();
  const class6Saved = loadClass6SoilProgram();

  if (preferred === 'class7') {
    if (class7Saved?.loopBlocks?.length) {
      return {
        variant: 'class7',
        loopBlocks: class7Saved.loopBlocks,
        threshold: class7Saved.threshold ?? 40,
        showOled: true,
        getSimBehavior: getClass7SimBehavior,
        isSimEffective: isClass7SimEffective,
      };
    }

    return {
      variant: 'class7',
      loopBlocks: CLASS7_DEFAULT_LOOP,
      threshold: class7Saved?.threshold ?? 40,
      showOled: true,
      getSimBehavior: getClass7SimBehavior,
      isSimEffective: isClass7SimEffective,
    };
  }

  if (class6Saved?.loopBlocks?.length) {
    return {
      variant: 'class6',
      loopBlocks: class6Saved.loopBlocks,
      threshold: class6Saved.threshold ?? soilDrynessBlockConfig.defaultThreshold ?? 40,
      showOled: false,
      getSimBehavior: soilDrynessBlockConfig.getSimBehavior!,
      isSimEffective: soilDrynessBlockConfig.isSimEffective!,
    };
  }

  return {
    variant: 'class6',
    loopBlocks: CLASS6_DEFAULT_LOOP,
    threshold: class6Saved?.threshold ?? soilDrynessBlockConfig.defaultThreshold ?? 40,
    showOled: false,
    getSimBehavior: soilDrynessBlockConfig.getSimBehavior!,
    isSimEffective: soilDrynessBlockConfig.isSimEffective!,
  };
}

export function executeSoilProgram(
  program: ResolvedSoilProgram,
  moisturePercent: number,
): ArduinoExecutionResult {
  return runArduinoLoop(
    program.variant === 'class7' ? CLASS7_SOIL_RUNTIME : SOIL_RUNTIME,
    { soil_moisture: moisturePercent },
    program.threshold,
    program.loopBlocks,
    program.getSimBehavior,
    program.isSimEffective,
  );
}

/** Part C football arena — uses Part B saved blocks or class 6 default loop. */
export function loadClass6ArenaProgram(): { loopBlocks: PlacedBlock[]; threshold: number } {
  const saved = loadClass6SoilProgram();
  if (saved?.loopBlocks?.length) {
    return {
      loopBlocks: saved.loopBlocks,
      threshold: saved.threshold ?? soilDrynessBlockConfig.defaultThreshold ?? 40,
    };
  }
  return {
    loopBlocks: CLASS6_DEFAULT_LOOP,
    threshold: soilDrynessBlockConfig.defaultThreshold ?? 40,
  };
}
