'use client';

import { useEffect, useMemo, useState } from 'react';
import { useOptionalWiringLabSession } from '@/features/diy/shared/assembly';
import {
  buildSnapshotFromSession,
  loadAssemblySnapshot,
  type AssemblySnapshot,
} from '@/features/diy/shared/assembly/assemblySnapshot';
import { ArenaAudio } from './audio/ArenaAudio';
import { DeploymentArenaLayout } from './components/DeploymentArenaLayout';
import { FootballArenaLayout } from './components/FootballArenaLayout';
import { LearningChainPanel, buildLearningChain } from './components/LearningChainPanel';
import { useDeploymentArena } from './hooks/useDeploymentArena';
import { runArduinoLoop } from './engines/arduinoEngine';
import { footballGroundConditionLabel } from './engines/environmentEngine';
import { resolveMoistureThresholdState, startingMoistureAtThreshold } from './engines/moistureThreshold';
import { ledVisualLabel, resolveLedVisualState } from './arduino/ledState';
import type { ProjectDeploymentConfig } from './config/projectDeploymentTypes';
import type { PlacedBlock } from '../block-programming/types';

export interface VirtualDeploymentArenaProps {
  config: ProjectDeploymentConfig;
  loadProgram: () => { loopBlocks: PlacedBlock[]; threshold: number } | null;
  renderEnvironment: (props: EnvironmentRenderProps) => React.ReactNode;
  onComplete?: () => void;
  onMissionComplete?: () => void;
  onRunAgain?: () => void;
  layoutMode?: 'default' | 'football';
  missionControlsPlacement?: 'top-right' | 'bottom-right';
  /** Class 6 soil — mission buttons live in the Cause → Effect row instead of the 3D overlay */
  missionActionsInLearningChain?: boolean;
  /** Hide the location/status strip above the simulation viewport */
  hideTopDashboard?: boolean;
}

export interface EnvironmentRenderProps {
  conditions: ReturnType<typeof useDeploymentArena>['conditions'];
  assembly: AssemblySnapshot | null;
  ledVisualState: ReturnType<typeof resolveLedVisualState>;
  oledText: string;
  isDry: boolean;
  pitchDryAlert?: boolean;
  activeTool: string | null;
  onSoilClick: () => void;
  onSoilHoldStart?: () => void;
  onSoilHoldEnd?: () => void;
  onViewportClick?: () => void;
  resetArmed?: boolean;
  wateringActive: boolean;
  groundUnsafe?: boolean;
  /** Football: moisture rises only while groundsman is pouring. */
  onPouringChange?: (pouring: boolean) => void;
  /** Live values for sideline status board / OLED overlays. */
  moisturePercent?: number;
  threshold?: number;
}

function toolHintFor(activeTool: string | null, layoutMode: 'default' | 'football'): string | null {
  switch (activeTool) {
    case 'water':
      return layoutMode === 'football'
        ? 'Water selected — groundsman walks to spots across the pitch and pours. Stop watering when done.'
        : 'Water selected: click the soil bed to pour water.';
    case 'sun':
      return 'Sunlight active: soil moisture decreases gradually.';
    case 'rain':
      return layoutMode === 'football'
        ? 'Rain tool active — moisture rises across the pitch while selected.'
        : 'Rain active: moisture rises across the farm.';
    case 'cloud':
      return layoutMode === 'football'
        ? 'Clouds active — moisture rises slowly across the pitch.'
        : 'Clouds active — moisture rises slowly.';
    case 'sensor-view':
      return 'Sensor View — close-up of the probe, circuit, pole screen (moisture / threshold / LED), and status LED.';
    default:
      return null;
  }
}

function resolveAssembly(
  config: ProjectDeploymentConfig,
  saved: AssemblySnapshot | null,
): AssemblySnapshot | null {
  if (saved?.layout?.components?.length) return saved;
  if (!config.defaultLayout) return saved;

  return buildSnapshotFromSession(
    config.assemblySessionKey,
    config.id,
    config.defaultLayout.components.map((c) => c.id),
    {},
    {},
    config.defaultLayout,
    true,
  );
}

export function VirtualDeploymentArena({
  config,
  loadProgram,
  renderEnvironment,
  onComplete,
  onMissionComplete,
  onRunAgain,
  layoutMode = 'default',
  missionControlsPlacement,
  missionActionsInLearningChain = false,
  hideTopDashboard = false,
}: VirtualDeploymentArenaProps) {
  const liveSession = useOptionalWiringLabSession();
  const [assembly, setAssembly] = useState<AssemblySnapshot | null>(() =>
    resolveAssembly(config, loadAssemblySnapshot(config.assemblySessionKey)),
  );
  const [threshold, setThreshold] = useState(() => loadProgram()?.threshold ?? config.moistureThreshold ?? 40);
  const [loopBlocks, setLoopBlocks] = useState<PlacedBlock[]>(() => loadProgram()?.loopBlocks ?? []);
  const [testedFlags, setTestedFlags] = useState<Record<string, boolean>>({});
  const [resetArmed, setResetArmed] = useState(false);
  /** Mission Complete stays hidden until the student uses a tool / engages the sim. */
  const [simulationEngaged, setSimulationEngaged] = useState(false);
  const usesAnalogDryBranch = config.dryBranchMode === 'analog-above';
  const [startMoisture] = useState(() =>
    startingMoistureAtThreshold(threshold, {
      analogAboveThreshold: usesAnalogDryBranch,
      fallbackMoisture: config.defaultMoisture,
    }),
  );

  const arena = useDeploymentArena({ defaultMoisture: startMoisture });

  useEffect(() => {
    const refreshProgram = () => {
      const saved = loadProgram();
      if (!saved) return;
      setLoopBlocks(saved.loopBlocks);
      setThreshold(saved.threshold);
    };

    refreshProgram();
    window.addEventListener('focus', refreshProgram);
    window.addEventListener('storage', refreshProgram);
    const timer = window.setInterval(refreshProgram, 2000);
    return () => {
      window.removeEventListener('focus', refreshProgram);
      window.removeEventListener('storage', refreshProgram);
      window.clearInterval(timer);
    };
  }, [loadProgram]);

  useEffect(() => {
    const snapshot = resolveAssembly(config, loadAssemblySnapshot(config.assemblySessionKey));
    if (snapshot) setAssembly(snapshot);
  }, [config, liveSession?.connections, liveSession?.probeConnections, liveSession?.placedComponents]);

  const sensorMoisture = arena.sensorValue;
  const moistureState = resolveMoistureThresholdState(sensorMoisture, threshold);
  const { moistureVal, below: moistureBelowThreshold } = moistureState;
  const hasAssembly = assembly != null && (assembly.layout?.components?.length ?? 0) > 0;

  const execution = useMemo(
    () =>
      runArduinoLoop(
        config.runtime,
        { soil_moisture: sensorMoisture },
        threshold,
        loopBlocks,
        config.getSimBehavior,
        config.isSimEffective,
      ),
    [config, sensorMoisture, threshold, loopBlocks],
  );

  const deviceActive = execution.programReady && (hasAssembly || Boolean(config.defaultLayout));
  const pitchDryAlert = usesAnalogDryBranch
    ? deviceActive && execution.outputs.ledOn
    : moistureBelowThreshold;
  const arduinoLedOn = deviceActive && execution.outputs.ledOn;
  const ledVisualState = resolveLedVisualState({
    programReady: deviceActive,
    arduinoLedOn,
  });
  const ledDisplay = ledVisualState === 'on';
  const groundUnsafe = arena.conditions.crackLevel > 0.6;

  useEffect(() => {
    if (!deviceActive || !simulationEngaged) return;
    if (usesAnalogDryBranch) {
      if (execution.outputs.ledOn) {
        setTestedFlags((f) => ({ ...f, testedDry: true }));
      } else {
        setTestedFlags((f) => ({ ...f, testedWet: true }));
      }
      return;
    }
    if (moistureBelowThreshold && execution.outputs.ledOn) {
      setTestedFlags((f) => ({ ...f, testedDry: true }));
    }
    if (!moistureBelowThreshold && !execution.outputs.ledOn) {
      setTestedFlags((f) => ({ ...f, testedWet: true }));
    }
  }, [usesAnalogDryBranch, moistureBelowThreshold, execution.outputs.ledOn, deviceActive, simulationEngaged]);

  const primarySensor = config.sensors[0];
  const sensorReadings = primarySensor
    ? [{
        id: primarySensor.id,
        label: primarySensor.label,
        value: moistureVal,
        analogValue: primarySensor.toAnalog(sensorMoisture),
        digitalValue: (arduinoLedOn ? 1 : 0) as 0 | 1,
        unit: primarySensor.unit,
      }]
    : [];

  const canComplete = simulationEngaged
    && deviceActive
    && config.successConditions.every((c) =>
      c.check({ testedFlags, programReady: execution.programReady }),
    );
  /** Show Mission Complete only when success conditions are met. */
  const showMissionComplete = canComplete;

  const activeTool = resetArmed ? 'reset' : arena.activeTool;
  const toolHint = !hasAssembly
    ? 'Complete Part A assembly for your exact circuit — a default layout is shown meanwhile.'
    : toolHintFor(activeTool, layoutMode);

  const learningSteps = layoutMode === 'football'
    ? []
    : buildLearningChain(
        arena.conditions,
        arena.activeTool,
        sensorMoisture,
        execution,
        threshold,
        'farm',
      );

  const tournamentStatus = groundUnsafe
    ? 'Tournament at Risk'
    : pitchDryAlert
      ? 'Dry Soil Alert — Water Needed'
      : 'Ground Safe for Tournament';

  function handleSelectTool(toolId: string | null) {
    setResetArmed(false);
    arena.selectTool(toolId);
    if (toolId) {
      setSimulationEngaged(true);
    }
    // Farm: water starts wetting immediately. Football: wait until groundsman pours.
    if (toolId === 'water' && layoutMode !== 'football') {
      arena.triggerWatering();
    }
    if (toolId !== 'water' && layoutMode === 'football') {
      arena.setWateringActive(false);
    }
  }

  function handleResetClick() {
    setResetArmed(true);
    arena.selectTool(null);
  }

  function moistureAtCurrentThreshold() {
    return startingMoistureAtThreshold(threshold, {
      analogAboveThreshold: usesAnalogDryBranch,
      fallbackMoisture: config.defaultMoisture,
    });
  }

  function handleViewportClick() {
    if (resetArmed) {
      arena.resetArena(moistureAtCurrentThreshold());
      setResetArmed(false);
      setTestedFlags({});
      setSimulationEngaged(false);
    }
  }

  function handleRestart() {
    arena.resetArena(moistureAtCurrentThreshold());
    arena.selectTool(null);
    setResetArmed(false);
    setTestedFlags({});
    setSimulationEngaged(false);
  }

  const Layout = layoutMode === 'football' ? FootballArenaLayout : DeploymentArenaLayout;

  const layoutProps = {
    project: {
      id: config.id,
      name: config.name,
      emoji: config.emoji,
      environmentName: config.environment.replace(/_/g, ' '),
      tools: config.tools,
    },
    sensorReadings,
    arduinoOutput: {
      ledOn: ledDisplay,
      ledVisualState,
      oledText: execution.oledText,
      trace: execution.trace,
      programReady: deviceActive,
      moistureVariable: moistureVal,
      thresholdVariable: moistureState.threshold,
      currentDecision: !deviceActive
        ? 'Awaiting program'
        : usesAnalogDryBranch
          ? arduinoLedOn
            ? `sensorValue > THRESHOLD → LED BLINK + buzzer`
            : `sensorValue ≤ THRESHOLD → LED OFF · players on`
          : pitchDryAlert
            ? `moistureVal (${moistureVal}) < THRESHOLD (${moistureState.threshold}) → LED BLINK + buzzer`
            : `moistureVal (${moistureVal}) ≥ THRESHOLD (${moistureState.threshold}) → LED OFF · players on`,
    },
    activeTool,
    toolHint,
    onSelectTool: handleSelectTool,
    onReset: handleRestart,
    onRestart: handleRestart,
    onComplete,
    onMissionComplete: onMissionComplete ?? onComplete,
    showMissionComplete,
    canComplete,
    dryAlertMessage: usesAnalogDryBranch
      ? 'Soil is dry — use Rain or Water until the LED turns off.'
      : `Moisture is below ${moistureState.threshold}% — water the pitch until moisture reaches the threshold.`,
    missionControlsPlacement,
    hideMissionOverlay: layoutMode === 'football' ? false : missionActionsInLearningChain,
    hideTopDashboard,
    ledPinLabel: config.outputs.find((o) => o.type === 'led')?.pin ?? 'D7',
    scene: renderEnvironment({
      conditions: arena.conditions,
      assembly,
      ledVisualState,
      oledText: execution.oledText,
      isDry: pitchDryAlert,
      pitchDryAlert,
      activeTool: arena.activeTool,
      onSoilClick: arena.handleSoilClick,
      onSoilHoldStart: arena.handleSoilHoldStart,
      onSoilHoldEnd: arena.handleSoilHoldEnd,
      onViewportClick: handleViewportClick,
      resetArmed,
      wateringActive: arena.wateringPatch,
      groundUnsafe,
      moisturePercent: moistureVal,
      threshold: moistureState.threshold,
      onPouringChange:
        layoutMode === 'football'
          ? (pouring: boolean) => {
              arena.setWateringActive(pouring);
            }
          : undefined,
    }),
    ...(layoutMode === 'football' && {
      threshold,
      isDry: pitchDryAlert,
      pitchDryAlert,
      groundUnsafe,
      moisture: sensorMoisture,
      clock: arena.clock,
      onTogglePlay: () => {
        setSimulationEngaged(true);
        arena.togglePlayPause();
      },
      onSetSpeed: arena.setSpeed,
      onRestart: handleRestart,
      temperature: arena.conditions.temperature,
      humidity: arena.conditions.humidity,
      tournamentStatus,
      groundCondition: footballGroundConditionLabel(
        sensorMoisture,
        threshold,
        arena.conditions.crackLevel,
      ),
      onTemperatureChange: (value: number) => {
        setSimulationEngaged(true);
        arena.setTemperatureDial(value);
      },
      onHumidityChange: (value: number) => {
        setSimulationEngaged(true);
        arena.setHumiditySlider(value);
      },
    }),
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <ArenaAudio
        rainIntensity={arena.conditions.rainIntensity}
        sunIntensity={arena.conditions.sunIntensity}
        wateringActive={arena.wateringPatch}
        ledOn={ledDisplay}
        groundUnsafe={groundUnsafe}
        playing={arena.clock.playing}
      />
      <Layout {...layoutProps} />
      {layoutMode !== 'football' && (
        <LearningChainPanel
          steps={learningSteps}
          missionActions={
            missionActionsInLearningChain
              ? {
                  ...(showMissionComplete && (onMissionComplete ?? onComplete)
                    ? { onMissionComplete: onMissionComplete ?? onComplete! }
                    : {}),
                  showMissionComplete,
                  onRestart: handleRestart,
                  onRunAgain,
                  visible: true,
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
