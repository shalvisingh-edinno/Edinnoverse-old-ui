import { create } from 'zustand';
import type { CameraMode, EnvironmentConditions, SimulationClock, SimulationToolId } from '../types';
import { createInitialConditions } from '../engines/environmentEngine';

export interface ArenaStoreState {
  conditions: EnvironmentConditions;
  sensorValue: number;
  activeTool: SimulationToolId | null;
  wateringPatch: boolean;
  soilHold: boolean;
  probeDeployed: boolean;
  cameraMode: CameraMode;
  clock: SimulationClock;
  temperatureDial: number;
  humiditySlider: number;
  defaultMoisture: number;

  setConditions: (next: EnvironmentConditions | ((prev: EnvironmentConditions) => EnvironmentConditions)) => void;
  setSensorValue: (v: number) => void;
  setActiveTool: (tool: SimulationToolId | null) => void;
  setWateringPatch: (v: boolean) => void;
  setSoilHold: (v: boolean) => void;
  setProbeDeployed: (v: boolean) => void;
  setCameraMode: (mode: CameraMode) => void;
  setClock: (next: SimulationClock | ((prev: SimulationClock) => SimulationClock)) => void;
  setTemperatureDial: (v: number) => void;
  setHumiditySlider: (v: number) => void;
  reset: (moisture?: number) => void;
}

export function createArenaStore(defaultMoisture = 42) {
  return create<ArenaStoreState>((set) => ({
    conditions: createInitialConditions(defaultMoisture),
    sensorValue: defaultMoisture,
    activeTool: null,
    wateringPatch: false,
    soilHold: false,
    probeDeployed: true,
    cameraMode: 'orbit',
    clock: { playing: true, speed: 1, elapsed: 0 },
    temperatureDial: 28,
    humiditySlider: 55,
    defaultMoisture,

    setConditions: (next) =>
      set((s) => ({
        conditions: typeof next === 'function' ? next(s.conditions) : next,
      })),
    setSensorValue: (v) => set({ sensorValue: v }),
    setActiveTool: (tool) => set({ activeTool: tool }),
    setWateringPatch: (v) => set({ wateringPatch: v }),
    setSoilHold: (v) => set({ soilHold: v }),
    setProbeDeployed: (v) => set({ probeDeployed: v }),
    setCameraMode: (mode) => set({ cameraMode: mode }),
    setClock: (next) =>
      set((s) => ({
        clock: typeof next === 'function' ? next(s.clock) : next,
      })),
    setTemperatureDial: (v) => set({ temperatureDial: v }),
    setHumiditySlider: (v) => set({ humiditySlider: v }),
    reset: (moisture) => {
      const m = moisture ?? defaultMoisture;
      set({
        conditions: createInitialConditions(m),
        sensorValue: m,
        activeTool: null,
        wateringPatch: false,
        soilHold: false,
        probeDeployed: true,
        temperatureDial: 28,
        humiditySlider: 55,
        clock: { playing: true, speed: 1, elapsed: 0 },
      });
    },
  }));
}
