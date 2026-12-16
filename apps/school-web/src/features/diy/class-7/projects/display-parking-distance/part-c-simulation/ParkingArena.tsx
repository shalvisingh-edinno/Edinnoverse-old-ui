'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDiyLabNav } from '@/context/DiyLabNavContext';
import {
  SimulationCameraHint,
  SimulationFullscreenButton,
  useSimulationFullscreen,
} from '@/features/diy/shared/simulation/SimulationFullscreenControls';
import { ParkingCanvas, type ParkedVehicle } from './ParkingEnvironment';
import { ParkingHud, type DriveControls } from './ParkingHud';
import { SimulationFinale } from './SimulationFinale';
import { useParkingCarAudio } from './useParkingCarAudio';
import {
  canCarMoveTo,
  CAR_PHYSICS,
  evaluateDistance,
  getActiveThreshold,
  getCarFootprintAabb,
  getFrontClearanceCm,
  getRearClearanceCm,
  GARAGE_OBSTACLES,
  readParkingSensors,
  CAR_ONLY_OBSTACLES,
  RAMP_CLIMB_OBSTACLES,
  RAMP_GATE_OBSTACLE,
  type Obstacle,
} from './parkingFlow';
import {
  CAR_APPROACH_START_Z,
  FAR_DISTANCE_CM,
  getSecondFloorY,
  type CameraPresetId,
  type LightingMode,
  type ParkingLevel,
  type ParkingPhase,
  type SelectedCar,
} from './parkingTypes';
import {
  getParkingSurfaceY,
  getRampPitch,
  isOnElevatedSurface,
  isOnRamp,
  isRampApproach,
  isRearSensorActive,
  isUpperDeckReady,
  isUpperLevelVoid,
  isParkingLevelAccessBlocked,
  resolveCarSurfaceY,
  shouldGroundEntranceGateOpen,
  shouldRampGateOpen,
  parkingLevelMatchesPosition,
} from './parkingSurface';

interface ParkingArenaProps {
  onComplete?: () => void;
}

function delay(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

export function ParkingArena({ onComplete }: ParkingArenaProps) {
  const { containerRef, isFullscreen, toggleFullscreen } = useSimulationFullscreen();
  const nav = useDiyLabNav();

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('parking_wide');
  const [lighting, setLighting] = useState<LightingMode>('day');
  const [parkingLevel, setParkingLevel] = useState<ParkingLevel>('ground_floor');
  const [phase, setPhase] = useState<ParkingPhase>('idle');
  
  // Previously parked vehicles that remain permanently in the garage scene
  const [parkedCars, setParkedCars] = useState<ParkedVehicle[]>([]);
  
  // Currently active car sequence: 1st is White Town Car ('town_car'), 2nd is Red Mini Cooper ('mini_cooper')
  const selectedCar: SelectedCar = parkedCars.length % 2 === 0 ? 'town_car' : 'mini_cooper';

  // Active driving session state
  const [isParkingActive, setIsParkingActive] = useState<boolean>(false);
  const [carPosition, setCarPosition] = useState<[number, number, number]>([0, 0, CAR_APPROACH_START_Z]);
  const [carRotationY, setCarRotationY] = useState<number>(0);
  const [carPitch, setCarPitch] = useState<number>(0);
  const [brakeLights, setBrakeLights] = useState<boolean>(false);
  const [isMoving, setIsMoving] = useState<boolean>(false);
  const [isReversing, setIsReversing] = useState<boolean>(false);
  const [groundGateOpen, setGroundGateOpen] = useState<boolean>(false);
  const [rampGateOpen, setRampGateOpen] = useState<boolean>(false);

  useEffect(() => {
    setGroundGateOpen(false);
    setRampGateOpen(false);
  }, [parkingLevel]);

  const [distanceCm, setDistanceCm] = useState<number>(FAR_DISTANCE_CM);
  const [nearestObstacle, setNearestObstacle] = useState<string>('Clear Path');
  const [sideLeftCm, setSideLeftCm] = useState<number>(30);
  const [sideRightCm, setSideRightCm] = useState<number>(32);
  const [rearDistCm, setRearDistCm] = useState<number>(30);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [testedParking, setTestedParking] = useState<boolean>(false);
  const [showFinale, setShowFinale] = useState<boolean>(false);
  const [scenarioRunning, setScenarioRunning] = useState<boolean>(false);

  // Manual driving controls state
  const [controlsState, setControlsState] = useState<DriveControls>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    brake: false,
  });

  const controlsRef = useRef<DriveControls>(controlsState);

  const carStateRef = useRef({
    x: 0,
    y: 0,
    z: CAR_APPROACH_START_Z,
    rotY: 0,
    speed: 0,
    onSecondFloor: false,
  });

  const publishedMotionRef = useRef({
    x: 0,
    y: 0,
    z: CAR_APPROACH_START_Z,
    rotY: 0,
    pitch: 0,
    moving: false,
    reversing: false,
    braking: false,
  });
  const sensorPublishAtRef = useRef(0);

  const showRearSensor = isRearSensorActive(parkingLevel, carPosition[0], carPosition[2]);

  const threshold = getActiveThreshold();
  const sensorReading = evaluateDistance(
    distanceCm,
    threshold,
    threshold * 2,
    nearestObstacle,
    sideLeftCm,
    sideRightCm,
    rearDistCm,
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const beepIntervalRef = useRef<number | null>(null);
  const scenarioCancelRef = useRef<boolean>(false);

  // Dynamic obstacles representing previously parked cars (oriented footprint)
  const dynamicObstacles = useMemo<Obstacle[]>(() => {
    return parkedCars.map((p, idx) => {
      const { halfLen, halfWid } = CAR_PHYSICS[p.type];
      const box = getCarFootprintAabb(p.position[0], p.position[2], p.rotationY, halfLen, halfWid);
      const pad = 0.08;
      return {
        name: `${p.type === 'town_car' ? 'Parked White Car' : 'Parked Red Car'} #${idx + 1}`,
        minX: box.minX - pad,
        maxX: box.maxX + pad,
        minZ: box.minZ - pad,
        maxZ: box.maxZ + pad,
      };
    });
  }, [parkedCars]);

  /** Parked cars on the upper deck only — for 2nd-floor rear sensor (car-to-car). */
  const upperDeckDynamicObstacles = useMemo<Obstacle[]>(() => {
    const floorY = getSecondFloorY();
    return parkedCars
      .filter((p) => p.position[1] >= floorY * 0.5)
      .map((p, idx) => {
        const { halfLen, halfWid } = CAR_PHYSICS[p.type];
        const box = getCarFootprintAabb(p.position[0], p.position[2], p.rotationY, halfLen, halfWid);
        const pad = 0.08;
        return {
          name: `${p.type === 'town_car' ? 'Parked White Car' : 'Parked Red Car'} #${idx + 1}`,
          minX: box.minX - pad,
          maxX: box.maxX + pad,
          minZ: box.minZ - pad,
          maxZ: box.maxZ + pad,
        };
      });
  }, [parkedCars]);

  // Audio tone helper
  const playBeep = useCallback((freq: number, durationMs: number) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      // Audio autoplay fallback
    }
  }, [soundEnabled]);

  // Periodic buzzer beeper based on distance reading
  useEffect(() => {
    if (beepIntervalRef.current) {
      window.clearInterval(beepIntervalRef.current);
      beepIntervalRef.current = null;
    }

    if (!soundEnabled || phase === 'complete' || !isParkingActive) return;

    if (sensorReading.redLed) {
      // Danger zone: Continuous fast buzzer alarms
      beepIntervalRef.current = window.setInterval(() => {
        playBeep(980, 75);
      }, 120);
    } else if (sensorReading.blueLed) {
      // Caution zone: Moderate beeps
      beepIntervalRef.current = window.setInterval(() => {
        playBeep(750, 95);
      }, 340);
    }

    return () => {
      if (beepIntervalRef.current) {
        window.clearInterval(beepIntervalRef.current);
      }
    };
  }, [sensorReading.redLed, sensorReading.blueLed, soundEnabled, phase, isParkingActive, playBeep]);

  useParkingCarAudio({
    enabled: soundEnabled,
    driving: isParkingActive && isMoving,
    carType: selectedCar,
  });

  // Live Manual Driving Physics & Frame Update Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const approach = (current: number, target: number, maxDelta: number) => {
      const delta = target - current;
      if (Math.abs(delta) <= maxDelta) return target;
      return current + Math.sign(delta) * maxDelta;
    };

    const updatePhysics = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!scenarioRunning && isParkingActive) {
        const c = controlsRef.current;
        const st = carStateRef.current;

        // Smooth steering while held
        const turnRate = 1.85;
        if (c.left && !c.right) st.rotY += dt * turnRate;
        if (c.right && !c.left) st.rotY -= dt * turnRate;

        const maxForward = 3.4;
        const maxReverse = -2.4;
        const accel = 7.5;
        const coastDecel = 10;
        const brakeDecel = 18;

        let targetSpeed = 0;
        if (c.brake) {
          targetSpeed = 0;
        } else if (c.forward && !c.backward) {
          targetSpeed = maxForward;
        } else if (c.backward && !c.forward) {
          targetSpeed = maxReverse;
        }

        const slowing =
          c.brake ||
          targetSpeed === 0 ||
          Math.sign(targetSpeed) !== Math.sign(st.speed) ||
          Math.abs(targetSpeed) < Math.abs(st.speed);
        const rate = c.brake ? brakeDecel : slowing ? coastDecel : accel;
        st.speed = approach(st.speed, targetSpeed, rate * dt);

        const wantsMove = Math.abs(st.speed) > 0.02;

        // Move car along its forward/backward vector
        const forwardX = -Math.sin(st.rotY);
        const forwardZ = -Math.cos(st.rotY);

        let nextX = st.x + forwardX * st.speed * dt;
        let nextZ = st.z + forwardZ * st.speed * dt;

        const climbingSecondFloor =
          parkingLevel === 'second_floor' &&
          (isOnElevatedSurface(st.x, st.z) ||
            isOnElevatedSurface(nextX, nextZ) ||
            isRampApproach(st.x, st.z));

        const onElevated = isOnElevatedSurface(st.x, st.z);
        const nextElevated = isOnElevatedSurface(nextX, nextZ);
        // Upper-deck sensor mode only after climbing in first-floor mission
        // (UPPER_DECK XZ also covers the ground-floor garage interior).
        const onUpperDeck =
          parkingLevel === 'second_floor' &&
          st.onSecondFloor &&
          isUpperDeckReady(st.x, st.z);
        const groundGate = shouldGroundEntranceGateOpen(parkingLevel, st.x, st.z, st.y);
        const rampGate = shouldRampGateOpen(parkingLevel, st.x, st.z, st.y);
        setGroundGateOpen(groundGate);
        setRampGateOpen(rampGate);

        const gateObstacles: Obstacle[] = [];
        if (parkingLevel === 'ground_floor') {
          gateObstacles.push(RAMP_GATE_OBSTACLE);
        } else if (!rampGate && !isOnRamp(st.x, st.z) && !isUpperDeckReady(st.x, st.z)) {
          gateObstacles.push(RAMP_GATE_OBSTACLE);
        }

        const rearSensorActive = isRearSensorActive(parkingLevel, st.x, st.z);
        // Ground-floor parked cars must not block driving on the upper deck.
        const staticObstacles =
          onElevated || !rearSensorActive
            ? RAMP_CLIMB_OBSTACLES
            : gateObstacles.length > 0
            ? [...GARAGE_OBSTACLES, ...gateObstacles]
            : undefined;
        // 2nd-floor rear sensor: car-to-car only (no walls / ground-floor fleet).
        const sensorObstacles = onUpperDeck ? upperDeckDynamicObstacles : dynamicObstacles;
        const sensorStatics = onUpperDeck ? CAR_ONLY_OBSTACLES : undefined;
        const climbLabel = isOnRamp(st.x, st.z) ? 'Climbing Ramp' : 'Clear Path';
        const frontCm = getFrontClearanceCm(st.x, st.z, st.rotY, dynamicObstacles, selectedCar, staticObstacles);
        const rearStatics = onUpperDeck ? CAR_ONLY_OBSTACLES : staticObstacles;
        const rearCm = getRearClearanceCm(st.x, st.z, st.rotY, sensorObstacles, selectedCar, rearStatics);
        const nextFrontCm = getFrontClearanceCm(nextX, nextZ, st.rotY, dynamicObstacles, selectedCar, staticObstacles);
        const nextRearCm = getRearClearanceCm(nextX, nextZ, st.rotY, sensorObstacles, selectedCar, rearStatics);
        const currentObs = readParkingSensors(
          st.x,
          st.z,
          st.rotY,
          rearSensorActive,
          sensorObstacles,
          selectedCar,
          sensorStatics,
          climbLabel,
        );
        const nextObs = rearSensorActive
          ? readParkingSensors(nextX, nextZ, st.rotY, true, sensorObstacles, selectedCar, sensorStatics, climbLabel)
          : currentObs;

        // Block only when moving deeper into the sensor's facing direction.
        // Forward → front bumper; reverse → rear bumper (ignore cross-axis false stops).
        let directionBlocked = false;
        if (!climbingSecondFloor && !onElevated && !nextElevated) {
          if (st.speed > 0) {
            if (frontCm <= threshold && nextFrontCm < frontCm) directionBlocked = true;
          }
          if (st.speed < 0) {
            if (rearSensorActive && rearCm <= threshold && nextRearCm < rearCm) directionBlocked = true;
          }
          if (wantsMove && isUpperLevelVoid(nextX, nextZ)) {
            directionBlocked = true;
          }
        }

        const levelBlocked = wantsMove && isParkingLevelAccessBlocked(parkingLevel, st.x, st.z, nextX, nextZ);

        const hardCollision =
          wantsMove &&
          !onElevated &&
          !nextElevated &&
          !climbingSecondFloor &&
          !canCarMoveTo(nextX, nextZ, st.rotY, selectedCar, dynamicObstacles, 0, staticObstacles);

        // Allow escape: any move that increases clearance from nearest obstacle
        const escapingDanger =
          currentObs.minDistanceCm <= threshold &&
          nextObs.minDistanceCm > currentObs.minDistanceCm;

        if (
          wantsMove &&
          !directionBlocked &&
          !levelBlocked &&
          (!hardCollision || escapingDanger)
        ) {
          st.x = Math.max(-8.5, Math.min(14.0, nextX));
          st.z = Math.max(-7.0, Math.min(CAR_APPROACH_START_Z + 2, nextZ));
        } else if (wantsMove && (levelBlocked || hardCollision) && !escapingDanger) {
          st.speed = 0;
        }

        const resolved = resolveCarSurfaceY(st.x, st.z, parkingLevel, st.onSecondFloor);
        st.y = resolved.y;
        st.onSecondFloor = resolved.onSecondFloor;

        const moving = Math.abs(st.speed) > 0.05;
        const reversing = st.speed < -0.05;
        const onRampSurface = isOnRamp(st.x, st.z);
        const pitch = onRampSurface ? getRampPitch(st.x, st.z, st.rotY, reversing ? -1 : moving ? 1 : 0) : 0;

        const braking = c.brake || reversing;
        const pub = publishedMotionRef.current;
        const movedEnough =
          Math.abs(st.x - pub.x) > 0.002 ||
          Math.abs(st.y - pub.y) > 0.002 ||
          Math.abs(st.z - pub.z) > 0.002 ||
          Math.abs(st.rotY - pub.rotY) > 0.002 ||
          Math.abs(pitch - pub.pitch) > 0.002 ||
          moving !== pub.moving ||
          reversing !== pub.reversing ||
          braking !== pub.braking;

        if (movedEnough) {
          pub.x = st.x;
          pub.y = st.y;
          pub.z = st.z;
          pub.rotY = st.rotY;
          pub.pitch = pitch;
          pub.moving = moving;
          pub.reversing = reversing;
          pub.braking = braking;
          setCarPosition([st.x, st.y, st.z]);
          setCarRotationY(st.rotY);
          setCarPitch(pitch);
          setIsMoving(moving);
          setIsReversing(reversing);
          setBrakeLights(braking);
        }

        // Sensor HUD can update a bit less often than the car transform.
        if (now - sensorPublishAtRef.current > 50 || movedEnough) {
          sensorPublishAtRef.current = now;
          const obsCheck = readParkingSensors(
            st.x,
            st.z,
            st.rotY,
            rearSensorActive,
            sensorObstacles,
            selectedCar,
            sensorStatics,
            climbLabel,
          );
          setDistanceCm(obsCheck.minDistanceCm);
          setNearestObstacle(obsCheck.nearestObstacle);
          setSideLeftCm(obsCheck.sideLeftCm);
          setSideRightCm(obsCheck.sideRightCm);
          setRearDistCm(obsCheck.rearDistCm);
        }

        if (moving) {
          setPhase('approaching');
        }
      }

      animId = requestAnimationFrame(updatePhysics);
    };

    animId = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(animId);
  }, [scenarioRunning, isParkingActive, threshold, dynamicObstacles, upperDeckDynamicObstacles, selectedCar, parkingLevel]);

  const handleControlChange = useCallback((control: keyof DriveControls, active: boolean) => {
    // Update ref immediately so the rAF loop sees input without waiting for React render.
    controlsRef.current = { ...controlsRef.current, [control]: active };
    setControlsState((prev) => {
      if (prev[control] === active) return prev;
      return { ...prev, [control]: active };
    });
    if (active) {
      setIsParkingActive((prev) => {
        if (!prev) {
          carStateRef.current = {
            x: 0,
            y: 0,
            z: CAR_APPROACH_START_Z,
            rotY: 0,
            speed: 0,
            onSecondFloor: false,
          };
          publishedMotionRef.current = {
            x: 0,
            y: 0,
            z: CAR_APPROACH_START_Z,
            rotY: 0,
            pitch: 0,
            moving: false,
            reversing: false,
            braking: false,
          };
          setCarPosition([0, 0, CAR_APPROACH_START_Z]);
          setCarRotationY(0);
        }
        return true;
      });
    }
  }, []);

  // Stop Car immediately wherever it is located
  const handleStopCar = useCallback(() => {
    scenarioCancelRef.current = true;
    setScenarioRunning(false);
    if (carStateRef.current) {
      carStateRef.current.speed = 0;
    }
    const cleared: DriveControls = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      brake: false,
    };
    controlsRef.current = cleared;
    setControlsState(cleared);
    setIsMoving(false);
    setIsReversing(false);
    setBrakeLights(true);
  }, []);

  // Safe parking validation: active vehicle in safe distance (NOT in danger / distance > threshold)
  const canConfirmParked =
    isParkingActive &&
    !scenarioRunning &&
    !sensorReading.redLed &&
    distanceCm > threshold &&
    parkingLevelMatchesPosition(parkingLevel, carPosition[0], carPosition[2]);

  // Confirm Parked action: locks this vehicle in its current position and saves it permanently to the parked fleet
  const handleConfirmParked = useCallback(async () => {
    if (
      !isParkingActive ||
      scenarioRunning ||
      sensorReading.redLed ||
      distanceCm <= threshold ||
      !parkingLevelMatchesPosition(parkingLevel, carPosition[0], carPosition[2])
    ) {
      return;
    }

    const finalizedCar: ParkedVehicle = {
      id: `parked-${Date.now()}`,
      type: selectedCar,
      position: [carPosition[0], carPosition[1], carPosition[2]],
      rotationY: carRotationY,
    };

    setParkedCars((prev) => [...prev, finalizedCar]);
    setIsParkingActive(false);
    setPhase('parked');
    setTestedParking(true);
    setBrakeLights(true);
    setIsMoving(false);
    setIsReversing(false);

    // Celebration chimes
    playBeep(523, 110);
    await delay(120);
    playBeep(659, 110);
    await delay(120);
    playBeep(784, 240);
  }, [isParkingActive, scenarioRunning, sensorReading.redLed, distanceCm, threshold, parkingLevel, selectedCar, carPosition, carRotationY, playBeep]);

  // Reset function
  const resetCar = useCallback(() => {
    scenarioCancelRef.current = true;
    setScenarioRunning(false);
    setIsParkingActive(false);
    setParkedCars([]);
    setPhase('idle');
    carStateRef.current = {
      x: 0,
      y: 0,
      z: CAR_APPROACH_START_Z,
      rotY: 0,
      speed: 0,
      onSecondFloor: false,
    };
    setCarPosition([0, 0, CAR_APPROACH_START_Z]);
    setCarRotationY(0);
    setCarPitch(0);
    setBrakeLights(false);
    setIsMoving(false);
    setIsReversing(false);
    setGroundGateOpen(false);
    setRampGateOpen(false);
    setDistanceCm(FAR_DISTANCE_CM);
    setNearestObstacle('Clear Path');
    setParkingLevel('ground_floor');
    setCameraPreset('parking_wide');
  }, []);

  // Park a Car: spawns at road start — student drives manually with Forward / Reverse buttons.
  const handleParkCar = useCallback(() => {
    if (scenarioRunning || isParkingActive) return;

    scenarioCancelRef.current = false;
    setIsParkingActive(true);
    setPhase('approaching');
    setCameraPreset('car_follow');

    const startY = getParkingSurfaceY(0, CAR_APPROACH_START_Z);
    carStateRef.current = {
      x: 0,
      y: startY,
      z: CAR_APPROACH_START_Z,
      rotY: 0,
      speed: 0,
      onSecondFloor: false,
    };
    setCarPosition([0, startY, CAR_APPROACH_START_Z]);
    setCarRotationY(0);
    setCarPitch(0);
    setIsMoving(false);
    setIsReversing(false);
    setBrakeLights(false);
    setGroundGateOpen(false);
    setRampGateOpen(false);
    setDistanceCm(FAR_DISTANCE_CM);
    setNearestObstacle('Clear Path');
  }, [scenarioRunning, isParkingActive]);

  const handleMissionComplete = useCallback(() => {
    setShowFinale(true);
  }, []);

  return (
    <div className="diy-simulation-shell relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      {!showFinale ? (
      <div
        ref={containerRef}
        className="relative min-h-0 flex-1 overflow-hidden"
        style={isFullscreen ? { width: '100vw', height: '100vh', background: '#06080f' } : undefined}
      >
        <SimulationFullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
        {isFullscreen && <SimulationCameraHint className="absolute top-12 right-3 z-30" />}

        <ParkingHud
          cameraPreset={cameraPreset}
          onCameraPreset={setCameraPreset}
          lighting={lighting}
          onLighting={setLighting}
          parkingLevel={parkingLevel}
          onParkingLevel={setParkingLevel}
          currentCarType={selectedCar}
          parkedCount={parkedCars.length}
          onParkCar={handleParkCar}
          onConfirmParked={handleConfirmParked}
          canConfirmParked={canConfirmParked}
          onStopCar={handleStopCar}
          onReset={resetCar}
          busy={scenarioRunning}
          isDrivingMode={isParkingActive && !scenarioRunning}
          controlsState={controlsState}
          onControlChange={handleControlChange}
          distanceCm={distanceCm}
          thresholdCm={threshold}
          nearestObstacle={nearestObstacle}
          redLed={sensorReading.redLed}
          greenLed={sensorReading.greenLed}
          blueLed={sensorReading.blueLed}
          buzzerActive={sensorReading.buzzerActive}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          missionReady={testedParking || parkedCars.length > 0 || phase === 'parked'}
          onMissionComplete={handleMissionComplete}
          isParkedSuccessfully={phase === 'parked'}
          showRearSensor={showRearSensor}
          center={
            <div className="relative h-full w-full">
              <ParkingCanvas
                cameraPreset={cameraPreset}
                lighting={lighting}
                groundGateOpen={groundGateOpen}
                rampGateOpen={rampGateOpen}
                isParkingActive={isParkingActive}
                selectedCar={selectedCar}
                carPosition={carPosition}
                carRotationY={carRotationY}
                carPitch={carPitch}
                showRearSensor={showRearSensor}
                brakeLights={brakeLights}
                isMoving={isMoving}
                isReversing={isReversing}
                isParked={phase === 'parked'}
                parkedCars={parkedCars}
                distanceCm={distanceCm}
                redLed={sensorReading.redLed}
                greenLed={sensorReading.greenLed}
                blueLed={sensorReading.blueLed}
                buzzerActive={sensorReading.buzzerActive}
                oledText={sensorReading.oledText}
              />
            </div>
          }
        />
      </div>
      ) : null}

      <SimulationFinale
        visible={showFinale}
        onFinish={() => {
          setShowFinale(false);
          onComplete?.();
        }}
      />
    </div>
  );
}
