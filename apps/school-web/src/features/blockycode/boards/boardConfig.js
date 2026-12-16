/* Board catalog for the Select Board carousel. Board block categories are
   injected into the toolbox only after the user picks a board. */
import {
  ARDUINO_CATEGORY_XML, EDINNO_CATEGORY_XML, STARTER_XML,
  ARDUINO_UNO_TOOLBOX_XML, ARDUINO_UNO_STARTER_XML,
} from '../toolboxAndTemplates.js';

export const BOARD_IMAGES = {
  arduinoUno: '/boards/arduino-uno.png',
  edinnoRobobuild: '/boards/edinno-robobuild.svg',
};

export const BOARDS = [
  {
    id: 'arduino',
    name: 'Arduino Uno',
    tagline: 'The classic starter board',
    description: 'Arduino · Sensors · Actuators · Display & Comms',
    image: BOARD_IMAGES.arduinoUno,
    accent: '#00979D',
    specs: ['14 digital pins', '6 analog inputs', 'Live circuit stage'],
    categoryXml: ARDUINO_CATEGORY_XML,
    toolboxXml: ARDUINO_UNO_TOOLBOX_XML,
    starterXml: ARDUINO_UNO_STARTER_XML,
    starterKey: 'arduino',
    simulator: 'arduino-uno',
  },
  {
    id: 'robospark',
    name: 'Edinno Robospark',
    tagline: 'Compact maker board',
    description: 'Robospark · Sensors · Actuators · Display & Comms',
    image: BOARD_IMAGES.edinnoRobobuild,
    accent: '#7C5CFF',
    specs: ['Wi-Fi ready', 'Onboard RGB', 'Same Robobuild blocks'],
    categoryXml: EDINNO_CATEGORY_XML,
    starterKey: 'edinno',
    /**
     * Load the app URL inside our iframe (not the marketing site).
     * Marketing "Get Started" links try to break out to app.nerdeditor.com in the top window.
     */
    embedUrl: 'https://app.nerdeditor.com/playground',
  },
  {
    id: 'edinno',
    name: 'Edinno Robobuild',
    tagline: 'Build-a-robot brain',
    description: 'Robobuild · Sensors · Actuators · Display & Comms',
    image: BOARD_IMAGES.edinnoRobobuild,
    accent: '#E85D04',
    specs: ['S1–S10 smart ports', 'M1–M4 motors', '6×8 RGB matrix'],
    categoryXml: EDINNO_CATEGORY_XML,
    starterKey: 'edinno',
    comingSoon: true,
  },
];

export function getBoardById(id) {
  return BOARDS.find((b) => b.id === id) || null;
}

export function getBoardStarterXml(boardId) {
  const board = getBoardById(boardId);
  if (!board) return STARTER_XML.blank;
  return board.starterXml || STARTER_XML[board.starterKey] || STARTER_XML.blank;
}
