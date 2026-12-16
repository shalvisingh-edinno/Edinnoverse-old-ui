/**
 * Class 8 Chapter 8 DIY content from "Grade 8 Chapter 8 Simulations Story".
 * Lab routing keys match LMS titles; display titles come from API when opening a chapter project.
 */
import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { Class8CircuitAssemblyConfig } from '../shared/circuitTypes';
import type { Class8FinaleConfig } from '../shared/Class8SimulationFinale';
import type { Class8LabRoute } from '@/lib/class8-diy-projects';

export interface Class8ProjectContent {
  labRoute: Class8LabRoute;
  story: DiyProblemStoryConfig;
  quiz: DiyPreAssemblyQuizConfig;
  circuit: Class8CircuitAssemblyConfig;
  finale: Class8FinaleConfig;
}

function storyImg(folder: string, scene: 1 | 2 | 3 | 4) {
  return `/assets/problem-story/${folder}/scene-${scene}.png`;
}

const rainwaterImages = {
  s1: storyImg('rainwater-tank-monitoring', 1),
  s2: storyImg('rainwater-tank-monitoring', 2),
  s3: storyImg('rainwater-tank-monitoring', 3),
  s4: storyImg('rainwater-tank-monitoring', 4),
  problemStatement: `/assets/problem-story/rainwater-tank-monitoring/problem-statement-v1.png`,
} as const;

const drainageImages = {
  s1: storyImg('smart-drainage-monitoring', 1),
  s2: storyImg('smart-drainage-monitoring', 2),
  s3: storyImg('smart-drainage-monitoring', 3),
  s4: storyImg('smart-drainage-monitoring', 4),
  problemStatement: `/assets/problem-story/smart-drainage-monitoring/problem-statement-v1.png`,
} as const;

const engineImages = {
  s1: storyImg('engine-overheating-warning', 1),
  s2: storyImg('engine-overheating-warning', 2),
  s3: storyImg('engine-overheating-warning', 3),
  s4: storyImg('engine-overheating-warning', 4),
  problemStatement: `/assets/problem-story/engine-overheating-warning/problem-statement-v1.png`,
} as const;

const floodImages = {
  s1: storyImg('flood-level-monitoring', 1),
  s2: storyImg('flood-level-monitoring', 2),
  s3: storyImg('flood-level-monitoring', 3),
  s4: storyImg('flood-level-monitoring', 4),
  problemStatement: `/assets/problem-story/flood-level-monitoring/problem-statement-v1.png`,
} as const;

const radarImages = {
  s1: storyImg('aircraft-b-scope-radar', 1),
  s2: storyImg('aircraft-b-scope-radar', 2),
  s3: storyImg('aircraft-b-scope-radar', 3),
  s4: storyImg('aircraft-b-scope-radar', 4),
  problemStatement: `/assets/problem-story/aircraft-b-scope-radar/problem-statement-v1.png`,
} as const;

const colorImages = {
  s1: storyImg('color-sorting-machine', 1),
  s2: storyImg('color-sorting-machine', 2),
  s3: storyImg('color-sorting-machine', 3),
  s4: storyImg('color-sorting-machine', 4),
  problemStatement: `/assets/problem-story/color-sorting-machine/problem-statement-v1.png`,
} as const;

const dripImages = {
  s1: storyImg('smart-drip-level-monitoring', 1),
  s2: storyImg('smart-drip-level-monitoring', 2),
  s3: storyImg('smart-drip-level-monitoring', 3),
  s4: storyImg('smart-drip-level-monitoring', 4),
  problemStatement: `/assets/problem-story/smart-drip-level-monitoring/problem-statement-v1.png`,
} as const;

export const CLASS_8_PROJECT_CONTENT: Record<Class8LabRoute, Class8ProjectContent> = {
  class8agritech: {
    labRoute: 'class8agritech',
    story: {
      storyTitle: 'The Rain That Slipped Away',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: rainwaterImages.problemStatement,
      scenes: [
        {
          id: 'courtyard-guess',
          sceneNumber: 1,
          title: 'Every Drop Counts',
          imageUrl: rainwaterImages.s1,
          narration:
            '"In Riya\'s village, rain comes for only a few weeks each year." Her father collects every drop from the polyhouse roof into a covered tank. It is the only clean water his seedlings will get for months. But the tank is closed, so the only way to check it is to lift the heavy lid and guess.',
        },
        {
          id: 'dry-and-flood',
          sceneNumber: 2,
          title: 'Lost in the Night, Dry by Summer',
          imageUrl: rainwaterImages.s2,
          narration:
            'One night, heavy rain filled the tank in just a few hours. No one knew. The extra water overflowed into the seedling beds instead of being sent to the farm pond, and thousands of liters were lost. Months later, the family watered generously, not knowing how little was left, and the tank ran dry two weeks before the next rain.',
        },
        {
          id: 'oled-idea',
          sceneNumber: 3,
          title: "Riya's Idea",
          imageUrl: rainwaterImages.s3,
          narration:
            "Riya realized the tank needed to speak for itself. A live display could show exactly how much water was left, so they could plan each day's watering. A warning before the tank filled would give them time to switch the valve to the farm pond, so not a single drop would slip away.",
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: "Riya's family stores rainwater in a covered tank to water their nursery seedlings through the dry months, but they cannot see how full it is. During heavy monsoon rain, the tank fills unnoticed and overflows. Precious water is lost and the seedling beds are flooded, because no one switches the inlet to the farm pond in time. In summer, without knowing the level, they use water too quickly, and the tank runs dry before the next rain.",
        studentChallenge:
          "Build a Rainwater Tank Monitoring System using an Arduino Uno and an ultrasonic sensor, so the OLED display always shows the live water level, and an LED and buzzer warns the moment the tank nears full. This gives Riya's family time to divert extra rainwater to the farm pond, and a clear reading to plan their watering until the next rain.",
        highlightTerms: [
          { term: 'Rainwater Tank Monitoring System', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'OLED display', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'Your Rainwater Tank Monitoring System will help the school react faster than a guess — measuring the exact water level and showing it on a display so no one has to tap the tank wall to check.',
      introLine:
        'Before you start building, let’s quickly check how well you understand why measuring water level accurately matters for smart water management.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Rainwater Tank Monitoring System.',
    },
    circuit: {
      title: 'Rainwater Tank Monitoring — Circuit Guide',
      components: ['Ultrasonic Sensor', 'OLED', 'Red LED', 'Buzzer', 'Jumper Wires', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'Sensor VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Sensor GND', to: 'Arduino GND' },
        { id: '3', from: 'Sensor Trig', to: 'Arduino D9' },
        { id: '4', from: 'Sensor Echo', to: 'Arduino D10' },
        { id: '5', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '6', from: 'OLED GND', to: 'Arduino GND' },
        { id: '7', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '8', from: 'OLED SCL', to: 'Arduino A5' },
        { id: '9', from: 'LED Long Leg', to: 'Arduino D13' },
        { id: '10', from: 'LED Short Leg', to: 'Arduino GND' },
        { id: '11', from: 'Buzzer +', to: 'Arduino D7' },
        { id: '12', from: 'Buzzer −', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'Happy Ending',
        imageUrl: rainwaterImages.s4,
        narration:
          'With no electricity, every drop of rain mattered. The tank warned when it was too full and when it was running low, and not a single drop went to waste.',
      },
      messageLines: [
        'With no electricity, every drop of rain mattered. The tank warned when it was too full and when it was running low, and not a single drop went to waste.',
      ],
    },
  },

  class8smartinfra: {
    labRoute: 'class8smartinfra',
    story: {
      storyTitle: 'A Drain That Finally Speaks',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: drainageImages.problemStatement,
      scenes: [
        {
          id: 'unwatched-drain',
          sceneNumber: 1,
          title: 'A Drain Nobody Watches',
          imageUrl: drainageImages.s1,
          narration:
            "Every monsoon, the drainage channel along Mr. Verma's society road quietly did its job — until it didn't. No one checked it once the rain started; it was just assumed to be working.",
        },
        {
          id: 'flooded-road',
          sceneNumber: 2,
          title: 'Water Where Cars Used to Drive',
          imageUrl: drainageImages.s2,
          narration:
            'By the time anyone noticed, the blocked drain had already overflowed onto the road, stalling a car and leaving residents to find out only through a complaint message — hours after the flooding began.',
        },
        {
          id: 'watching-drain',
          sceneNumber: 3,
          title: "Mr. Verma's Plan for a Watching Drain",
          imageUrl: drainageImages.s3,
          narration:
            'Mr. Verma realized the drain needed to report on itself. A system that could sense rain and rising water now they occurred — and sound an alarm before the road flooded — would give the maintenance team a head starts instead of a complaint.',
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: "Every monsoon, the drainage channel in Mr. Verma's housing society gets blocked with debris and overflows onto the road, but no one notices until cars are already stalled in the flooded stretch. Residents only learn about it through complaint messages sent hours after the water started rising, leaving the maintenance team with no time to act early.",
        studentChallenge:
          "Build a Smart Drainage Monitoring System using an Arduino Uno, a rain drop sensor, and an ultrasonic sensor, so that when rain is detected and the water level inside the drainage channel rises toward an unsafe limit, a buzzer sounds an immediate warning — giving Mr. Verma's maintenance team a head starts before the road floods.",
        highlightTerms: [
          { term: 'Smart Drainage Monitoring System', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'rain drop sensor', className: 'font-bold' },
          { term: 'ultrasonic sensor', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'Your Smart Drainage Monitoring System will help the society react faster than a complaint message — sensing rain and rising water together and sounding an alarm before the road ever floods.',
      introLine:
        'Before you start building, let’s quickly check how well you understand why sensing both rainfall and water level matters for keeping city infrastructure safe.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Smart Drainage Monitoring System.',
    },
    circuit: {
      title: 'Smart Drainage Monitoring — Circuit Guide',
      components: ['Rain Drop Sensor', 'Ultrasonic Sensor', 'Buzzer', 'Jumper Wires', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'Rain Sensor VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Rain Sensor GND', to: 'Arduino GND' },
        { id: '3', from: 'Rain Sensor AO', to: 'Arduino A0' },
        { id: '4', from: 'Ultrasonic VCC', to: 'Arduino 5V' },
        { id: '5', from: 'Ultrasonic GND', to: 'Arduino GND' },
        { id: '6', from: 'Ultrasonic Trig', to: 'Arduino D9' },
        { id: '7', from: 'Ultrasonic Echo', to: 'Arduino D10' },
        { id: '8', from: 'Buzzer +', to: 'Arduino D7' },
        { id: '9', from: 'Buzzer −', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'The Drain That Warns in Time',
        imageUrl: drainageImages.s4,
        narration:
          "This time, the drain spoke up before the road went underwater. Mr. Verma's team cleared the blockage in time, and what used to be an overflowing road and an angry WhatsApp thread became just another rainy afternoon.",
      },
      messageLines: [
        "Excellent work, innovator! You've turned Mr. Verma's flooded road into a drainage channel that warns the society before the water ever reaches the surface.",
        'With your Smart Drainage Monitoring System, a rain drops sensor, an ultrasonic sensor, and a buzzer now work together to catch the danger early — exactly how smart infrastructure prevents small blockages from becoming big floods.',
      ],
    },
  },

  class8mobility: {
    labRoute: 'class8mobility',
    story: {
      storyTitle: 'The Highway Stop Nobody Planned',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: engineImages.problemStatement,
      scenes: [
        {
          id: 'long-drive',
          sceneNumber: 1,
          title: 'A Long Drive, a Distracted Cabin',
          imageUrl: engineImages.s1,
          narration:
            'Deep into a summer highway trip, Mrs. Kapoor was focused on the road and her children\'s chatter. The small temperature needle on the dashboard of her old car was the last thing on her mind, and it had no way to call for her attention.',
        },
        {
          id: 'smell-stop',
          sceneNumber: 2,
          title: 'The Smell Before the Stop',
          imageUrl: engineImages.s2,
          narration:
            'By the time the smell reached her, the engine was already overheating. She had to stop wherever she could, on a narrow shoulder with traffic speeding by, instead of choosing a safe spot in advance.',
        },
        {
          id: 'clearer-warning',
          sceneNumber: 3,
          title: 'Planning a Clearer Warning',
          imageUrl: engineImages.s3,
          narration:
            "While they waited for the engine to cool, Aarav had an idea. The needle only showed the temperature, and only if someone looked at it. The car needed to speak up on its own, with a live temperature reading and a clear early warning, so the next hot afternoon wouldn't end with steam and a roadside stop.",
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: "On a long summer highway trip, Mrs. Kapoor doesn't notice her car's engine temperature rising. Her older car has only a small temperature needle and no warning light or sound, and she is focused on driving and on her children in the back seat. She only realises something is wrong when a burning smell and steam appear, which forces her to stop on an unsafe roadside shoulder instead of choosing a safe spot in time.",
        studentChallenge:
          'Build an Engine Overheating Warning System using an Arduino Uno and a DHT11 sensor, so that the OLED display shows the live engine-area temperature at all times, and an LED and buzzer warn the driver clearly the moment it crosses a safe limit. This gives Mrs. Kapoor time to pull over safely before any real damage occurs.',
        highlightTerms: [
          { term: 'Engine Overheating Warning System', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'DHT11', className: 'font-bold' },
          { term: 'OLED display', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'Your Engine Overheating Warning System will help a driver notice rising engine temperature before a smell or steam ever does — showing the reading clearly and warning early with light and sound.',
      introLine:
        'Before you start building, let’s quickly check how well you understand why constant temperature monitoring matters for vehicle safety.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Engine Overheating Warning System.',
    },
    circuit: {
      title: 'Engine Overheating Warning — Circuit Guide',
      components: ['DHT11', 'OLED', 'Red LED', 'Buzzer', 'Jumper Wires', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'DHT11 VCC', to: 'Arduino 5V' },
        { id: '2', from: 'DHT11 GND', to: 'Arduino GND' },
        { id: '3', from: 'DHT11 Data', to: 'Arduino D9' },
        { id: '4', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '5', from: 'OLED GND', to: 'Arduino GND' },
        { id: '6', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '7', from: 'OLED SCL', to: 'Arduino A5' },
        { id: '8', from: 'LED Long Leg', to: 'Arduino D6' },
        { id: '9', from: 'LED Short Leg', to: 'Arduino GND' },
        { id: '10', from: 'Buzzer +', to: 'Arduino D7' },
        { id: '11', from: 'Buzzer −', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'A Calm Stop Before the Steam',
        imageUrl: engineImages.s4,
        narration:
          'This time, the car spoke up before the danger did. Mrs. Kapoor got the warning early enough to choose her own stop, a rest area instead of a narrow shoulder, and a near-breakdown became a short, safe break.',
      },
      messageLines: [
        "Great job, innovator! You've turned Mrs. Kapoor's roadside scare into a car that watches its own engine temperature and speaks up early.",
        "With your Engine Overheating Warning System, a DHT11 sensor, an OLED display, an LED and a buzzer now give drivers the one thing they didn't have before: enough warning to stop safely, before smoke and steam make the choice for them.",
      ],
    },
  },

  class8defence: {
    labRoute: 'class8defence',
    story: {
      storyTitle: 'The Stretch Nobody Was Watching',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: floodImages.problemStatement,
      scenes: [
        {
          id: 'too-few-eyes',
          sceneNumber: 1,
          title: 'Too Many Sites, Too Few Eyes',
          imageUrl: floodImages.s1,
          narration:
            "Officer Rane's outpost was responsible for watching several flood-prone stretches at once, but during heavy rain, his small team could only physically station people at a few of them — the rest were left unwatched.",
        },
        {
          id: 'flooded-without-warning',
          sceneNumber: 2,
          title: 'The Stretch That Flooded Without Warning',
          imageUrl: floodImages.s2,
          narration:
            "This particular stretch flooded twice with no advance signal reaching the outpost — by the time Officer Rane's team found out, the water was already in the streets, leaving no time to warn anyone beforehand.",
        },
        {
          id: 'reports-itself',
          sceneNumber: 3,
          title: 'A Stretch That Reports Itself',
          imageUrl: floodImages.s3,
          narration:
            "Officer Rane realised his team couldn't be everywhere, but a sensor could. He planned a flood-level monitoring unit that would track the water continuously, show its status clearly through light, and sound an alarm the moment it turned dangerous — so his team could watch every site at once.",
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: "Officer Rane's disaster-management outpost is responsible for monitoring several flood-prone canals stretches, but his team can't station someone at every location during a storm. One unmonitored stretch has already flooded twice without any advance signal reaching the outpost, leaving no time to warn nearby residents before water entered the streets.",
        studentChallenge:
          "Build a Flood Level Monitoring System using an Arduino Uno, an ultrasonic sensor, and three LEDs (Red, Yellow, Green), so that the system continuously tracks the water level, shows the current danger stage through the LEDs, and sounds a buzzer when the level becomes critical — giving Officer Rane's team an early warning from every stretch, not just the ones they can physically watch.",
        highlightTerms: [
          { term: 'Flood Level Monitoring System', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'ultrasonic sensor', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        "Your Flood Level Monitoring System will act like an extra pair of eyes for Officer Rane's team, watching the water level continuously and signaling danger through light and sound before anyone has to check it in person.",
      introLine:
        'Before you start building, let’s quickly check how well you understand why early flood warning matters for disaster management.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Flood Level Monitoring System.',
    },
    circuit: {
      title: 'Flood Level Monitoring — Circuit Guide',
      components: ['Ultrasonic Sensor', 'Red LED', 'Yellow LED', 'Green LED', 'Buzzer', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'Ultrasonic VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Ultrasonic GND', to: 'Arduino GND' },
        { id: '3', from: 'Ultrasonic Trig', to: 'Arduino D9' },
        { id: '4', from: 'Ultrasonic Echo', to: 'Arduino D10' },
        { id: '5', from: 'Red LED Long', to: 'Arduino D3' },
        { id: '6', from: 'Red LED Short', to: 'Arduino GND' },
        { id: '7', from: 'Yellow LED Long', to: 'Arduino D4' },
        { id: '8', from: 'Yellow LED Short', to: 'Arduino GND' },
        { id: '9', from: 'Green LED Long', to: 'Arduino D5' },
        { id: '10', from: 'Green LED Short', to: 'Arduino GND' },
        { id: '11', from: 'Buzzer +', to: 'Arduino D7' },
        { id: '12', from: 'Buzzer −', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'Every Stretch, Watched at Once',
        imageUrl: floodImages.s4,
        narration:
          "This time, the stretch spoke up long before the water reached the streets. Officer Rane's team got the exact warning they needed, exactly when they needed it — turning a site they couldn't watch into one that watched itself.",
      },
      messageLines: [
        "Outstanding work, innovator! You've given Officer Rane's outpost the one thing it was missing — eyes on every flood-prone stretch, not just the ones a team could physically reach.",
        'With your Flood Level Monitoring System, an ultrasonic sensor, three LEDs, and a buzzer now track rising water and sound the alarm early — showing how disaster management teams use automation to protect people before danger arrives, not after.',
      ],
    },
  },

  class8aerospace: {
    labRoute: 'class8aerospace',
    story: {
      storyTitle: 'The Danger Nobody Could See',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: radarImages.problemStatement,
      scenes: [
        {
          id: 'radio-and-eyes',
          sceneNumber: 1,
          title: 'Fog on the Runway',
          imageUrl: radarImages.s1,
          narration:
            'Captain Rhea could see only a few metres ahead through the fog. Ms. Bhatia was guiding her by radio, but neither of them had spotted the maintenance vehicle crossing the runway.',
        },
        {
          id: 'vehicle-in-fog',
          sceneNumber: 2,
          title: 'A Last-Second Stop',
          imageUrl: radarImages.s2,
          narration:
            'A last-second radio call saved them. But Rhea knew she had been driving blind — she had no way to see what was ahead of her own aircraft.',
        },
        {
          id: 'second-set-of-eyes',
          sceneNumber: 3,
          title: 'Danger in the Clouds',
          imageUrl: radarImages.s3,
          narration:
            "In the air, the danger moved even faster. Inside the cloud, another aircraft crossed her path at the same height. The tower's warning came late — and there was no runway to stop on up here.",
        },
        {
          id: 'eyes-for-the-pilot',
          sceneNumber: 4,
          title: 'Eyes for the Pilot',
          imageUrl: radarImages.s3,
          narration:
            'Rhea realised the pilot needed her own eyes — a radar that sweeps the space ahead, shows where every object is, and warns her when something gets too close, on the runway and in the air.',
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: "At a small regional airfield, pilots rely on what they can see and on radio calls from the tower. In fog and cloud, a pilot can't see vehicles crossing the runway or aircraft on a crossing path in the air, and the tower's warning can arrive too late. Pilots need an onboard system that scans the area ahead, shows where nearby objects are, and warns them when something comes too close.",
        studentChallenge:
          "Build an Aircraft B-Scope Radar Display using an Arduino Uno, an ultrasonic sensor, a servo motor, an OLED display and a buzzer. The servo should sweep the sensor from 0° to 180°, the OLED should show each detected object by its angle and distance, and the buzzer should sound when an object enters close range — giving the pilot a second set of eyes on the runway and in the air.",
        highlightTerms: [
          { term: 'Aircraft B-Scope Radar Display', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'servo motor', className: 'font-bold' },
          { term: 'OLED display', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'Your Aircraft B-Scope Radar Display will act like a second pair of eyes for the airfield, sweeping the surrounding area and flagging nearby objects even when fog or poor visibility gets in the way.',
      introLine:
        'Before you start building, let’s quickly check how well you understand why radar-style scanning matters for aerospace and airfield safety.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Aircraft B-Scope Radar Display.',
    },
    circuit: {
      title: 'Aircraft B-Scope Radar — Circuit Guide',
      components: ['Ultrasonic Sensor', 'Servo Motor', 'OLED', 'Buzzer', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'Ultrasonic VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Ultrasonic GND', to: 'Arduino GND' },
        { id: '3', from: 'Ultrasonic Trig', to: 'Arduino D9' },
        { id: '4', from: 'Ultrasonic Echo', to: 'Arduino D10' },
        { id: '5', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '6', from: 'OLED GND', to: 'Arduino GND' },
        { id: '7', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '8', from: 'OLED SCL', to: 'Arduino A5' },
        { id: '9', from: 'Servo VCC', to: 'Arduino 5V' },
        { id: '10', from: 'Servo GND', to: 'Arduino GND' },
        { id: '11', from: 'Servo Signal', to: 'Arduino D6' },
        { id: '12', from: 'Buzzer +', to: 'Arduino D7' },
        { id: '13', from: 'Buzzer GND', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 5,
        title: 'A Clear Screen Through the Fog',
        imageUrl: radarImages.s4,
        narration:
          "This time, the airfield didn't need to wait for the fog to clear. The radar caught the vehicle's position early, giving Ms. Bhatia the extra seconds she needed to act — long before it became a last-second call.",
      },
      messageLines: [
        "Fantastic work, innovator! You've given Ms. Bhatia's airfield a second layer of awareness that doesn't depend on clear skies.",
        "With your Aircraft B-Scope Radar Display, an ultrasonic sensor, a servo motor, an OLED display, and a buzzer now scan, detect, and warn — exactly how radar systems keep real airfields and aircraft safe when eyes and radio alone aren't enough.",
      ],
    },
  },

  class8it: {
    labRoute: 'class8it',
    story: {
      storyTitle: 'The Belt That Never Got Tired',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: colorImages.problemStatement,
      scenes: [
        {
          id: 'warehouse-visit',
          sceneNumber: 1,
          title: 'A School Visit to the Warehouse',
          imageUrl: colorImages.s1,
          narration:
            'During a school visit to a local warehouse, Aditya learned that every parcel carried a coloured tag for its delivery zone: red for North, blue for South, green for East. He watched Mr. Joshi sort parcel after parcel by colour, hour after hour, keeping up with a belt that never stopped moving.',
        },
        {
          id: 'tired-eyes',
          sceneNumber: 2,
          title: 'Tired Eyes, Mixed-Up Bins',
          imageUrl: colorImages.s2,
          narration:
            "By the end of the shift, tiredness caught up with Mr. Joshi. A few parcels ended up in the wrong bins and were loaded onto the wrong delivery vans. The mistake wasn't discovered until deliveries to the South zone were already delayed.",
        },
        {
          id: 'aditya-idea',
          sceneNumber: 3,
          title: "Aditya's Idea After the Visit",
          imageUrl: colorImages.s3,
          narration:
            "Aditya couldn't stop thinking about Mr. Joshi's tired eyes and the mixed-up bins. He imagined a system that could see the color of every parcel's tag the instant it passed and sort it automatically: no tiredness, no mistakes, no mix-ups.",
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: "At a busy warehouse, Mr. Joshi sorts thousands of small parcels by hand every shift, using a coloured tag that shows each parcel's delivery zone. As fatigue sets in through the afternoon, parcels start getting mixed up between bins and loaded onto the wrong vans. This causes delivery mix-ups and delays that pile up by the end of the day.",
        studentChallenge:
          "Build a Color Sorting Machine using an Arduino Uno, a color sensor, a servo motor and an OLED display, so that the system detects each parcel's tag colour as it passes, shows the detected colour on screen, and automatically moves the servo to sort it into the correct zone bin. This helps Mr. Joshi's warehouse sort accurately and tirelessly, shift after shift.",
        highlightTerms: [
          { term: 'Color Sorting Machine', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'color sensor', className: 'font-bold' },
          { term: 'servo motor', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        "Your Color Sorting Machine will do what tired eyes can't always manage — detecting each package's exact color instantly and sorting it automatically, every single time.",
      introLine:
        'Before you start building, let’s quickly check how well you understand why automated color sensing matters for sorting and quality control.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Color Sorting Machine.',
    },
    circuit: {
      title: 'Color Sorting Machine — Circuit Guide',
      components: ['Color Sensor', 'Servo Motor', 'OLED', 'Jumper Wires', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'Color Sensor VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Color Sensor GND', to: 'Arduino GND' },
        { id: '3', from: 'Color Sensor OUT', to: 'Arduino D8' },
        { id: '4', from: 'Color Sensor S0', to: 'Arduino D4' },
        { id: '5', from: 'Color Sensor S1', to: 'Arduino D5' },
        { id: '6', from: 'Color Sensor S2', to: 'Arduino D6' },
        { id: '7', from: 'Color Sensor S3', to: 'Arduino D7' },
        { id: '8', from: 'Servo VCC', to: 'Arduino 5V' },
        { id: '9', from: 'Servo GND', to: 'Arduino GND' },
        { id: '10', from: 'Servo Signal', to: 'Arduino D9' },
        { id: '11', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '12', from: 'OLED GND', to: 'Arduino GND' },
        { id: '13', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '14', from: 'OLED SCL', to: 'Arduino A5' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'A Belt That Never Gets Tired',
        imageUrl: colorImages.s4,
        narration:
          'The belt never got tired, and neither did the sorting. Every parcel landed exactly where it belonged, shift after shift, giving Mr. Joshi time to focus on packing and dispatch instead of constant sorting.',
      },
      messageLines: [
        "Excellent work, innovator! You've turned Mr. Joshi's tiring, mistake-prone sorting into a system that never blinks and never mixes up a colour.",
        'With your Color Sorting Machine, a colour sensor, a servo motor and an OLED display now work together to detect, decide and sort automatically — the same idea that camera-based vision systems use to sort items in real warehouses and factories.',
      ],
    },
  },

  class8health: {
    labRoute: 'class8health',
    story: {
      storyTitle: 'The Bottle That Ran Dry Unnoticed',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: dripImages.problemStatement,
      scenes: [
        {
          id: 'twelve-patients',
          sceneNumber: 1,
          title: 'Twelve Patients, One Nurse',
          imageUrl: dripImages.s1,
          narration:
            'On the night shift, Nurse Priya was responsible for twelve patients on IV drips, checking each bottle in turn as she moved through her rounds — one nurse, twelve lines, and no way to watch them all at once.',
        },
        {
          id: 'called-away',
          sceneNumber: 2,
          title: 'Called Away Mid-Round',
          imageUrl: dripImages.s2,
          narration:
            'Partway through her rounds, a worried relative\'s call pulled Nurse Priya away to attend to another patient in distress. By the time she returned to her rotation, one bottle had already run dry — the patient vein aching from the empty line, with no one there to notice in time.',
        },
        {
          id: 'bottle-speaks',
          sceneNumber: 3,
          title: 'A Bottle That Could Speak Up',
          imageUrl: dripImages.s3,
          narration:
            "Nurse Priya realized she couldn't be in two places at once — but a sensor could watch what she couldn't. A system that tracked each bottle's level and sounded like an alert only when needed would mean emergencies never had to come at the cost of a missed drip.",
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: 'Nurse Priya manages twelve patients on IV drips during a single night shift, checking each bottle on a fixed rotation. When an emergency pulls her away to attend to another patient, she has no way to know a bottle has run empty until she returns to her round — by which point the patient has already been left with an empty line.',
        studentChallenge:
          "Build a Smart Drip Level Monitoring System using an Arduino Uno and an ultrasonic sensor, so that the OLED display shows each IV bottle's fluid level in real time, and a buzzer sounds an alert the moment it's nearly empty — letting Nurse Priya respond to the exact bottle that needs her, even when an emergency pulls her away.",
        highlightTerms: [
          { term: 'Smart Drip Level Monitoring System', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'ultrasonic sensor', className: 'font-bold' },
          { term: 'OLED display', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        "Your Smart Drip Level Monitoring System will watch what a busy nurse can't always watch — tracking the IV bottle's fluid level continuously and sounding an alert the moment it's nearly empty.",
      introLine:
        'Before you start building, let’s quickly check how well you understand why continuous monitoring matters in patient care.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Smart Drip Level Monitoring System.',
    },
    circuit: {
      title: 'Smart Drip Level Monitoring — Circuit Guide',
      components: ['Ultrasonic Sensor', 'OLED', 'LED', 'Buzzer', 'Arduino Uno'],
      connections: [
        { id: '1', from: 'Ultrasonic VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Ultrasonic GND', to: 'Arduino GND' },
        { id: '3', from: 'Ultrasonic Trig', to: 'Arduino D9' },
        { id: '4', from: 'Ultrasonic Echo', to: 'Arduino D10' },
        { id: '5', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '6', from: 'OLED GND', to: 'Arduino GND' },
        { id: '7', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '8', from: 'OLED SCL', to: 'Arduino A5' },
        { id: '9', from: 'Buzzer +', to: 'Arduino D4' },
        { id: '10', from: 'Buzzer −', to: 'Arduino GND' },
        { id: '11', from: 'LED Long Leg', to: 'Arduino D5' },
        { id: '12', from: 'LED Short Leg', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'A Bottle That Speaks Before the Line Runs Dry',
        imageUrl: dripImages.s4,
        narration:
          "This time, the bottle didn't wait for a rotation to be noticed. It spoke up the moment it needed attention — letting the ward respond to two patients at once instead of choosing between them.",
      },
      messageLines: [
        "Wonderful work, innovator! You've given Nurse Priya's ward the one thing a busy night shift can't always provide — constant attention on every single IV line.",
        "With your Smart Drip Level Monitoring System, an ultrasonic sensor, an OLED display, an LED, and a buzzer now watch what human hands can't watch all at once — helping hospital staff catch every empty bottle in time, even during an emergency.",
      ],
    },
  },
};
