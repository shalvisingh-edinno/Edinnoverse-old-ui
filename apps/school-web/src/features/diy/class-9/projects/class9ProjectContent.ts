/**
 * Class 9 DIY content — Crop Ripeness Analyzer (P1 AgriTech)
 * Automated Waste Segregation (P2 Smart Infra),
 * and Emergency Braking System (P3 Mobility).
 */
import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz/types';
import type { Class9CircuitAssemblyConfig } from '../shared/circuitTypes';
import type { Class9FinaleConfig } from '../shared/Class9SimulationFinale';
import type { Class9LabRoute } from '@/lib/class9-diy-projects';
import { defenseProjectContent } from './defense-protection-system/content';
import { employeeLoginProjectContent } from './smart-employee-login/content';
import { patientAssistanceProjectContent } from './patient-assistance-alert/content';
import { spaceDebrisProjectContent } from './space-debris-detection/content';

export interface Class9ProjectContent {
  labRoute: Class9LabRoute;
  story: DiyProblemStoryConfig;
  quiz: DiyPreAssemblyQuizConfig;
  circuit: Class9CircuitAssemblyConfig;
  finale: Class9FinaleConfig;
}

function storyImg(folder: string, scene: 1 | 2 | 3 | 4) {
  return `/assets/problem-story/${folder}/scene-${scene}.png`;
}

const wasteImages = {
  s1: storyImg('automated-waste-segregation', 1),
  s2: storyImg('automated-waste-segregation', 2),
  s3: storyImg('automated-waste-segregation', 3),
  s4: storyImg('automated-waste-segregation', 4),
  problemStatement: `/assets/problem-story/automated-waste-segregation/problem-statement-v1.png`,
} as const;

const cropImages = {
  s1: storyImg('crop-ripeness-analyzer', 1),
  s2: storyImg('crop-ripeness-analyzer', 2),
  s3: storyImg('crop-ripeness-analyzer', 3),
  s4: storyImg('crop-ripeness-analyzer', 4),
  problemStatement: `/assets/problem-story/crop-ripeness-analyzer/problem-statement-v1.png`,
} as const;

const brakeImages = {
  s1: storyImg('emergency-braking-system', 1),
  s2: storyImg('emergency-braking-system', 2),
  s3: storyImg('emergency-braking-system', 3),
  s4: storyImg('emergency-braking-system', 4),
  problemStatement: '/assets/problem-story/emergency-braking-system/problem-statement-v2.png',
} as const;

export const CLASS_9_PROJECT_CONTENT: Record<Class9LabRoute, Class9ProjectContent> = {
  class9agritech: {
    labRoute: 'class9agritech',
    story: {
      storyTitle: 'A Consistent Harvest',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: cropImages.problemStatement,
      scenes: [
        {
          id: 'the-order-at-risk',
          sceneNumber: 1,
          title: 'The Order at Risk',
          imageUrl: cropImages.s1,
          narration:
            'Meera’s farming cooperative had an opportunity to supply tomatoes regularly to a local supermarket. But the shipment was rejected because ripe and unripe tomatoes had been packed together. The return cost the farmers money and put their next order at risk.',
        },
        {
          id: 'the-same-tomato-two-decisions',
          sceneNumber: 2,
          title: 'The Same Tomato Two Decisions',
          imageUrl: cropImages.s2,
          narration:
            'When Meera checked the sorting process, she found the problem. Workers disagreed about the ripeness of the same tomato. Everyone relied on personal judgement, so reminding them to sort carefully would not create a consistent standard.',
        },
        {
          id: 'a-reference-everyone-can-follow',
          sceneNumber: 3,
          title: 'A Reference Everyone Can Follow',
          imageUrl: cropImages.s3,
          narration:
            'Meera placed three reference tomatoes in front of the workers. Their changing color offered a useful clue to ripeness. She wondered: could a device measure that color and compare it with the same references every time, giving the team a consistent basis for sorting? Can you build that device for Meera? Use a color sensor and Arduino to compare tomato samples with the reference colors. Show the estimated ripeness on the OLED and light the LED when a sample is ripe.',
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: 'Inconsistent ripeness of judgements lead to mixed tomato shipments and reject orders. Meera’s cooperative needs a color-based tool to support consistent sorting.',
        studentChallenge:
          'Build a Crop Ripeness Analyzer that displays “Unripe,” “Partly Ripe,” “Ripe,” or “Check Again” on an OLED and lights an LED for ripe samples.',
        highlightTerms: [
          { term: 'Crop Ripeness Analyzer', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'color sensor', className: 'font-bold' },
          { term: 'OLED display', className: 'font-bold' },
          { term: 'LED', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'Meera’s team needs a consistent way to judge tomato ripeness before packing the next shipment. Your Crop Ripeness Analyzer will use color readings to help them make that decision.',
      introLine:
        'Before we start building, let’s check how the color sensor, Arduino, OLED, and LED work together—and why consistent lighting matters when comparing samples.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Crop Ripeness Analyzer.',
      questions: [
        {
          id: 'cra-q1',
          question: 'Which component detects the colour of a fruit?',
          options: [
            { id: 'a', label: 'LED' },
            { id: 'b', label: 'Color Sensor' },
            { id: 'c', label: 'Jumper Wires' },
            { id: 'd', label: 'Arduino USB Cable' },
          ],
          correctOptionId: 'b',
        },
        {
          id: 'cra-q2',
          question: 'What does the Arduino Uno do in this project?',
          options: [
            { id: 'a', label: 'It controls the project.' },
            { id: 'b', label: 'It detects fruit colour by itself.' },
            { id: 'c', label: 'It connects wires only.' },
            { id: 'd', label: 'It grows crops.' },
          ],
          correctOptionId: 'a',
        },
        {
          id: 'cra-q3',
          question: 'Which component shows the crop status as text or a message?',
          options: [
            { id: 'a', label: 'Color Sensor' },
            { id: 'b', label: 'LED' },
            { id: 'c', label: 'OLED Display' },
            { id: 'd', label: 'Jumper Wires' },
          ],
          correctOptionId: 'c',
        },
        {
          id: 'cra-q4',
          question: 'Which everyday object uses a display similar to an OLED display?',
          options: [
            { id: 'a', label: 'Spoon' },
            { id: 'b', label: 'Smartwatch' },
            { id: 'c', label: 'Pencil' },
            { id: 'd', label: 'Water bottle' },
          ],
          correctOptionId: 'b',
        },
        {
          id: 'cra-q5',
          question: 'What is the main purpose of the Crop Ripeness Analyzer?',
          options: [
            { id: 'a', label: 'To water crops automatically' },
            { id: 'b', label: 'To count farmers' },
            { id: 'c', label: 'To check crop colour and help identify ripeness' },
            { id: 'd', label: 'To plant seeds' },
          ],
          correctOptionId: 'c',
        },
      ],
    },
    circuit: {
      title: 'Crop Ripeness Analyzer — Circuit Guide',
      components: ['Arduino Uno', 'Color Sensor', 'OLED Display', 'LED', 'Jumper Wires'],
      connections: [
        { id: '1', from: 'Color Sensor VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Color Sensor GND', to: 'Arduino GND' },
        { id: '3', from: 'Color Sensor S0', to: 'Arduino D4' },
        { id: '4', from: 'Color Sensor S1', to: 'Arduino D5' },
        { id: '5', from: 'Color Sensor S2', to: 'Arduino D6' },
        { id: '6', from: 'Color Sensor S3', to: 'Arduino D7' },
        { id: '7', from: 'Color Sensor OUT', to: 'Arduino D8' },
        { id: '8', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '9', from: 'OLED GND', to: 'Arduino GND' },
        { id: '10', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '11', from: 'OLED SCL', to: 'Arduino A5' },
        { id: '12', from: 'LED Long Leg', to: 'Arduino D9' },
        { id: '13', from: 'LED Short Leg', to: 'Arduino GND' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'A Consistent Harvest at Last',
        imageUrl: cropImages.s4,
        narration:
          'With the Crop Ripeness Analyzer guiding the sorting process, Meera’s team no longer had to rely only on personal judgement. Each tomato could be checked against the same color standard, making sorting more consistent and reliable. The next shipment was packed correctly, accepted by the supermarket, and the cooperative regained its confidence.',
      },
      messageLines: [
        'Outstanding work, innovator! Meera’s cooperative can now sort tomatoes with a more consistent standard before every shipment.',
        'You used a color sensor, Arduino, OLED, and LED to solve a real agricultural problem — helping farmers reduce rejection and improve quality. That is how smart agritech solutions make a real difference.',
      ],
    },
  },
  class9smartinfra: {
    labRoute: 'class9smartinfra',
    story: {
      storyTitle: 'Two Bins, One Growing Problem',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: wasteImages.problemStatement,
      scenes: [
        {
          id: 'collection-could-not-leave',
          sceneNumber: 1,
          title: 'The Collection That Could Not Leave',
          imageUrl: wasteImages.s1,
          narration:
            'Mr. Sharma manages the housing society’s daily waste collection. Wet kitchen waste was meant to go for composting, while suitable dry materials went for recycling. But mixed waste now needed to sort again before collection. Bags were piling up, and his housekeeping team was spending extra time correcting the same problem every morning.',
        },
        {
          id: 'more-than-untidy-bin',
          sceneNumber: 2,
          title: 'More Than an Untidy Bin',
          imageUrl: wasteImages.s2,
          narration:
            'Mixing the waste damaged both streams. Food residue-soaked paper and cardboard, making it harder to recover for recycling. Plastic wrappers entered the material intended for composting and had to be removed. As collection was delayed, food waste began to smell and attract flies. For Mr. Sharma, segregation meant cleaner surroundings, less repeated handling, and more material reaching the right destination.',
        },
        {
          id: 'separate-before-it-mixes',
          sceneNumber: 3,
          title: 'Separate It Before It Mixes',
          imageUrl: wasteImages.s3,
          narration:
            'The society already had labelled bins, but items still went into the wrong one. Mr. Sharma realized that checking waste after it was mixed was too late. Could a system detect each item at the opening, check its moisture, and move a flap to guide it into a separate compartment? A working model could help the society explore segregation at the point of disposal. Mr. Sharma needs your help to test that idea. Build a model that detects an item with the ultrasonic sensor, checks its moisture using the soil sensor, and displays ‘Wet’ or ‘Dry’ on the OLED. Then use the servo to guide the item into the matching compartment.',
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: 'Mixed waste creates extra sorting work, contaminates recyclable materials, and delays collection. Society needs a system that helps separate wet and dry items before they mix.',
        studentChallenge:
          'Build an Arduino-based waste segregation model that detects an item, classifies it by moisture, displays the result on an OLED, and uses a servo flap to direct it into the wet or dry compartment.',
        highlightTerms: [
          { term: 'Automated Waste Segregation', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'ultrasonic sensor', className: 'font-bold' },
          { term: 'soil moisture sensor', className: 'font-bold' },
          { term: 'OLED display', className: 'font-bold' },
          { term: 'servo motor', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'Mr. Sharma’s team spends extra time separating mixed waste while collection gets delayed. Your Automated Waste Segregation system will help separate items before they mix.',
      introLine:
        'Before we build, let’s check how the ultrasonic sensor detects an item, the soil sensor checks its moisture, and the Arduino controls the OLED and servo to show the decision and guide the waste.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Automated Waste Segregation system.',
    },
    circuit: {
      title: 'Automated Waste Segregation — Circuit Guide',
      components: [
        'Arduino Uno',
        'Soil Moisture Sensor',
        'Ultrasonic Sensor',
        'Servo Motor',
        'OLED Display',
        'Jumper Wires',
      ],
      connections: [
        { id: '1', from: 'Soil Sensor VCC', to: 'Arduino 5V' },
        { id: '2', from: 'Soil Sensor GND', to: 'Arduino GND' },
        { id: '3', from: 'Soil Sensor A0', to: 'Arduino A0' },
        { id: '4', from: 'Ultrasonic VCC', to: 'Arduino 5V' },
        { id: '5', from: 'Ultrasonic Echo', to: 'Arduino D11' },
        { id: '6', from: 'Ultrasonic Trig', to: 'Arduino D12' },
        { id: '7', from: 'Ultrasonic GND', to: 'Arduino GND' },
        { id: '8', from: 'OLED VCC', to: 'Arduino 5V' },
        { id: '9', from: 'OLED GND', to: 'Arduino GND' },
        { id: '10', from: 'OLED SCL', to: 'Arduino A5' },
        { id: '11', from: 'OLED SDA', to: 'Arduino A4' },
        { id: '12', from: 'Servo VCC', to: 'Arduino 5V' },
        { id: '13', from: 'Servo GND', to: 'Arduino GND' },
        { id: '14', from: 'Servo Signal', to: 'Arduino D8' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'A Cleaner System at Last',
        imageUrl: wasteImages.s4,
        narration:
          'With the Automated Waste Segregation system guiding the collection process, Mr. Sharma’s team no longer had to repeatedly separate mixed waste by hand. Wet waste could now be directed for composting, while dry materials remained clean and suitable for recycling. The collection area became cleaner and more organised, and the society could manage its waste in a safer, more efficient and environmentally responsible way.',
      },
      messageLines: [
        'Outstanding work, innovator! Mr. Sharma’s team can now separate wet and dry waste more consistently during daily collection.',
        'You used an ultrasonic sensor, moisture sensor, Arduino, OLED, and servo motor to solve a real waste-management problem—helping reduce mixed waste, support composting and preserve dry materials for recycling. That is how smart automation can create a cleaner and more sustainable community.',
      ],
    },
  },
  class9mobility: {
    labRoute: 'class9mobility',
    story: {
      storyTitle: 'The Cart That Could Not Stop in Time',
      storySubtitle: 'Problem Story',
      problemStatementBackgroundUrl: brakeImages.problemStatement,
      scenes: [
        {
          id: 'busy-logistics-hub',
          sceneNumber: 1,
          title: 'A Busy Logistics Hub',
          imageUrl: brakeImages.s1,
          narration:
            'At a large logistics Centre, electric carts carry packages between warehouses throughout the day. The carts reduced manual effort, but the busy service lanes required every vehicle to respond safely to changing conditions.',
        },
        {
          id: 'unexpected-obstruction',
          sceneNumber: 2,
          title: 'An Unexpected Obstruction',
          imageUrl: brakeImages.s2,
          narration:
            'One afternoon, a package unexpectedly fell into the path of a loaded cart. The driver reacted quickly, but the heavier cart required more distance to stop. Although no one was injured, the incident showed that relying only on human reaction could allow a sudden obstruction to become a serious safety risk.',
        },
        {
          id: 'smarter-safety-requirement',
          sceneNumber: 3,
          title: 'A Smarter Safety Requirement',
          imageUrl: brakeImages.s3,
          narration:
            'Mr. Arjun proposed an additional layer of protection for the delivery of carts. The system would continuously measure the space ahead, warn the operator when an object came too close, and automatically stop the motors when the distance became unsafe. A working prototype was needed before the idea could be recommended for the logistics fleet.',
        },
      ],
      problemStatement: {
        title: 'Problem Statement',
        body: 'Loaded delivery carts may not stop quickly enough when an unexpected object enters their path.',
        studentChallenge:
          'Build an Emergency Braking System that detects danger ahead, warns the operator, and automatically stops the vehicle before a collision.',
        highlightTerms: [
          { term: 'Emergency Braking System', className: 'font-bold' },
          { term: 'Arduino Uno', className: 'font-bold' },
          { term: 'ultrasonic sensor', className: 'font-bold' },
          { term: 'motor driver', className: 'font-bold' },
          { term: 'OLED', className: 'font-bold' },
          { term: 'LED', className: 'font-bold' },
          { term: 'buzzer', className: 'font-bold' },
        ],
      },
      startCta: 'Start Quiz',
    },
    quiz: {
      title: 'Pre-Assembly Quiz',
      greetingLine: 'Hey innovator!',
      missionLine:
        'A loaded cart may not stop quickly enough when something suddenly blocks its path. Can an Emergency Braking System detect the danger and stop it in time? Let’s find out!',
      introLine:
        'Before we build, let’s check how the ultrasonic sensor measures distance and how the Arduino stops the motors and warns the driver.',
      startCta: 'Start Quiz',
      completeCta: 'Start Building! 🔧',
      completeMessage: 'Great work — you are ready to build your Emergency Braking System.',
      questions: [
        {
          id: 'ebs-q1',
          question: 'Which sensor helps the robot car detect obstacles?',
          options: [
            { id: 'a', label: 'Soil Moisture Sensor' },
            { id: 'b', label: 'Ultrasonic Sensor' },
            { id: 'c', label: 'Color Sensor' },
            { id: 'd', label: 'Touch Sensor' },
          ],
          correctOptionId: 'b',
        },
        {
          id: 'ebs-q2',
          question: 'What does an ultrasonic sensor measure?',
          options: [
            { id: 'a', label: 'Light' },
            { id: 'b', label: 'Temperature' },
            { id: 'c', label: 'Distance' },
            { id: 'd', label: 'Colour' },
          ],
          correctOptionId: 'c',
        },
        {
          id: 'ebs-q3',
          question: 'How does an ultrasonic sensor detect an object?',
          options: [
            { id: 'a', label: 'By using sound waves' },
            { id: 'b', label: 'By using water' },
            { id: 'c', label: 'By using light only' },
            { id: 'd', label: 'By using heat' },
          ],
          correctOptionId: 'a',
        },
        {
          id: 'ebs-q4',
          question: 'Which animal uses sound waves to find objects, just like an ultrasonic sensor?',
          options: [
            { id: 'a', label: 'Dog' },
            { id: 'b', label: 'Bat' },
            { id: 'c', label: 'Cow' },
            { id: 'd', label: 'Rabbit' },
          ],
          correctOptionId: 'b',
        },
        {
          id: 'ebs-q5',
          question: 'What happens when the robot car detects an obstacle at a dangerous distance?',
          options: [
            { id: 'a', label: 'The car moves faster' },
            { id: 'b', label: 'The car changes colour' },
            { id: 'c', label: 'The system stops the motor and alerts the driver' },
            { id: 'd', label: 'The sensor turns off' },
          ],
          correctOptionId: 'c',
        },
      ],
    },
    circuit: {
      title: 'Emergency Braking System — Circuit Assembly',
      components: [
        'Arduino Uno',
        'Ultrasonic Sensor',
        'OLED Display',
        'Buzzer',
        'LED',
        'L293D Motor Driver',
        'Jumper Wires',
      ],
      connections: [
        { id: '1', from: 'Ultrasonic Sensor VCC Pin', to: 'Arduino 5V Pin' },
        { id: '2', from: 'Ultrasonic Sensor GND Pin', to: 'Arduino GND Pin' },
        { id: '3', from: 'Ultrasonic Sensor Trig Pin', to: 'Arduino Digital Pin 9' },
        { id: '4', from: 'Ultrasonic Sensor Echo Pin', to: 'Arduino Digital Pin 10' },
        { id: '5', from: 'OLED VCC Pin', to: 'Arduino 5V Pin' },
        { id: '6', from: 'OLED GND Pin', to: 'Arduino GND Pin' },
        { id: '7', from: 'OLED SDA Pin', to: 'Arduino Analog A4 Pin' },
        { id: '8', from: 'OLED SCL Pin', to: 'Arduino Analog A5 Pin' },
        { id: '9', from: 'Buzzer Positive Pin', to: 'Arduino Digital Pin 7' },
        { id: '10', from: 'Buzzer Negative Pin', to: 'Arduino GND Pin' },
        { id: '11', from: 'LED Long Leg', to: 'Arduino Digital Pin 8' },
        { id: '12', from: 'LED Short Leg', to: 'Arduino GND Pin' },
        { id: '13', from: 'Motor Driver M1a Pin', to: 'Arduino Digital Pin 2' },
        { id: '14', from: 'Motor Driver M1b Pin', to: 'Arduino Digital Pin 3' },
        { id: '15', from: 'Motor Driver M2a Pin', to: 'Arduino Digital Pin 4' },
        { id: '16', from: 'Motor Driver M2b Pin', to: 'Arduino Digital Pin 5' },
        { id: '17', from: 'Motor Driver +ve Pin', to: 'Arduino 5V Pin' },
        { id: '18', from: 'Motor Driver -ve Pin', to: 'Arduino GND Pin' },
      ],
    },
    finale: {
      happyEnding: {
        sceneNumber: 4,
        title: 'Safe Delivery, Successful Shift',
        imageUrl: brakeImages.s4,
        narration:
          'With the Emergency Braking System operating throughout the delivery route, the trolley detected dangerous obstacles and stopped before a collision could occur. Careful driving reduced unnecessary delays, while automatic braking protected the vehicle, packages, and people whenever danger came too close. The successful deliveries showed Mr. Arjun that the system could improve both safety and reliability at the logistics center.',
      },
      messageLines: [
        'Excellent work, innovator! Your Emergency Braking System monitored the road, stopped the trolley when an obstacle came within 20 cm and helped the workers complete their deliveries safely.',
        'You used an ultrasonic sensor, Arduino, motor driver, OLED, LED and buzzer to create a practical automotive safety system. Your project is now ready for submission!',
      ],
      primaryCta: 'Project Submitted — Mission Complete',
    },
  },
  class9defence: defenseProjectContent,
  class9aerospace: spaceDebrisProjectContent,
  class9it: employeeLoginProjectContent,
  class9health: patientAssistanceProjectContent,
};
