/**
 * Checkpoints and questions for "Intrusion Alert System".
 *
 * Every question is anchored to a concept beat (`beatCode`), so a student who
 * gets one wrong can jump to the exact seconds that teach it, and a teacher can
 * see which *concept* — not just which question — needs another pass.
 *
 * Deliberately outside the B1 filing. This is the evidence-capture loop.
 */

export type SeedQuestion = {
  beatCode: string | null;
  stem: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

export type SeedCheckpoint = {
  ordinal: number;
  title: string;
  tAt: number;
  blurb: string;
  questions: SeedQuestion[];
};

export const CHECKPOINTS: SeedCheckpoint[] = [
  {
    ordinal: 1,
    title: 'The parts and what they do',
    tAt: 115.276,
    blurb: 'Three quick questions on the components you have just met.',
    questions: [
      {
        beatCode: 'ROBO.6.COMP.MICROCONTROLLER',
        stem: 'What job does the Arduino Uno do in this project?',
        options: [
          'It supplies the electricity for the whole circuit',
          'It receives the sensor signal and decides what to switch on',
          'It detects body heat directly',
          'It makes the warning sound',
        ],
        correctIndex: 1,
        explanation:
          'The Arduino is the "brain" — it reads the sensor and controls the LED and buzzer. The PIR sensor does the detecting; the buzzer makes the sound.',
      },
      {
        beatCode: 'ROBO.6.COMP.SENSOR_PINS',
        stem: 'The PIR sensor has three pins: VCC, OUT and GND. What is the OUT pin for?',
        options: [
          'To send the detection signal to the Arduino',
          'To take in power from the Arduino',
          'To complete the return path to ground',
          'To make the sensor light up',
        ],
        correctIndex: 0,
        explanation:
          'Power in (VCC), signal across (OUT), return path (GND). Almost every sensor you wire follows this same three-role pattern.',
      },
      {
        beatCode: 'SCI.6.ELEC.POLARITY',
        stem: 'An LED has two legs, an anode and a cathode. Why does it matter which way round you connect it?',
        options: [
          'It does not matter — an LED works either way',
          'The longer leg must always go to ground',
          'It is polarised: current flows through it one way only',
          'The cathode carries more current than the anode',
        ],
        correctIndex: 2,
        explanation:
          'The LED and the buzzer are both polarised — anode to positive, cathode to negative. Connect one backwards and nothing happens.',
      },
    ],
  },
  {
    ordinal: 2,
    title: 'Why the circuit works',
    tAt: 203.336,
    blurb: 'Four questions on the circuit you just watched fail, then work.',
    questions: [
      {
        beatCode: 'SCI.6.ELEC.OPEN_CIRCUIT',
        stem: 'The LED was wired to Pin 7 correctly, but it still would not glow. Why?',
        options: [
          'Pin 7 was the wrong pin to use',
          'The LED had burnt out',
          'The ground connection was missing, so the path was not complete',
          'The PIR sensor had not detected anything yet',
        ],
        correctIndex: 2,
        explanation:
          'Current needs a complete path to flow. With the ground wire missing the circuit stayed open, so no current flowed and the LED stayed dark.',
      },
      {
        beatCode: 'SCI.6.ELEC.CLOSED_PATH',
        stem: 'What changed the moment the cathode was connected to Ground?',
        options: [
          'The circuit became closed and current could flow',
          'The Arduino restarted',
          'The LED changed colour',
          'The sensor became more sensitive',
        ],
        correctIndex: 0,
        explanation:
          'Completing the path closes the circuit. Current flows and the LED lights — the same idea named explicitly later in the video as "closed circuit".',
      },
      {
        beatCode: 'SCI.6.ELEC.OPEN_VS_CLOSED',
        stem: 'Which statement describes an OPEN circuit?',
        options: [
          'The path is complete and current flows',
          'The path is broken, so current stops flowing',
          'The circuit has more than one component',
          'The circuit is connected to a sensor',
        ],
        correctIndex: 1,
        explanation:
          'Open = broken path = no current = LED off. Closed = complete path = current flows = LED glows.',
      },
      {
        beatCode: 'SCI.6.HEAT.INFRARED_BODY',
        stem: 'The PIR sensor notices you because your body gives off heat. What exactly does it react to?',
        options: [
          'The sound you make as you walk',
          'A change in the invisible heat reaching it',
          'Your shadow blocking the light',
          'The weight of your footsteps',
        ],
        correctIndex: 1,
        explanation:
          'It senses a *change* in the invisible heat (infrared) in front of it — which is why movement triggers it and a still object is harder to spot. Note: infrared itself is beyond Class 6; the video introduces it only as "heat you cannot see".',
      },
    ],
  },
  {
    ordinal: 3,
    title: 'The code, and the three subjects',
    tAt: 345.0,
    blurb: 'Five final questions — and a look at everything this one project covered.',
    questions: [
      {
        beatCode: 'ROBO.6.CODE.INPUT_OUTPUT',
        stem: 'In the code, the PIR sensor is set as an INPUT and the buzzer as an OUTPUT. Why?',
        options: [
          'Because the sensor is cheaper than the buzzer',
          'Because the sensor sends information in, and the Arduino controls the buzzer',
          'Because inputs always use lower pin numbers',
          'Because the buzzer needs more power',
        ],
        correctIndex: 1,
        explanation:
          'Inputs supply data to the controller; outputs are driven by it. The sensor reports, the Arduino commands.',
      },
      {
        beatCode: 'ROBO.6.CODE.LOOP',
        stem: 'Why does the checking code go inside void loop rather than void setup?',
        options: [
          'Because setup is only for outputs',
          'Because loop runs faster than setup',
          'Because setup runs once, but the system must keep watching continuously',
          'Because loop uses less memory',
        ],
        correctIndex: 2,
        explanation:
          'A guard who checks once is useless. void setup runs a single time at start; void loop repeats forever, which is what turns one reading into continuous watching.',
      },
      {
        beatCode: 'MATH.6.PATTERN.IN_OUT',
        stem: 'Written as a rule table: motion → alert, no motion → clear. What makes this a proper input-output rule?',
        options: [
          'Each input gives exactly one fixed output',
          'The outputs are always switched on',
          'There are more outputs than inputs',
          'The rule changes each time it runs',
        ],
        correctIndex: 0,
        explanation:
          'One input, one fixed output, every time. That is the same pattern idea you meet in Maths — and here it is running as code.',
      },
      {
        beatCode: 'HIST.6.URBAN.PLANNED_CITY',
        stem: 'The video compared this project to the Indus Valley Civilization. What did those cities use to protect important areas?',
        options: [
          'Motion sensors and alarms',
          'Walls and planned layouts that controlled access',
          'Guard dogs at every gate',
          'Deep moats filled with water',
        ],
        correctIndex: 1,
        explanation:
          'Harappan cities were planned, with walls around the important sections. Four thousand years apart, same problem — a wall blocks, a sensor detects.',
      },
      {
        beatCode: 'ROBO.6.SYS.SENSE_PROCESS_ACT',
        stem: 'What is the correct order of the system you built?',
        options: [
          'Act → sense → process',
          'Process → act → sense',
          'Sense → process → act',
          'Sense → act → process',
        ],
        correctIndex: 2,
        explanation:
          'Sensor detects, Arduino processes, LED and buzzer act. Every automatic machine you meet later — a lift, a washing machine — is this same three-stage shape.',
      },
    ],
  },
];

/**
 * Placeholder sibling projects so the concept carousel can be evaluated.
 * These are NOT real content — there is no media behind them. They reuse this
 * video's extracted frames as cover art and are badged as samples in the UI.
 * Replace with real projects once Class 7+ content exists.
 */
export const STUB_VIDEOS = [
  { slug: 'traffic-light-controller', title: 'Traffic Light Controller', durationSec: 372,
    description: 'Sequencing three LEDs with timed states.',
    sharesConcepts: ['SCI.6.ELEC.CLOSED_PATH', 'ROBO.6.CODE.LOOP', 'MATH.6.PATTERN.IN_OUT'] },
  { slug: 'automatic-street-lamp', title: 'Automatic Street Lamp', durationSec: 401,
    description: 'An LDR decides when the lamp should switch itself on.',
    sharesConcepts: ['SCI.6.ELEC.OPEN_VS_CLOSED', 'ROBO.6.CODE.CONDITIONAL', 'ROBO.6.COMP.SENSOR_PINS'] },
  { slug: 'smart-dustbin', title: 'Smart Dustbin', durationSec: 355,
    description: 'An ultrasonic sensor opens the lid as you approach.',
    sharesConcepts: ['ROBO.6.COMP.SENSOR_PINS', 'ROBO.6.SYS.SENSE_PROCESS_ACT', 'ROBO.6.CODE.INPUT_OUTPUT'] },
  { slug: 'rain-alarm', title: 'Rain Alarm', durationSec: 288,
    description: 'Water closes a circuit and sets off a buzzer.',
    sharesConcepts: ['SCI.6.ELEC.CLOSED_PATH', 'SCI.6.ELEC.CONDUCTOR', 'SCI.6.ELEC.POLARITY'] },
  { slug: 'fort-walls-to-firewalls', title: 'From Fort Walls to Firewalls', durationSec: 316,
    description: 'How protecting a place changed over four thousand years.',
    sharesConcepts: ['HIST.6.URBAN.PLANNED_CITY', 'HIST.6.URBAN.ACCESS_CONTROL', 'HIST.6.SECURITY.THEN_NOW'] },
  { slug: 'blink-and-beyond', title: 'Blink and Beyond', durationSec: 264,
    description: 'The first program every maker writes, taken apart properly.',
    sharesConcepts: ['ROBO.6.CODE.VARIABLE', 'ROBO.6.CODE.LOOP', 'SCI.6.ELEC.POLARITY'] },
  { slug: 'doorbell-that-remembers', title: 'The Doorbell That Remembers', durationSec: 334,
    description: 'Counting visitors with a variable that survives the loop.',
    sharesConcepts: ['ROBO.6.CODE.VARIABLE', 'MATH.6.NUM.PIN_ASSIGN', 'ROBO.6.CODE.CONDITIONAL'] },
  { slug: 'night-light-for-a-sibling', title: 'A Night Light for a Sibling', durationSec: 297,
    description: 'One LED, one sensor, and a real problem worth solving.',
    sharesConcepts: ['SCI.6.ELEC.POLARITY', 'SCI.6.HEAT.INFRARED_BODY', 'ROBO.6.COMP.MICROCONTROLLER'] },
  { slug: 'granary-and-the-grid', title: 'The Granary and the Grid', durationSec: 381,
    description: 'Why Harappan town planners thought like engineers.',
    sharesConcepts: ['HIST.6.URBAN.PLANNED_CITY', 'MATH.6.PATTERN.IN_OUT', 'HIST.6.SECURITY.THEN_NOW'] },
  { slug: 'hand-wash-timer', title: 'Hand Wash Timer', durationSec: 245,
    description: 'Twenty seconds, counted by a machine instead of a song.',
    sharesConcepts: ['ROBO.6.CODE.LOOP', 'MATH.6.NUM.PIN_ASSIGN', 'ROBO.6.SYS.ALERT_DEMO'] },
  { slug: 'why-the-bulb-went-out', title: 'Why the Bulb Went Out', durationSec: 268,
    description: 'Five broken circuits, and how to find the break in each.',
    sharesConcepts: ['SCI.6.ELEC.OPEN_CIRCUIT', 'SCI.6.ELEC.CLOSED_PATH', 'SCI.6.ELEC.CONDUCTOR'] },
  { slug: 'robot-that-follows-light', title: 'The Robot That Follows Light', durationSec: 425,
    description: 'Two sensors, two motors, and a decision made sixty times a second.',
    sharesConcepts: ['ROBO.6.SYS.SENSE_PROCESS_ACT', 'ROBO.6.CODE.CONDITIONAL', 'ROBO.6.COMP.SENSOR_PINS'] },
];
