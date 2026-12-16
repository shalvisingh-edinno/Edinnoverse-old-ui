'use client';

import dynamic from 'next/dynamic';
import { Class7DiyLabScreen } from '@/components/LMS/Class7DiyLabScreen';
import {
  getClass10ProjectByLabRoute,
  type Class10LabRoute,
} from '@/lib/class10-diy-projects';
import type { DiyProjectConfig } from '@/features/diy/registry/types';
import { getDiyModelsFolder, setUseOptimizedModels } from '@/features/diy/shared/models';
import { DiyAssemblyChunkLoader } from '@/features/diy/shared/DiyLabChunkLoaders';
import { createClass9BlockLab } from '@/features/diy/class-9/shared/createClass9BlockLab';
import { smartSeedSortingQuiz, smartSeedSortingStory } from './smart-seed-sorting/content';
import { buildSmartSeedSortingBlockConfig } from './smart-seed-sorting/part-b-block-programming/blocks';
import { SmartSeedSimulation } from './smart-seed-sorting/part-c-simulation/SmartSeedSimulation';
import { smartFloorCleaningQuiz, smartFloorCleaningStory } from './smart-floor-cleaning/content';
import { buildSmartFloorCleaningBlockConfig } from './smart-floor-cleaning/part-b-block-programming/blocks';
import { SmartFloorSimulation } from './smart-floor-cleaning/part-c-simulation/SmartFloorSimulation';
import { smartCarWiperQuiz, smartCarWiperStory } from './smart-car-wiper/content';
import { buildSmartCarWiperBlockConfig } from './smart-car-wiper/part-b-block-programming/blocks';
import { SmartWiperSimulation } from './smart-car-wiper/part-c-simulation/SmartWiperSimulation';
import { fireResponseQuiz, fireResponseStory } from './fire-response-robot/content';
import { buildFireResponseBlockConfig } from './fire-response-robot/part-b-block-programming/blocks';
import { FireResponseSimulation } from './fire-response-robot/part-c-simulation/FireResponseSimulation';
import { smartSatelliteLandingQuiz, smartSatelliteLandingStory } from './smart-satellite-landing/content';
import { buildSmartSatelliteLandingBlockConfig } from './smart-satellite-landing/part-b-block-programming/blocks';
import { SatelliteLandingSimulation } from './smart-satellite-landing/part-c-simulation/SatelliteLandingSimulation';
import { foodDeliveryRobotQuiz, foodDeliveryRobotStory } from './food-delivery-robot/content';
import { buildFoodDeliveryBlockConfig } from './food-delivery-robot/part-b-block-programming/blocks';
import { FoodDeliverySimulation } from './food-delivery-robot/part-c-simulation/FoodDeliverySimulation';
import { smartPulseRateQuiz, smartPulseRateStory } from './smart-pulse-rate-monitoring/content';
import { buildSmartPulseRateBlockConfig } from './smart-pulse-rate-monitoring/part-b-block-programming/blocks';
import { PulseRateSimulation } from './smart-pulse-rate-monitoring/part-c-simulation/PulseRateSimulation';

setUseOptimizedModels(true);

function withChunkReload<T>(loader: () => Promise<T>): () => Promise<T> {
  return async () => {
    try {
      return await loader();
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      const message = err instanceof Error ? err.message : String(err);
      if (
        typeof window !== 'undefined' &&
        (name === 'ChunkLoadError' || /Loading chunk [\w-]+ failed/i.test(message))
      ) {
        window.location.reload();
        return new Promise(() => undefined) as Promise<T>;
      }
      throw err;
    }
  };
}

const SHARED_PARTS: DiyProjectConfig['parts'] = [
  { id: 'partA', label: 'Assemble' },
  { id: 'partB', label: 'Coding' },
  { id: 'partC', label: 'Simulation' },
];

const PROJECT_CONFIGS: Record<Class10LabRoute, DiyProjectConfig> = {
  class10agritech: {
    id: 'smart-seed-sorting',
    classLevel: 10,
    title: 'DIY Lab — Smart Seed Sorting Machine',
    emoji: '🌱',
    subtitle: 'Arduino Uno · Color Sensor · Servo · OLED · LED · Buzzer',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 18 connections are correct. The color sensor, servo, OLED, LED, and buzzer are wired to the Arduino Uno.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '🌱',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Smart Seed Sorting Machine.',
        messageLines: [
          'Every wire matches the circuit table: color sensor S0–S3 on D4–D7 and OUT on D2, OLED on A4/A5, servo signal on D9, LED on D10, and buzzer on D11.',
          'Next, place each line of the Smart Seed Sorting sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Smart Seed Sorting Machine.',
        messageLines: [
          'The sketch reads each seed color, shows it on the OLED, beeps, and turns the servo gate.',
          'Open the simulation to sort the batch.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
  class10smartinfra: {
    id: 'smart-floor-cleaning',
    classLevel: 10,
    title: 'DIY Lab — Smart Floor Cleaning Robot',
    emoji: '🤖',
    subtitle: 'Arduino Uno · Ultrasonic · L293D · DC Motors · OLED · LED · Buzzer',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 20 connections are correct. The ultrasonic sensor, OLED, LED, buzzer, DC motor, and L293D are wired to the Arduino Uno.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '🤖',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Smart Floor Cleaning Robot.',
        messageLines: [
          'Every wire matches the circuit table: ultrasonic on D9 and D10, OLED VCC on D7 with SDA/SCL on A4/A5, LED on D11, buzzer on D12, and the L293D inputs on D2–D5.',
          'Next, place each line of the Smart Floor Cleaning Robot sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Smart Floor Cleaning Robot.',
        messageLines: [
          'The sketch measures the space ahead, shows the distance, and turns the motors when an obstacle is closer than 20 cm.',
          'Open the simulation to finish the mission.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
  class10mobility: {
    id: 'smart-car-wiper',
    classLevel: 10,
    title: 'DIY Lab — Smart Car Wiper System',
    emoji: '🌧️',
    subtitle: 'Arduino Uno · Rain Sensor · Two Servos · OLED',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 13 connections are correct. The rain sensor, both servo wipers, and the OLED are wired to the Arduino Uno.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '🌧️',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Smart Car Wiper System.',
        messageLines: [
          'Every wire matches the circuit table: rain sensor on A0, OLED on A4/A5, left wiper signal on D9, and right wiper signal on D10.',
          'Next, place each line of the Smart Car Wiper sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Smart Car Wiper System.',
        messageLines: [
          'The sketch reads the rain sensor, shows the windshield status on the OLED, and sweeps both servos when rain is detected.',
          'Open the simulation to finish the mission.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
  class10defence: {
    id: 'fire-response-robot',
    classLevel: 10,
    title: 'DIY Lab — Autonomous Fire Response Robot',
    emoji: '🔥',
    subtitle: 'Arduino Uno · Flame Sensor · Servo · Relay · Water Pump · L293D · LED · Buzzer',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 21 connections are correct. The flame sensor, nozzle servo, relay, buzzer, LED, L293D, and water pump are wired.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '🔥',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Autonomous Fire Response Robot.',
        messageLines: [
          'Every wire matches the circuit table: flame sensor on D2, L293D on D3–D6, nozzle servo on D9, relay on D10, LED on D11, buzzer on D12, and the pump through the relay NO terminal.',
          'Next, place each line of the Autonomous Fire Response Robot sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Autonomous Fire Response Robot.',
        messageLines: [
          'The sketch watches the flame sensor, raises the LED and buzzer alert, drives toward the fire, and sweeps the nozzle while the relay runs the pump.',
          'Open the simulation to finish the mission.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
  class10aerospace: {
    id: 'smart-satellite-landing',
    classLevel: 10,
    title: 'DIY Lab — Smart Satellite Landing Guidance',
    emoji: '🛰️',
    subtitle: 'Arduino Uno · Ultrasonic · Four Servos · OLED · Buzzer',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 22 connections are correct. The ultrasonic sensor, OLED, buzzer, and all four landing-leg servos are wired to the Arduino Uno.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '🛰️',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Smart Satellite Landing Guidance system.',
        messageLines: [
          'Every wire matches the circuit table: ultrasonic Trig on D2 and Echo on D3, OLED on A4/A5, buzzer on D11, and the four landing-leg servos on D5, D6, D9, and D10.',
          'Next, place each line of the Smart Satellite Landing Guidance sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Smart Satellite Landing Guidance system.',
        messageLines: [
          'The sketch measures the distance to the surface, shows it on the OLED, and when the ground is within 10 cm it sounds the buzzer and moves all four landing legs to 45°.',
          'Open the simulation to finish the mission.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
  class10it: {
    id: 'food-delivery-robot',
    classLevel: 10,
    title: 'DIY Lab — Food Delivery Robot',
    emoji: '🍽️',
    subtitle: 'Arduino Uno · OLED · Two IR Sensors · L293D · 2WD Chassis',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 16 connections are correct. Both IR sensors, the OLED, and the L293D motor driver are wired to the Arduino Uno on the 2WD chassis.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '🍽️',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Food Delivery Robot.',
        messageLines: [
          'Every wire matches the circuit table: left IR OUT on D2, right IR OUT on D3, OLED SDA/SCL on A4/A5, and the L293D inputs M1a, M1b, M2a, M2b on D4–D7.',
          'Next, place each line of the Food Delivery Robot sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Food Delivery Robot.',
        messageLines: [
          'The sketch shows the table number, customer name, and order on the OLED, follows the marked route with both IR sensors, and shows "Order Delivered Successfully" when the route ends.',
          'Open the simulation to start the delivery shift.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
  class10health: {
    id: 'smart-pulse-rate-monitoring',
    classLevel: 10,
    title: 'DIY Lab — Smart Pulse Rate Monitoring System',
    emoji: '💓',
    subtitle: 'Arduino Uno · OLED · Pulse Sensor · IR Sensor · LED · Buzzer',
    completionTitle: 'Circuit Complete!',
    completionDescription:
      'All 14 connections are correct. The IR sensor, pulse sensor, OLED, LED, and buzzer are wired to the Arduino Uno.',
    parts: SHARED_PARTS,
    journey: {
      assembly: {
        emoji: '💓',
        headline: 'Great job, innovator!',
        title: 'You have successfully assembled the Smart Pulse Rate Monitoring System.',
        messageLines: [
          'Every wire matches the circuit table: IR sensor OUT on D2, pulse sensor signal on A0, OLED SDA/SCL on A4/A5, LED on D8, and buzzer on D9.',
          'Next, place each line of the Smart Pulse Rate Monitoring sketch.',
        ],
        primaryCta: 'Continue to Coding',
      },
      blockProgramming: {
        emoji: '💻',
        headline: 'Amazing job!',
        title: 'You have programmed the Smart Pulse Rate Monitoring System.',
        messageLines: [
          'The sketch counts a lap each time the IR sensor sees a participant pass, shows the laps and pulse rate on the OLED, and turns on the LED and buzzer when the pulse is above 100 BPM.',
          'Open the simulation to run the monitoring sessions.',
        ],
        primaryCta: 'Continue to Simulation',
      },
    },
  },
};

export function createClass10ProjectLabScreen(labRoute: Class10LabRoute) {
  const project = getClass10ProjectByLabRoute(labRoute)!;
  const config = PROJECT_CONFIGS[labRoute];
  const AssemblyLab = dynamic(
    withChunkReload(() => {
      if (labRoute === 'class10smartinfra') {
        return import('@/components/Class10DIY/WiringLabSmartFloorCleaning');
      }
      if (labRoute === 'class10mobility') {
        return import('@/components/Class10DIY/WiringLabSmartCarWiper');
      }
      if (labRoute === 'class10defence') {
        return import('@/components/Class10DIY/WiringLabFireResponseRobot');
      }
      if (labRoute === 'class10aerospace') {
        return import('@/components/Class10DIY/WiringLabSmartSatelliteLanding');
      }
      if (labRoute === 'class10it') {
        return import('@/components/Class10DIY/WiringLabFoodDeliveryRobot');
      }
      if (labRoute === 'class10health') {
        return import('@/components/Class10DIY/WiringLabSmartPulseRate');
      }
      return import('@/components/Class10DIY/WiringLabSmartSeedSorting');
    }),
    { ssr: false, loading: () => <DiyAssemblyChunkLoader /> },
  );

  const CodingLab =
    labRoute === 'class10smartinfra'
      ? createClass9BlockLab({
          accent: '#0284c7',
          title: 'Smart Floor Cleaning Robot',
          storageKey: 'class10-blocks-smart-floor-cleaning',
          successMessage: '✅ Correct! The Smart Floor Cleaning Robot sketch matches every line.',
          buildConfig: buildSmartFloorCleaningBlockConfig,
        })
      : labRoute === 'class10mobility'
        ? createClass9BlockLab({
            accent: '#f97316',
            title: 'Smart Car Wiper System',
            storageKey: 'class10-blocks-smart-car-wiper',
            successMessage: '✅ Correct! The Smart Car Wiper sketch matches every line.',
            buildConfig: buildSmartCarWiperBlockConfig,
          })
        : labRoute === 'class10defence'
          ? createClass9BlockLab({
              accent: '#ef4444',
              title: 'Autonomous Fire Response Robot',
              storageKey: 'class10-blocks-fire-response-robot',
              successMessage: '✅ Correct! The Autonomous Fire Response Robot sketch matches every line.',
              buildConfig: buildFireResponseBlockConfig,
            })
          : labRoute === 'class10aerospace'
            ? createClass9BlockLab({
                accent: '#6366f1',
                title: 'Smart Satellite Landing Guidance',
                storageKey: 'class10-blocks-smart-satellite-landing',
                successMessage: '✅ Correct! The Smart Satellite Landing Guidance sketch matches every line.',
                buildConfig: buildSmartSatelliteLandingBlockConfig,
              })
            : labRoute === 'class10it'
              ? createClass9BlockLab({
                  accent: '#14b8a6',
                  title: 'Food Delivery Robot',
                  storageKey: 'class10-blocks-food-delivery-robot',
                  successMessage: '✅ Correct! The Food Delivery Robot sketch matches every line.',
                  buildConfig: buildFoodDeliveryBlockConfig,
                })
            : labRoute === 'class10health'
              ? createClass9BlockLab({
                  accent: '#e11d48',
                  title: 'Smart Pulse Rate Monitoring System',
                  storageKey: 'class10-blocks-smart-pulse-rate-monitoring',
                  successMessage: '✅ Correct! The Smart Pulse Rate Monitoring sketch matches every line.',
                  buildConfig: buildSmartPulseRateBlockConfig,
                })
            : createClass9BlockLab({
                accent: '#43a047',
                title: 'Smart Seed Sorting Machine',
                storageKey: 'class10-blocks-smart-seed-sorting',
                successMessage: '✅ Correct! The Smart Seed Sorting sketch matches every line.',
                buildConfig: buildSmartSeedSortingBlockConfig,
              });

  const SimulationLab =
    labRoute === 'class10smartinfra'
      ? SmartFloorSimulation
      : labRoute === 'class10mobility'
        ? SmartWiperSimulation
        : labRoute === 'class10defence'
          ? FireResponseSimulation
          : labRoute === 'class10aerospace'
            ? SatelliteLandingSimulation
            : labRoute === 'class10it'
              ? FoodDeliverySimulation
              : labRoute === 'class10health'
                ? PulseRateSimulation
                : SmartSeedSimulation;
  const problemStory =
    labRoute === 'class10smartinfra'
      ? smartFloorCleaningStory
      : labRoute === 'class10mobility'
        ? smartCarWiperStory
        : labRoute === 'class10defence'
          ? fireResponseStory
          : labRoute === 'class10aerospace'
            ? smartSatelliteLandingStory
            : labRoute === 'class10it'
              ? foodDeliveryRobotStory
              : labRoute === 'class10health'
                ? smartPulseRateStory
                : smartSeedSortingStory;
  const preAssemblyQuiz =
    labRoute === 'class10smartinfra'
      ? smartFloorCleaningQuiz
      : labRoute === 'class10mobility'
        ? smartCarWiperQuiz
        : labRoute === 'class10defence'
          ? fireResponseQuiz
          : labRoute === 'class10aerospace'
            ? smartSatelliteLandingQuiz
            : labRoute === 'class10it'
              ? foodDeliveryRobotQuiz
              : labRoute === 'class10health'
                ? smartPulseRateQuiz
                : smartSeedSortingQuiz;

  function Class10ProjectLabScreen({ onBack }: { onBack: () => void }) {
    return (
      <Class7DiyLabScreen
        onBack={onBack}
        emoji={config.emoji}
        title={config.title}
        subtitle={config.subtitle}
        projectNum={project.projectNum}
        completionTitle={config.completionTitle}
        completionDescription={config.completionDescription}
        parts={config.parts}
        journey={config.journey}
        problemStory={problemStory}
        preAssemblyQuiz={preAssemblyQuiz}
        AssemblyLab={AssemblyLab}
        BlockProgrammingLab={CodingLab}
        SimulationLab={SimulationLab}
        wiringSessionKey={project.wiringSessionKey}
        modelsFolder={getDiyModelsFolder(labRoute)}
      />
    );
  }

  return Class10ProjectLabScreen;
}
