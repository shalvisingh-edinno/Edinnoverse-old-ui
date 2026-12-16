'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { CameraMode, SimulationClock, SimulationToolId } from '../types';
import { createArenaStore } from '../store/arenaStore';
import { stepEnvironment, type EnvironmentInputs } from '../engines/environmentEngine';
import { interpolateSensorValue } from '../engines/sensorEngine';

export interface UseDeploymentArenaOptions {
  defaultMoisture?: number;
}

export function useDeploymentArena(options: UseDeploymentArenaOptions = {}) {
  const { defaultMoisture = 42 } = options;

  const useStore = useMemo(() => createArenaStore(defaultMoisture), [defaultMoisture]);

  const conditions = useStore((s) => s.conditions);
  const sensorValue = useStore((s) => s.sensorValue);
  const activeTool = useStore((s) => s.activeTool);
  const wateringPatch = useStore((s) => s.wateringPatch);
  const soilHold = useStore((s) => s.soilHold);
  const probeDeployed = useStore((s) => s.probeDeployed);
  const cameraMode = useStore((s) => s.cameraMode);
  const clock = useStore((s) => s.clock);
  const temperatureDial = useStore((s) => s.temperatureDial);
  const humiditySlider = useStore((s) => s.humiditySlider);

  const setConditions = useStore((s) => s.setConditions);
  const setSensorValue = useStore((s) => s.setSensorValue);
  const setActiveTool = useStore((s) => s.setActiveTool);
  const setWateringPatch = useStore((s) => s.setWateringPatch);
  const setSoilHold = useStore((s) => s.setSoilHold);
  const setProbeDeployed = useStore((s) => s.setProbeDeployed);
  const setCameraMode = useStore((s) => s.setCameraMode);
  const setClock = useStore((s) => s.setClock);
  const setTemperatureDial = useStore((s) => s.setTemperatureDial);
  const setHumiditySlider = useStore((s) => s.setHumiditySlider);
  const resetStore = useStore((s) => s.reset);

  const sunActive = activeTool === 'sun';
  const rainActive = activeTool === 'rain';
  const cloudActive = activeTool === 'cloud';
  const heatActive = activeTool === 'heat' && soilHold;
  const coldActive = activeTool === 'cold' && soilHold;

  const sensorRef = useRef(sensorValue);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);

  const tick = useCallback(
    (timestamp: number) => {
      if (lastTimeRef.current == null) lastTimeRef.current = timestamp;
      const rawDelta = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;

      const state = useStore.getState();
      if (!state.clock.playing) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const delta = Math.min(rawDelta, 0.05) * state.clock.speed;
      const evaporationScale = state.activeTool === 'cold' && state.soilHold ? 0.28 : 1;

      setConditions((prev) => {
        const inputs: EnvironmentInputs = {
          sunActive: state.activeTool === 'sun',
          rainActive: state.activeTool === 'rain',
          cloudActive: state.activeTool === 'cloud',
          wateringActive: state.wateringPatch,
          heatActive: state.activeTool === 'heat' && state.soilHold,
          coldActive: state.activeTool === 'cold' && state.soilHold,
          temperature: state.temperatureDial,
          humidity: state.humiditySlider,
          speed: 1,
          evaporationScale,
        };
        const next = stepEnvironment(prev, inputs, delta);
        const smoothed = interpolateSensorValue(sensorRef.current, next.moisture, delta);
        sensorRef.current = smoothed;
        setSensorValue(smoothed);
        return next;
      });

      setClock((c) => ({ ...c, elapsed: c.elapsed + delta }));
      rafRef.current = requestAnimationFrame(tick);
    },
    [setConditions, setSensorValue, setClock, useStore],
  );

  useEffect(() => {
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, [tick]);

  const selectTool = useCallback(
    (toolId: SimulationToolId | null) => {
      setActiveTool(toolId);
      // Moisture watering is gated by pour (football) or triggerWatering (farm) —
      // never start rising moisture merely by selecting the Water tool.
      if (toolId !== 'water') {
        setWateringPatch(false);
      }
      if (toolId !== 'heat' && toolId !== 'cold') setSoilHold(false);
    },
    [setActiveTool, setWateringPatch, setSoilHold],
  );

  const triggerWatering = useCallback(() => {
    setWateringPatch(true);
    // Pulse only when Water tool is not already holding pour mode
    if (useStore.getState().activeTool !== 'water') {
      window.setTimeout(() => {
        if (useStore.getState().activeTool !== 'water') {
          setWateringPatch(false);
        }
      }, 3200);
    }
  }, [setWateringPatch, useStore]);

  const handleSoilClick = useCallback(() => {
    const tool = useStore.getState().activeTool;
    if (tool === 'water') {
      triggerWatering();
    }
  }, [triggerWatering, useStore]);

  const handleSoilHoldStart = useCallback(() => {
    const tool = useStore.getState().activeTool;
    if (tool === 'heat' || tool === 'cold') {
      setSoilHold(true);
    }
  }, [setSoilHold, useStore]);

  const handleSoilHoldEnd = useCallback(() => {
    setSoilHold(false);
  }, [setSoilHold]);

  const resetArena = useCallback((moisture?: number) => {
    const m = moisture ?? defaultMoisture;
    resetStore(m);
    sensorRef.current = m;
    lastTimeRef.current = null;
  }, [resetStore, defaultMoisture]);

  const togglePlayPause = useCallback(() => {
    setClock((c) => ({ ...c, playing: !c.playing }));
  }, [setClock]);

  const setSpeed = useCallback(
    (speed: SimulationClock['speed']) => {
      setClock((c) => ({ ...c, speed }));
    },
    [setClock],
  );

  const restart = useCallback(() => {
    resetArena();
  }, [resetArena]);

  return {
    conditions,
    sensorValue,
    activeTool,
    wateringPatch,
    soilHold,
    sunActive,
    rainActive,
    cloudActive,
    heatActive,
    coldActive,
    probeDeployed,
    setProbeDeployed,
    cameraMode,
    setCameraMode,
    clock,
    temperatureDial,
    setTemperatureDial,
    humiditySlider,
    setHumiditySlider,
    selectTool,
    handleSoilClick,
    handleSoilHoldStart,
    handleSoilHoldEnd,
    triggerWatering,
    setWateringActive: setWateringPatch,
    resetArena,
    togglePlayPause,
    setSpeed,
    restart,
  };
}
