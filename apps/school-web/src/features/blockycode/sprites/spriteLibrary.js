/* Sprite library catalog — Scratch-style categories for Add Sprite.
   EdiBot image assets + emoji/shape sprites covering Scratch library categories. */

const CATEGORIES = [
  {
    id: 'edibot',
    name: 'EdiBot',
    sprites: [
      { id: 'edibot', name: 'EdiBot', tags: ['edibot', 'robot', 'edinno'], image: '/sprites/edibot/edibot.png' },
      { id: 'edibot-agritech', name: 'EdiBot Agritech', tags: ['edibot', 'agritech', 'farm'], image: '/sprites/edibot/edibot-agritech.png' },
      { id: 'edibot-smart-infra', name: 'EdiBot Smart Infra', tags: ['edibot', 'infra', 'construction'], image: '/sprites/edibot/edibot-smart-infra.png' },
      { id: 'edibot-it-ai', name: 'EdiBot IT and AI', tags: ['edibot', 'ai', 'it', 'laptop'], image: '/sprites/edibot/edibot-it-ai.png' },
      { id: 'edibot-defencetech', name: 'EdiBot Defencetech', tags: ['edibot', 'defence', 'military'], image: '/sprites/edibot/edibot-defencetech.png' },
      { id: 'edibot-health-tech', name: 'EdiBot Health Tech', tags: ['edibot', 'health', 'doctor'], image: '/sprites/edibot/edibot-health-tech.png' },
      { id: 'edibot-automotive-tech', name: 'EdiBot Automotive Tech', tags: ['edibot', 'automotive', 'racing'], image: '/sprites/edibot/edibot-automotive-tech.png' },
      { id: 'edibot-aerospace-tech', name: 'EdiBot Aerospace Tech', tags: ['edibot', 'aerospace', 'space'], image: '/sprites/edibot/edibot-aerospace-tech.png' },
    ],
  },
  {
    id: 'animals',
    name: 'Animals',
    sprites: [
      { id: 'cat', name: 'Cat', tags: ['animal', 'pet'], emoji: '🐱' },
      { id: 'dog', name: 'Dog', tags: ['animal', 'pet'], emoji: '🐶' },
      { id: 'bird', name: 'Bird', tags: ['animal'], emoji: '🐦' },
      { id: 'fish', name: 'Fish', tags: ['animal', 'water'], emoji: '🐟' },
      { id: 'butterfly', name: 'Butterfly', tags: ['animal', 'insect'], emoji: '🦋' },
      { id: 'bat', name: 'Bat', tags: ['animal'], emoji: '🦇' },
      { id: 'bear', name: 'Bear', tags: ['animal'], emoji: '🐻' },
      { id: 'lion', name: 'Lion', tags: ['animal'], emoji: '🦁' },
      { id: 'panda', name: 'Panda', tags: ['animal'], emoji: '🐼' },
      { id: 'frog', name: 'Frog', tags: ['animal'], emoji: '🐸' },
      { id: 'crab', name: 'Crab', tags: ['animal', 'ocean'], emoji: '🦀' },
      { id: 'octopus', name: 'Octopus', tags: ['animal', 'ocean'], emoji: '🐙' },
      { id: 'unicorn', name: 'Unicorn', tags: ['animal', 'fantasy'], emoji: '🦄' },
      { id: 'dragon', name: 'Dragon', tags: ['animal', 'fantasy'], emoji: '🐉' },
      { id: 'dino', name: 'Dinosaur', tags: ['animal'], emoji: '🦕' },
    ],
  },
  {
    id: 'people',
    name: 'People',
    sprites: [
      { id: 'person', name: 'Person', tags: ['people'], emoji: '🧑' },
      { id: 'girl', name: 'Girl', tags: ['people'], emoji: '👧' },
      { id: 'boy', name: 'Boy', tags: ['people'], emoji: '👦' },
      { id: 'dancer', name: 'Dancer', tags: ['people', 'dance'], emoji: '💃' },
      { id: 'runner', name: 'Runner', tags: ['people', 'sports'], emoji: '🏃' },
      { id: 'wizard', name: 'Wizard', tags: ['people', 'fantasy'], emoji: '🧙' },
      { id: 'superhero', name: 'Superhero', tags: ['people', 'fantasy'], emoji: '🦸' },
      { id: 'astronaut', name: 'Astronaut', tags: ['people', 'space'], emoji: '👨‍🚀' },
    ],
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    sprites: [
      { id: 'robot', name: 'Robot', tags: ['robot', 'fantasy'], emoji: '🤖' },
      { id: 'spaceship', name: 'Spaceship', tags: ['space', 'fantasy'], emoji: '🚀' },
      { id: 'ghost', name: 'Ghost', tags: ['fantasy'], emoji: '👻' },
      { id: 'alien', name: 'Alien', tags: ['fantasy', 'space'], emoji: '👽' },
      { id: 'fairy', name: 'Fairy', tags: ['fantasy'], emoji: '🧚' },
      { id: 'genie', name: 'Genie', tags: ['fantasy'], emoji: '🧞' },
      { id: 'explosion', name: 'Explosion', tags: ['effect'], emoji: '💥' },
      { id: 'magic', name: 'Magic Wand', tags: ['fantasy'], emoji: '🪄' },
    ],
  },
  {
    id: 'dance',
    name: 'Dance',
    sprites: [
      { id: 'disco', name: 'Disco Ball', tags: ['dance', 'music'], emoji: '🪩' },
      { id: 'microphone', name: 'Microphone', tags: ['dance', 'music'], emoji: '🎤' },
      { id: 'headphones', name: 'Headphones', tags: ['dance', 'music'], emoji: '🎧' },
      { id: 'notes', name: 'Music Notes', tags: ['dance', 'music'], emoji: '🎵' },
    ],
  },
  {
    id: 'music',
    name: 'Music',
    sprites: [
      { id: 'guitar', name: 'Guitar', tags: ['music'], emoji: '🎸' },
      { id: 'piano', name: 'Piano', tags: ['music'], emoji: '🎹' },
      { id: 'drum', name: 'Drum', tags: ['music'], emoji: '🥁' },
      { id: 'trumpet', name: 'Trumpet', tags: ['music'], emoji: '🎺' },
      { id: 'violin', name: 'Violin', tags: ['music'], emoji: '🎻' },
    ],
  },
  {
    id: 'sports',
    name: 'Sports',
    sprites: [
      { id: 'ball', name: 'Ball', tags: ['sports'], emoji: '⚪' },
      { id: 'soccer-ball', name: 'Soccer Ball', tags: ['sports'], emoji: '⚽' },
      { id: 'basketball', name: 'Basketball', tags: ['sports'], emoji: '🏀' },
      { id: 'baseball', name: 'Baseball', tags: ['sports'], emoji: '⚾' },
      { id: 'tennis', name: 'Tennis', tags: ['sports'], emoji: '🎾' },
      { id: 'trophy', name: 'Trophy', tags: ['sports'], emoji: '🏆' },
    ],
  },
  {
    id: 'food',
    name: 'Food',
    sprites: [
      { id: 'apple', name: 'Apple', tags: ['food'], emoji: '🍎' },
      { id: 'pizza', name: 'Pizza', tags: ['food'], emoji: '🍕' },
      { id: 'donut', name: 'Donut', tags: ['food'], emoji: '🍩' },
      { id: 'ice-cream', name: 'Ice Cream', tags: ['food'], emoji: '🍦' },
      { id: 'cake', name: 'Cake', tags: ['food'], emoji: '🎂' },
      { id: 'cookie', name: 'Cookie', tags: ['food'], emoji: '🍪' },
    ],
  },
  {
    id: 'fashion',
    name: 'Fashion',
    sprites: [
      { id: 'hat', name: 'Hat', tags: ['fashion'], emoji: '🎩' },
      { id: 'glasses', name: 'Glasses', tags: ['fashion'], emoji: '👓' },
      { id: 'crown', name: 'Crown', tags: ['fashion'], emoji: '👑' },
      { id: 'shoe', name: 'Shoe', tags: ['fashion'], emoji: '👟' },
      { id: 'bag', name: 'Bag', tags: ['fashion'], emoji: '👜' },
    ],
  },
  {
    id: 'things',
    name: 'Things',
    sprites: [
      { id: 'star', name: 'Star', tags: ['shape'], emoji: '⭐' },
      { id: 'coin', name: 'Coin', tags: ['money'], emoji: '🪙' },
      { id: 'heart', name: 'Heart', tags: ['shape'], emoji: '❤️' },
      { id: 'arrow', name: 'Arrow', tags: ['shape'], emoji: '⬆️' },
      { id: 'car', name: 'Car', tags: ['vehicle'], emoji: '🚗' },
      { id: 'bus', name: 'Bus', tags: ['vehicle'], emoji: '🚌' },
      { id: 'plane', name: 'Airplane', tags: ['vehicle'], emoji: '✈️' },
      { id: 'boat', name: 'Boat', tags: ['vehicle'], emoji: '⛵' },
      { id: 'house', name: 'House', tags: ['building'], emoji: '🏠' },
      { id: 'tree-sprite', name: 'Tree', tags: ['nature'], emoji: '🌳' },
      { id: 'sun', name: 'Sun', tags: ['nature'], emoji: '☀️' },
      { id: 'moon-sprite', name: 'Moon', tags: ['nature'], emoji: '🌙' },
      { id: 'cloud', name: 'Cloud', tags: ['nature'], emoji: '☁️' },
      { id: 'gift', name: 'Gift', tags: ['thing'], emoji: '🎁' },
      { id: 'key', name: 'Key', tags: ['thing'], emoji: '🔑' },
      { id: 'lamp', name: 'Lamp', tags: ['thing'], emoji: '💡' },
    ],
  },
  {
    id: 'letters',
    name: 'Letters',
    sprites: [
      { id: 'letter-a', name: 'A', tags: ['letter'], emoji: '🅰️' },
      { id: 'letter-b', name: 'B', tags: ['letter'], emoji: '🅱️' },
      { id: 'letter-ok', name: 'OK', tags: ['letter'], emoji: '🆗' },
      { id: 'number-1', name: 'One', tags: ['number'], emoji: '1️⃣' },
      { id: 'number-2', name: 'Two', tags: ['number'], emoji: '2️⃣' },
      { id: 'number-3', name: 'Three', tags: ['number'], emoji: '3️⃣' },
      { id: 'question', name: 'Question', tags: ['symbol'], emoji: '❓' },
      { id: 'exclaim', name: 'Exclamation', tags: ['symbol'], emoji: '❗' },
    ],
  },
];

const allSprites = [];
CATEGORIES.forEach((c) => { c.sprites.forEach((s) => allSprites.push(s)); });

export const SPRITE_LIBRARY = [
  { id: 'all', name: 'All', sprites: allSprites.slice() },
  ...CATEGORIES,
];

export function findLibrarySprite(id) {
  for (const cat of CATEGORIES) {
    const hit = cat.sprites.find((s) => s.id === id);
    if (hit) return hit;
  }
  return null;
}

export function getAllLibrarySprites() {
  return allSprites.slice();
}
