import type { PlacedBlock, SimBehavior } from '../../block-programming/types';
import type { ArduinoExecutionResult, ProjectRuntimeAdapter, SensorInputMap } from '../config/projectDeploymentTypes';
import { resolveMoistureThresholdState, roundedMoisture } from './moistureThreshold';

export type { LedVisualState } from '../arduino/ledState';
export { resolveLedVisualState, ledVisualLabel } from '../arduino/ledState';

export function createBlockProgramRuntime(options: {
  sensorPin: string;
  ledPin: number;
  dryOledText?: string;
  wetOledText?: string;
  incompleteHint: string;
  /**
   * Class 6 soil style: treat the environment moisture % as an inverted analogRead
   * and turn the LED ON when `sensorValue > threshold` (dry soil = high reading).
   */
  analogAboveThreshold?: boolean;
}): ProjectRuntimeAdapter {
  return {
    mapSensorInputs: (raw) => raw,

    executeLoop(
      inputs,
      threshold,
      loopBlocks,
      getSimBehavior,
      isSimEffective,
    ): ArduinoExecutionResult {
      const behavior = getSimBehavior(loopBlocks);
      const programReady = isSimEffective(behavior);
      const moisture = inputs.soil_moisture ?? 0;
      const rounded = roundedMoisture(moisture);

      if (!programReady) {
        return {
          pins: { [`D${options.ledPin}`]: 0, [options.sensorPin]: rounded },
          oledText: 'Program incomplete',
          trace: [options.incompleteHint],
          programReady: false,
          behavior,
          outputs: { ledOn: false, buzzerOn: false },
        };
      }

      const trace: string[] = [];
      let ledOn = false;
      let oledText = '---';

      if (options.analogAboveThreshold) {
        // Classic Arduino soil moisture: dry soil → high analog reading.
        const sensorValue = Math.round((1 - Math.min(100, Math.max(0, moisture)) / 100) * 1023);
        const isDry = sensorValue > threshold;

        if (behavior.hasRead) {
          trace.push(`sensorValue = analogRead(${options.sensorPin}) → ${sensorValue}`);
          trace.push(`Serial.println(sensorValue)`);
        }
        if (behavior.hasIfDry) {
          trace.push(`if (sensorValue > ${threshold}) → ${isDry ? 'TRUE' : 'FALSE'}`);
          if (isDry) {
            if (behavior.hasLedOn) {
              ledOn = true;
              trace.push(`digitalWrite(${options.ledPin}, HIGH)`);
              trace.push('buzzer ON — soil too dry');
            }
            oledText = options.dryOledText ?? 'Soil Dry!';
          } else {
            if (behavior.hasElseWet) {
              trace.push('else → soil moist');
            }
            if (behavior.hasLedOff || behavior.hasElseWet) {
              ledOn = false;
              trace.push(`digitalWrite(${options.ledPin}, LOW)`);
            }
            oledText = options.wetOledText ?? 'Soil Wet';
          }
          if (behavior.hasOledDry || behavior.hasOledOk) {
            trace.push(`OLED: "${oledText}"`);
          }
        }
      } else {
        const state = resolveMoistureThresholdState(moisture, threshold);
        const { below: belowThreshold } = state;
        /** IF_DRY: `if (moistureVal < THRESHOLD)` — soil too dry. */
        const isDry = belowThreshold;

        if (behavior.hasRead) {
          trace.push(`analogRead(${options.sensorPin}) → moistureVal = ${rounded}`);
        }

        if (behavior.hasIfDry) {
          trace.push(`THRESHOLD = ${state.threshold}`);
          trace.push(`if (moistureVal < THRESHOLD) → ${isDry ? 'TRUE' : 'FALSE'}`);
          if (isDry) {
            if (behavior.hasLedOn) {
              ledOn = true;
              trace.push(`digitalWrite(${options.ledPin}, HIGH)`);
              trace.push('buzzer ON — soil too dry');
            }
            oledText = options.dryOledText ?? 'Soil Dry!';
            trace.push(`OLED: "${oledText}"`);
          } else {
            if (behavior.hasElseWet) {
              trace.push('else → soil moist enough');
            }
            if (behavior.hasLedOff || behavior.hasElseWet) {
              ledOn = false;
              trace.push(`digitalWrite(${options.ledPin}, LOW)`);
            }
            if (behavior.hasOledOk) {
              oledText = options.wetOledText ?? 'Soil Wet';
              trace.push(`OLED: "${oledText}"`);
            } else if (behavior.hasElseWet) {
              oledText = options.wetOledText ?? 'Soil Wet';
            }
          }
        }
      }

      const delayBlock = loopBlocks.find((b) => b.type.startsWith('DELAY_'));
      const delayMs = delayBlock ? parseInt(delayBlock.type.replace('DELAY_', ''), 10) : 0;
      if (delayMs > 0) trace.push(`delay(${delayMs})`);

      return {
        pins: {
          [`D${options.ledPin}`]: ledOn ? 1 : 0,
          [options.sensorPin]: rounded,
        },
        oledText,
        trace,
        programReady: true,
        behavior,
        outputs: { ledOn, buzzerOn: ledOn },
      };
    },
  };
}

/** Ultrasonic distance alert — IF distance < threshold → LED + buzzer */
export function createDistanceAlertRuntime(options: {
  trigPin: number;
  echoPin: number;
  ledPin: number;
  buzzerPin: number;
  incompleteHint: string;
}): ProjectRuntimeAdapter {
  return {
    mapSensorInputs: (raw) => raw,

    executeLoop(
      inputs,
      threshold,
      loopBlocks,
      getSimBehavior,
      isSimEffective,
    ): ArduinoExecutionResult {
      const behavior = getSimBehavior(loopBlocks);
      const programReady = isSimEffective(behavior);
      const distance = inputs.distance_cm ?? 999;
      const rounded = Math.round(distance);
      const isClose = distance < threshold;
      const types = loopBlocks.map((b) => b.type);
      const hasBuzzerOff = types.includes('BUZZER_OFF');

      if (!programReady) {
        return {
          pins: {
            [`D${options.trigPin}`]: 0,
            [`D${options.echoPin}`]: 0,
            [`D${options.ledPin}`]: 0,
            [`D${options.buzzerPin}`]: 0,
          },
          oledText: 'Program incomplete',
          trace: [options.incompleteHint],
          programReady: false,
          behavior,
          outputs: { ledOn: false, buzzerOn: false },
        };
      }

      const trace: string[] = [];
      let ledOn = false;
      let buzzerOn = false;

      if (behavior.hasRead) {
        trace.push(`ultrasonic pulse → distance = ${rounded} cm`);
      }

      if (behavior.hasIfDry) {
        if (isClose) {
          trace.push(`if (distance < ${threshold}) → TRUE`);
          if (behavior.hasLedOn) {
            ledOn = true;
            trace.push(`digitalWrite(${options.ledPin}, HIGH)`);
          }
          if (behavior.hasBuzzerOn) {
            buzzerOn = true;
            trace.push(`digitalWrite(${options.buzzerPin}, HIGH)`);
          }
        } else {
          trace.push(`else → distance ${rounded} cm ≥ ${threshold} cm`);
          if (behavior.hasLedOff) {
            ledOn = false;
            trace.push(`digitalWrite(${options.ledPin}, LOW)`);
          }
          if (hasBuzzerOff || behavior.hasBuzzerOn) {
            buzzerOn = false;
            trace.push(`digitalWrite(${options.buzzerPin}, LOW)`);
          }
        }
      }

      const delayBlock = loopBlocks.find((b) => b.type.startsWith('DELAY_'));
      const delayMs = delayBlock ? parseInt(delayBlock.type.replace('DELAY_', ''), 10) : 0;
      if (delayMs > 0) trace.push(`delay(${delayMs})`);

      return {
        pins: {
          [`D${options.trigPin}`]: 1,
          [`D${options.echoPin}`]: rounded,
          [`D${options.ledPin}`]: ledOn ? 1 : 0,
          [`D${options.buzzerPin}`]: buzzerOn ? 1 : 0,
        },
        oledText: isClose ? 'Obstacle!' : 'Clear',
        trace,
        programReady: true,
        behavior,
        outputs: { ledOn, buzzerOn },
      };
    },
  };
}

export function runArduinoLoop(
  runtime: ProjectRuntimeAdapter,
  rawInputs: SensorInputMap,
  threshold: number,
  loopBlocks: PlacedBlock[],
  getSimBehavior: (blocks: PlacedBlock[]) => SimBehavior,
  isSimEffective: (b: SimBehavior) => boolean,
): ArduinoExecutionResult {
  const inputs = runtime.mapSensorInputs(rawInputs);
  return runtime.executeLoop(inputs, threshold, loopBlocks, getSimBehavior, isSimEffective);
}
