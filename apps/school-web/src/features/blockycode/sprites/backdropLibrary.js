/* Scratch 3.0–parity backdrop library.
   Categories match Scratch: Fantasy, Music, Sports, Outdoors, Indoors, Space, Underwater, Patterns.
   Visuals are original SVG scenes (not Scratch MIT assets) keyed by the same display names. */

function svgData(body) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">' +
    body +
    '</svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function scene(opts) {
  const sky = opts.sky || '#87CEEB';
  const ground = opts.ground || '#4caf50';
  const groundH = opts.groundH != null ? opts.groundH : 80;
  const extras = opts.extras || '';
  return svgData(
    '<rect width="480" height="360" fill="' + sky + '"/>' +
      extras +
      '<rect y="' + (360 - groundH) + '" width="480" height="' + groundH + '" fill="' + ground + '"/>',
  );
}

function stars(n, color) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = (i * 97 + 13) % 480;
    const y = (i * 53 + 7) % 280;
    const r = i % 5 === 0 ? 2.2 : 1.2;
    s += '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (color || '#fff') + '"/>';
  }
  return s;
}

function buildings(baseY, color) {
  let s = '';
  for (let b = 0; b < 10; b++) {
    const bw = 28 + ((b * 37) % 36);
    const bh = 70 + ((b * 61) % 160);
    s +=
      '<rect x="' +
      b * 48 +
      '" y="' +
      (baseY - bh) +
      '" width="' +
      bw +
      '" height="' +
      bh +
      '" fill="' +
      color +
      '"/>';
  }
  return s;
}

function makeBackdrop(id, name, category, tags, image) {
  return { id, name, category, tags: tags || [], image };
}

/** Build the full Scratch-named catalog with generated SVG previews. */
function buildLibrary() {
  const byCat = {
    Fantasy: [
      ['castle-1', 'Castle 1', scene({ sky: '#c5b0e8', ground: '#5d4e6d', extras: '<rect x="160" y="120" width="160" height="160" fill="#9b8bb4"/><polygon points="160,120 240,60 320,120" fill="#7a6a94"/><rect x="220" y="200" width="40" height="80" fill="#4a3a5a"/>' })],
      ['castle-2', 'Castle 2', scene({ sky: '#f0d4a8', ground: '#6b8f71', extras: '<rect x="80" y="140" width="100" height="140" fill="#d4c4a8"/><rect x="300" y="160" width="90" height="120" fill="#c4b498"/><polygon points="80,140 130,90 180,140" fill="#b8a888"/>' })],
      ['castle-3', 'Castle 3', scene({ sky: '#2a2040', ground: '#1a1528', groundH: 60, extras: stars(40) + '<rect x="180" y="100" width="120" height="200" fill="#3d3558"/><rect x="210" y="40" width="20" height="60" fill="#3d3558"/>' })],
      ['castle-4', 'Castle 4', scene({ sky: '#a8d8ff', ground: '#3d7a4a', extras: '<ellipse cx="240" cy="200" rx="90" ry="70" fill="#e8e0d0"/><rect x="200" y="200" width="80" height="80" fill="#d0c8b0"/>' })],
      ['witch-house', 'Witch House', scene({ sky: '#2d1b4e', ground: '#1a3a1a', extras: stars(30,'#ffeaa7') + '<polygon points="120,280 240,80 360,280" fill="#3a2a1a"/><rect x="210" y="200" width="40" height="80" fill="#1a1008"/>' })],
      ['woods', 'Woods', scene({ sky: '#87a878', ground: '#2d5a27', extras: '<ellipse cx="80" cy="220" rx="40" ry="70" fill="#1e4d1a"/><ellipse cx="160" cy="200" rx="50" ry="90" fill="#245a20"/><ellipse cx="280" cy="210" rx="45" ry="80" fill="#1e4d1a"/><ellipse cx="380" cy="190" rx="55" ry="100" fill="#2a6a24"/>' })],
    ],
    Music: [
      ['concert', 'Concert', scene({ sky: '#1a1028', ground: '#111', groundH: 100, extras: '<ellipse cx="240" cy="200" rx="160" ry="40" fill="#333"/><circle cx="120" cy="160" r="30" fill="#ff6b6b"/><circle cx="240" cy="140" r="35" fill="#4ecdc4"/><circle cx="360" cy="160" r="30" fill="#ffe66d"/>' })],
      ['spotlight', 'Spotlight', svgData('<rect width="480" height="360" fill="#0a0a12"/><polygon points="240,0 80,360 400,360" fill="rgba(255,255,200,.25)"/><ellipse cx="240" cy="300" rx="100" ry="30" fill="rgba(255,255,200,.35)"/>')],
      ['theater', 'Theater', scene({ sky: '#4a1520', ground: '#2a0a10', groundH: 90, extras: '<rect x="40" y="40" width="400" height="200" fill="#1a080c" stroke="#c9a227" stroke-width="8"/><rect x="60" y="60" width="360" height="160" fill="#0d0508"/>' })],
      ['theater-2', 'Theater 2', scene({ sky: '#2a1520', ground: '#1a0a10', extras: '<path d="M0,80 Q120,40 240,80 T480,80 L480,280 Q240,320 0,280 Z" fill="#8b1a2b"/>' })],
    ],
    Sports: [
      ['baseball-1', 'Baseball 1', scene({ sky: '#87CEEB', ground: '#3d8b37', extras: '<ellipse cx="240" cy="260" rx="120" ry="50" fill="#c4a574"/><circle cx="240" cy="260" r="8" fill="#fff"/>' })],
      ['baseball-2', 'Baseball 2', scene({ sky: '#6bb3d9', ground: '#2e7d32', extras: '<path d="M40,280 Q240,180 440,280" fill="none" stroke="#fff" stroke-width="3"/><rect x="220" y="200" width="40" height="80" fill="#8d6e63"/>' })],
      ['basketball-1', 'Basketball 1', scene({ sky: '#f5a623', ground: '#c47a1a', extras: '<rect x="200" y="80" width="80" height="200" fill="#e67e22"/><circle cx="240" cy="100" r="28" fill="none" stroke="#fff" stroke-width="4"/>' })],
      ['basketball-2', 'Basketball 2', scene({ sky: '#2c3e50', ground: '#e67e22', groundH: 120, extras: '<line x1="240" y1="40" x2="240" y2="200" stroke="#ecf0f1" stroke-width="4"/><circle cx="240" cy="80" r="30" fill="none" stroke="#ecf0f1" stroke-width="3"/>' })],
      ['playing-field', 'Playing Field', scene({ sky: '#87CEEB', ground: '#2e7d32', groundH: 200, extras: '<line x1="240" y1="160" x2="240" y2="360" stroke="#fff" stroke-width="2"/><circle cx="240" cy="260" r="40" fill="none" stroke="#fff" stroke-width="2"/>' })],
      ['pool', 'Pool', scene({ sky: '#87CEEB', ground: '#c2b280', groundH: 60, extras: '<rect x="60" y="100" width="360" height="180" rx="8" fill="#0288d1"/><rect x="80" y="120" width="320" height="140" fill="#03a9f4"/>' })],
      ['soccer', 'Soccer', scene({ sky: '#87CEEB', ground: '#43a047', groundH: 180, extras: '<rect x="40" y="200" width="80" height="100" fill="none" stroke="#fff" stroke-width="3"/><rect x="360" y="200" width="80" height="100" fill="none" stroke="#fff" stroke-width="3"/><circle cx="240" cy="280" r="35" fill="none" stroke="#fff" stroke-width="2"/>' })],
      ['soccer-2', 'Soccer 2', scene({ sky: '#64b5f6', ground: '#388e3c', groundH: 160, extras: '<ellipse cx="240" cy="280" rx="160" ry="50" fill="#2e7d32"/><circle cx="240" cy="270" r="12" fill="#fff"/>' })],
    ],
    Outdoors: [
      ['arctic', 'Arctic', scene({ sky: '#b3e5fc', ground: '#eceff1', groundH: 140, extras: '<ellipse cx="100" cy="220" rx="60" ry="30" fill="#fff"/><ellipse cx="320" cy="200" rx="80" ry="40" fill="#fff"/><circle cx="380" cy="60" r="36" fill="#fff9c4"/>' })],
      ['beach-malibu', 'Beach Malibu', scene({ sky: '#81d4fa', ground: '#f5e6c8', groundH: 100, extras: '<rect y="200" width="480" height="80" fill="#4fc3f7"/><circle cx="400" cy="70" r="40" fill="#ffeb3b"/>' })],
      ['beach-rio', 'Beach Rio', scene({ sky: '#029be5', ground: '#f4d03f', groundH: 90, extras: '<rect y="180" width="480" height="100" fill="#00bcd4"/><polygon points="80,280 140,140 200,280" fill="#2e7d32"/>' })],
      ['bench-with-view', 'Bench With View', scene({ sky: '#90caf9', ground: '#66bb6a', extras: '<rect x="160" y="240" width="160" height="20" fill="#6d4c41"/><rect x="170" y="260" width="12" height="40" fill="#5d4037"/><rect x="298" y="260" width="12" height="40" fill="#5d4037"/><ellipse cx="400" cy="120" rx="50" ry="30" fill="#fff"/>' })],
      ['blue-sky', 'Blue Sky', scene({ sky: '#4fc3f7', ground: '#66bb6a', groundH: 70, extras: '<ellipse cx="100" cy="80" rx="50" ry="28" fill="#fff"/><ellipse cx="300" cy="60" rx="60" ry="32" fill="#fff"/><circle cx="400" cy="50" r="35" fill="#ffeb3b"/>' })],
      ['blue-sky-2', 'Blue Sky 2', scene({ sky: '#29b6f6', ground: '#43a047', groundH: 90, extras: '<ellipse cx="200" cy="90" rx="70" ry="35" fill="#e3f2fd"/>' })],
      ['boardwalk', 'Boardwalk', scene({ sky: '#81d4fa', ground: '#8d6e63', groundH: 100, extras: '<rect y="200" width="480" height="60" fill="#4dd0e1"/><line x1="0" y1="280" x2="480" y2="280" stroke="#6d4c41" stroke-width="4"/>' })],
      ['canyon', 'Canyon', scene({ sky: '#ffcc80', ground: '#bf360c', groundH: 120, extras: '<polygon points="0,240 80,100 160,240" fill="#e64a19"/><polygon points="160,240 280,60 400,240" fill="#d84315"/><polygon points="360,240 440,120 480,240" fill="#bf360c"/>' })],
      ['city-with-water', 'City With Water', scene({ sky: '#90caf9', ground: '#0277bd', groundH: 100, extras: buildings(260, '#546e7a') })],
      ['colorful-city', 'Colorful City', scene({ sky: '#f8bbd0', ground: '#37474f', groundH: 50, extras: '<rect x="40" y="120" width="50" height="190" fill="#e91e63"/><rect x="110" y="80" width="60" height="230" fill="#9c27b0"/><rect x="190" y="140" width="45" height="170" fill="#3f51b5"/><rect x="250" y="100" width="55" height="210" fill="#00bcd4"/><rect x="320" y="60" width="50" height="250" fill="#ff9800"/><rect x="390" y="130" width="50" height="180" fill="#4caf50"/>' })],
      ['farm', 'Farm', scene({ sky: '#81d4fa', ground: '#8bc34a', extras: '<rect x="300" y="160" width="100" height="120" fill="#ef5350"/><polygon points="300,160 350,110 400,160" fill="#c62828"/><rect x="60" y="220" width="80" height="60" fill="#8d6e63"/>' })],
      ['field-at-mit', 'Field At Mit', scene({ sky: '#64b5f6', ground: '#7cb342', groundH: 160, extras: '<rect x="40" y="100" width="120" height="100" fill="#eceff1"/><rect x="200" y="80" width="80" height="120" fill="#cfd8dc"/>' })],
      ['flowers', 'Flowers', scene({ sky: '#b3e5fc', ground: '#66bb6a', extras: '<circle cx="80" cy="240" r="18" fill="#e91e63"/><circle cx="160" cy="220" r="16" fill="#ffeb3b"/><circle cx="240" cy="250" r="20" fill="#9c27b0"/><circle cx="320" cy="230" r="15" fill="#ff5722"/><circle cx="400" cy="245" r="18" fill="#2196f3"/>' })],
      ['forest', 'Forest', scene({ sky: '#a5d6a7', ground: '#2e7d32', extras: '<polygon points="40,300 90,140 140,300" fill="#1b5e20"/><polygon points="120,300 180,100 240,300" fill="#2e7d32"/><polygon points="220,300 280,130 340,300" fill="#1b5e20"/><polygon points="320,300 390,90 460,300" fill="#33691e"/>' })],
      ['garden-rock', 'Garden-rock', scene({ sky: '#80cbc4', ground: '#558b2f', extras: '<ellipse cx="200" cy="260" rx="50" ry="30" fill="#78909c"/><ellipse cx="300" cy="270" rx="40" ry="22" fill="#90a4ae"/><circle cx="100" cy="220" r="22" fill="#f44336"/>' })],
      ['greek-theater', 'Greek Theater', scene({ sky: '#ffe082', ground: '#a1887f', extras: '<path d="M40,300 Q240,80 440,300" fill="none" stroke="#bcaaa4" stroke-width="20"/><ellipse cx="240" cy="280" rx="80" ry="30" fill="#8d6e63"/>' })],
      ['hay-field', 'Hay Field', scene({ sky: '#81d4fa', ground: '#f9a825', groundH: 180, extras: '<ellipse cx="120" cy="240" rx="40" ry="25" fill="#fbc02d"/><ellipse cx="280" cy="220" rx="50" ry="30" fill="#f9a825"/>' })],
      ['hill', 'Hill', scene({ sky: '#81d4fa', ground: '#43a047', groundH: 40, extras: '<ellipse cx="240" cy="300" rx="280" ry="120" fill="#66bb6a"/><circle cx="380" cy="60" r="40" fill="#ffeb3b"/>' })],
      ['jungle', 'Jungle', scene({ sky: '#26a69a', ground: '#1b5e20', extras: '<ellipse cx="60" cy="180" rx="50" ry="100" fill="#2e7d32"/><ellipse cx="160" cy="160" rx="60" ry="120" fill="#1b5e20"/><ellipse cx="300" cy="170" rx="55" ry="110" fill="#33691e"/><ellipse cx="420" cy="150" rx="50" ry="130" fill="#2e7d32"/>' })],
      ['jurassic', 'Jurassic', scene({ sky: '#ff8a65', ground: '#558b2f', extras: '<polygon points="100,280 160,80 220,280" fill="#37474f"/><polygon points="280,280 360,60 440,280" fill="#455a64"/><ellipse cx="80" cy="100" rx="40" ry="20" fill="#ffcc80"/>' })],
      ['metro', 'Metro', scene({ sky: '#78909c', ground: '#37474f', groundH: 60, extras: buildings(300, '#263238') + '<rect y="300" width="480" height="8" fill="#ffeb3b"/>' })],
      ['mountain', 'Mountain', scene({ sky: '#90caf9', ground: '#66bb6a', extras: '<polygon points="0,300 120,80 240,300" fill="#78909c"/><polygon points="160,300 300,40 440,300" fill="#607d8b"/><polygon points="280,300 400,100 480,300" fill="#546e7a"/>' })],
      ['mural', 'Mural', svgData('<rect width="480" height="360" fill="#eceff1"/><rect x="40" y="40" width="400" height="280" fill="#fff"/><rect x="60" y="60" width="80" height="80" fill="#e91e63"/><rect x="160" y="60" width="80" height="80" fill="#2196f3"/><rect x="260" y="60" width="80" height="80" fill="#ffeb3b"/><rect x="360" y="60" width="60" height="80" fill="#4caf50"/><rect x="60" y="160" width="360" height="120" fill="#9c27b0"/>')],
      ['night-city', 'Night City', scene({ sky: '#0d1b2a', ground: '#1b263b', groundH: 40, extras: stars(50) + buildings(320, '#1b263b') })],
      ['pathway', 'Pathway', scene({ sky: '#81d4fa', ground: '#66bb6a', extras: '<path d="M180,360 Q240,200 300,360" fill="#a1887f"/><ellipse cx="100" cy="180" rx="40" ry="70" fill="#2e7d32"/>' })],
      ['playground', 'Playground', scene({ sky: '#81d4fa', ground: '#8d6e63', extras: '<circle cx="140" cy="200" r="50" fill="#ef5350"/><rect x="280" y="160" width="120" height="20" fill="#ffeb3b"/><rect x="300" y="180" width="16" height="100" fill="#795548"/><rect x="364" y="180" width="16" height="100" fill="#795548"/>' })],
      ['savanna', 'Savanna', scene({ sky: '#ffcc80', ground: '#c0a060', groundH: 140, extras: '<circle cx="400" cy="70" r="45" fill="#ff9800"/><ellipse cx="100" cy="200" rx="20" ry="60" fill="#5d4037"/><ellipse cx="100" cy="150" rx="40" ry="30" fill="#2e7d32"/>' })],
      ['school', 'School', scene({ sky: '#90caf9', ground: '#7cb342', extras: '<rect x="100" y="120" width="280" height="160" fill="#ef9a9a"/><rect x="200" y="200" width="50" height="80" fill="#5d4037"/><polygon points="100,120 240,60 380,120" fill="#c62828"/>' })],
      ['slopes', 'Slopes', scene({ sky: '#b3e5fc', ground: '#eceff1', groundH: 60, extras: '<polygon points="0,200 200,80 200,360 0,360" fill="#e0e0e0"/><polygon points="200,100 480,40 480,360 200,360" fill="#f5f5f5"/>' })],
      ['tree', 'Tree', scene({ sky: '#81d4fa', ground: '#66bb6a', extras: '<rect x="220" y="180" width="40" height="120" fill="#6d4c41"/><ellipse cx="240" cy="140" rx="80" ry="70" fill="#2e7d32"/>' })],
      ['urban', 'Urban', scene({ sky: '#b0bec5', ground: '#455a64', groundH: 50, extras: buildings(310, '#607d8b') })],
      ['wall-1', 'Wall 1', svgData('<rect width="480" height="360" fill="#bcaaa4"/><line x1="0" y1="90" x2="480" y2="90" stroke="#8d6e63" stroke-width="3"/><line x1="0" y1="180" x2="480" y2="180" stroke="#8d6e63" stroke-width="3"/><line x1="0" y1="270" x2="480" y2="270" stroke="#8d6e63" stroke-width="3"/>')],
      ['wall-2', 'Wall 2', svgData('<rect width="480" height="360" fill="#90a4ae"/><rect x="0" y="0" width="160" height="360" fill="#78909c"/><rect x="320" y="0" width="160" height="360" fill="#78909c"/>')],
      ['water-and-rocks', 'Water And Rocks', scene({ sky: '#4fc3f7', ground: '#0277bd', groundH: 160, extras: '<ellipse cx="80" cy="240" rx="40" ry="25" fill="#78909c"/><ellipse cx="200" cy="260" rx="50" ry="30" fill="#607d8b"/><ellipse cx="380" cy="230" rx="45" ry="28" fill="#546e7a"/>' })],
      ['winter', 'Winter', scene({ sky: '#e3f2fd', ground: '#eceff1', groundH: 120, extras: stars(25, '#90caf9') + '<ellipse cx="120" cy="100" rx="40" ry="20" fill="#fff"/><ellipse cx="300" cy="70" rx="50" ry="22" fill="#fff"/>' })],
      ['woods-and-bench', 'Woods And Bench', scene({ sky: '#a5d6a7', ground: '#558b2f', extras: '<ellipse cx="80" cy="180" rx="45" ry="90" fill="#2e7d32"/><ellipse cx="400" cy="170" rx="50" ry="100" fill="#1b5e20"/><rect x="180" y="250" width="120" height="16" fill="#6d4c41"/>' })],
      ['desert', 'Desert', scene({ sky: '#ffe082', ground: '#f4d03f', groundH: 160, extras: '<circle cx="400" cy="60" r="45" fill="#ff9800"/><ellipse cx="120" cy="220" rx="30" ry="50" fill="#66bb6a"/><ellipse cx="280" cy="240" rx="25" ry="40" fill="#43a047"/>' })],
      ['night-city-street', 'Night City With Street', scene({ sky: '#0a1628', ground: '#1a1a2e', groundH: 80, extras: stars(40) + buildings(280, '#16213e') + '<rect y="280" width="480" height="20" fill="#333"/><rect y="288" width="480" height="4" fill="#ffeb3b"/>' })],
      ['wetland', 'Wetland', scene({ sky: '#80cbc4', ground: '#4db6ac', groundH: 140, extras: '<ellipse cx="100" cy="200" rx="15" ry="50" fill="#2e7d32"/><ellipse cx="200" cy="190" rx="18" ry="60" fill="#1b5e20"/><ellipse cx="340" cy="210" rx="14" ry="45" fill="#33691e"/>' })],
    ],
    Indoors: [
      ['bedroom-1', 'Bedroom 1', svgData('<rect width="480" height="360" fill="#ffe0b2"/><rect y="260" width="480" height="100" fill="#d7ccc8"/><rect x="40" y="180" width="160" height="80" fill="#ef9a9a"/><rect x="300" y="60" width="120" height="140" fill="#90caf9"/>')],
      ['bedroom-2', 'Bedroom 2', svgData('<rect width="480" height="360" fill="#e1bee7"/><rect y="280" width="480" height="80" fill="#b39ddb"/><rect x="60" y="160" width="140" height="120" fill="#ce93d8"/><circle cx="380" cy="80" r="40" fill="#fff59d"/>')],
      ['bedroom-3', 'Bedroom 3', svgData('<rect width="480" height="360" fill="#b3e5fc"/><rect y="250" width="480" height="110" fill="#81d4fa"/><rect x="280" y="140" width="160" height="110" fill="#4fc3f7"/><rect x="40" y="200" width="100" height="50" fill="#0288d1"/>')],
      ['chalkboard', 'Chalkboard', svgData('<rect width="480" height="360" fill="#5d4037"/><rect x="40" y="40" width="400" height="260" fill="#2e7d32" stroke="#8d6e63" stroke-width="12"/><text x="120" y="180" fill="#a5d6a7" font-size="28" font-family="sans-serif">A B C</text>')],
      ['hall', 'Hall', svgData('<rect width="480" height="360" fill="#eceff1"/><polygon points="0,0 240,120 240,360 0,360" fill="#cfd8dc"/><polygon points="480,0 240,120 240,360 480,360" fill="#b0bec5"/><rect x="220" y="120" width="40" height="240" fill="#90a4ae"/>')],
      ['party', 'Party', svgData('<rect width="480" height="360" fill="#4a148c"/><circle cx="80" cy="60" r="20" fill="#e91e63"/><circle cx="200" cy="40" r="16" fill="#ffeb3b"/><circle cx="320" cy="70" r="22" fill="#00bcd4"/><circle cx="400" cy="50" r="18" fill="#ff5722"/><rect y="280" width="480" height="80" fill="#6a1b9a"/>')],
      ['refrigerator', 'Refrigerator', svgData('<rect width="480" height="360" fill="#eceff1"/><rect x="140" y="40" width="200" height="300" rx="8" fill="#cfd8dc" stroke="#90a4ae" stroke-width="4"/><line x1="140" y1="160" x2="340" y2="160" stroke="#90a4ae" stroke-width="3"/><circle cx="310" cy="120" r="6" fill="#78909c"/><circle cx="310" cy="220" r="6" fill="#78909c"/>')],
      ['room-1', 'Room 1', svgData('<rect width="480" height="360" fill="#fff8e1"/><rect y="280" width="480" height="80" fill="#d7ccc8"/><rect x="40" y="100" width="100" height="180" fill="#a1887f"/><rect x="340" y="80" width="100" height="100" fill="#90caf9"/>')],
      ['room-2', 'Room 2', svgData('<rect width="480" height="360" fill="#e8f5e9"/><rect y="260" width="480" height="100" fill="#a5d6a7"/><rect x="60" y="140" width="120" height="120" fill="#81c784"/><rect x="300" y="100" width="140" height="160" fill="#66bb6a"/>')],
    ],
    Space: [
      ['galaxy', 'Galaxy', svgData('<rect width="480" height="360" fill="#0a0514"/>' + stars(70) + '<ellipse cx="240" cy="180" rx="100" ry="40" fill="none" stroke="#ce93d8" stroke-width="8" opacity=".6"/><circle cx="240" cy="180" r="30" fill="#7e57c2"/>')],
      ['moon', 'Moon', svgData('<rect width="480" height="360" fill="#0d1117"/>' + stars(50) + '<circle cx="320" cy="120" r="70" fill="#eceff1"/><circle cx="300" cy="100" r="12" fill="#b0bec5"/><circle cx="350" cy="140" r="8" fill="#b0bec5"/>')],
      ['nebula', 'Nebula', svgData('<rect width="480" height="360" fill="#12061f"/><ellipse cx="200" cy="160" rx="140" ry="90" fill="#6a1b9a" opacity=".5"/><ellipse cx="300" cy="200" rx="120" ry="70" fill="#ad1457" opacity=".4"/>' + stars(40))],
      ['neon-tunnel', 'Neon Tunnel', svgData('<rect width="480" height="360" fill="#050510"/><ellipse cx="240" cy="180" rx="200" ry="150" fill="none" stroke="#e91e63" stroke-width="6"/><ellipse cx="240" cy="180" rx="140" ry="100" fill="none" stroke="#00bcd4" stroke-width="5"/><ellipse cx="240" cy="180" rx="80" ry="55" fill="none" stroke="#ffeb3b" stroke-width="4"/><circle cx="240" cy="180" r="20" fill="#fff"/>')],
      ['space', 'Space', scene({ sky: '#05050f', ground: '#05050f', groundH: 0, extras: stars(60) })],
      ['space-city-1', 'Space City 1', scene({ sky: '#1a0533', ground: '#0d0221', groundH: 50, extras: stars(40) + buildings(310, '#4a148c') })],
      ['space-city-2', 'Space City 2', scene({ sky: '#0a1628', ground: '#05101c', groundH: 40, extras: stars(45) + buildings(320, '#1565c0') })],
      ['spaceship', 'Spaceship', svgData('<rect width="480" height="360" fill="#111"/><rect x="0" y="0" width="480" height="60" fill="#222"/><rect x="0" y="300" width="480" height="60" fill="#222"/><circle cx="100" cy="80" r="20" fill="#4fc3f7"/><circle cx="200" cy="80" r="20" fill="#4fc3f7"/><rect x="80" y="140" width="320" height="120" fill="#37474f" rx="10"/>' + stars(20))],
      ['stars', 'Stars', svgData('<rect width="480" height="360" fill="#000014"/>' + stars(90))],
    ],
    Underwater: [
      ['underwater-1', 'Underwater 1', scene({ sky: '#0288d1', ground: '#01579b', groundH: 80, extras: '<ellipse cx="80" cy="100" rx="20" ry="30" fill="rgba(255,255,255,.2)"/><ellipse cx="200" cy="160" rx="25" ry="40" fill="rgba(255,255,255,.15)"/><ellipse cx="360" cy="80" rx="18" ry="28" fill="rgba(255,255,255,.2)"/><ellipse cx="120" cy="280" rx="40" ry="20" fill="#26a69a"/>' })],
      ['underwater-2', 'Underwater 2', scene({ sky: '#01579b', ground: '#003c6c', groundH: 100, extras: '<path d="M0,80 Q120,60 240,80 T480,80" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3"/><path d="M0,140 Q120,120 240,140 T480,140" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="3"/><circle cx="300" cy="220" r="40" fill="#00838f"/>' })],
      ['underwater', 'Underwater', scene({ sky: '#0288d1', ground: '#01579b', groundH: 60, extras: '<path d="M0,100 Q100,80 200,100 T400,100 T480,100" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="2"/>' })],
    ],
    Patterns: [
      ['circles', 'Circles', svgData('<rect width="480" height="360" fill="#e8eaf6"/>' + Array.from({ length: 24 }, (_, i) => '<circle cx="' + ((i % 6) * 80 + 40) + '" cy="' + (Math.floor(i / 6) * 90 + 45) + '" r="28" fill="' + ['#5c6bc0', '#7986cb', '#9fa8da', '#c5cae9'][i % 4] + '"/>').join(''))],
      ['hearts', 'Hearts', svgData('<rect width="480" height="360" fill="#fce4ec"/>' + Array.from({ length: 12 }, (_, i) => '<text x="' + ((i % 4) * 120 + 40) + '" y="' + (Math.floor(i / 4) * 110 + 80) + '" font-size="48">❤️</text>').join(''))],
      ['light', 'Light', svgData('<defs><radialGradient id="g" cx="50%" cy="40%"><stop offset="0%" stop-color="#fffde7"/><stop offset="100%" stop-color="#fff59d"/></radialGradient></defs><rect width="480" height="360" fill="url(#g)"/>')],
      ['rays', 'Rays', svgData('<rect width="480" height="360" fill="#fff8e1"/>' + Array.from({ length: 12 }, (_, i) => { const a = (i * 30 * Math.PI) / 180; const x = 240 + Math.cos(a) * 400; const y = 180 + Math.sin(a) * 400; return '<line x1="240" y1="180" x2="' + x + '" y2="' + y + '" stroke="#ffcc02" stroke-width="24" opacity=".5"/>'; }).join(''))],
      ['stripes', 'Stripes', svgData('<rect width="480" height="360" fill="#fff"/>' + Array.from({ length: 10 }, (_, i) => '<rect y="' + i * 36 + '" width="480" height="18" fill="' + (i % 2 ? '#e91e63' : '#2196f3') + '"/>').join(''))],
      ['xy-grid', 'Xy-grid', svgData('<rect width="480" height="360" fill="#fff"/><g stroke="#e0e0e0" stroke-width="1">' + Array.from({ length: 25 }, (_, i) => '<line x1="' + i * 20 + '" y1="0" x2="' + i * 20 + '" y2="360"/><line x1="0" y1="' + i * 20 + '" x2="480" y2="' + i * 20 + '"/>').join('') + '</g><line x1="240" y1="0" x2="240" y2="360" stroke="#ff6680" stroke-width="2"/><line x1="0" y1="180" x2="480" y2="180" stroke="#4c97ff" stroke-width="2"/>')],
      ['xy-grid-20px', 'Xy-grid-20px', null],
      ['xy-grid-30px', 'Xy-grid-30px', null],
      ['grid', 'Grid', null],
      ['blank', 'Blank', svgData('<rect width="480" height="360" fill="#ffffff"/>')],
      ['sky', 'Sky', null],
      ['city', 'City', null],
    ],
  };

  // Procedural fallbacks share runtime canvas draws; give simple thumbs
  const proceduralThumbs = {
    grid: svgData('<rect width="480" height="360" fill="#fff"/><g stroke="#e5e5f0">' + Array.from({ length: 24 }, (_, i) => '<line x1="' + i * 20 + '" y1="0" x2="' + i * 20 + '" y2="360"/><line x1="0" y1="' + i * 20 + '" x2="480" y2="' + i * 20 + '"/>').join('') + '</g>'),
    sky: svgData('<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#87CEEB"/><stop offset="100%" stop-color="#e0f7ff"/></linearGradient></defs><rect width="480" height="360" fill="url(#s)"/><rect y="300" width="480" height="60" fill="#4caf50"/>'),
    city: svgData('<rect width="480" height="360" fill="#1a1a2e"/>' + buildings(360, '#33334d')),
    'xy-grid-20px': svgData('<rect width="480" height="360" fill="#fff"/><g stroke="#ddd">' + Array.from({ length: 24 }, (_, i) => '<line x1="' + i * 20 + '" y1="0" x2="' + i * 20 + '" y2="360"/><line x1="0" y1="' + i * 20 + '" x2="480" y2="' + i * 20 + '"/>').join('') + '</g>'),
    'xy-grid-30px': svgData('<rect width="480" height="360" fill="#fff"/><g stroke="#ddd">' + Array.from({ length: 16 }, (_, i) => '<line x1="' + i * 30 + '" y1="0" x2="' + i * 30 + '" y2="360"/><line x1="0" y1="' + i * 30 + '" x2="480" y2="' + i * 30 + '"/>').join('') + '</g>'),
  };

  const categories = [];
  const allItems = [];

  Object.keys(byCat).forEach((catName) => {
    const items = byCat[catName].map(([id, name, image]) => {
      const img = image || proceduralThumbs[id] || proceduralThumbs.grid;
      const entry = makeBackdrop(id, name, catName, [catName.toLowerCase(), name.toLowerCase()], img);
      // Mark built-in procedural draws so runtime can prefer canvas code for classics
      if (['grid', 'sky', 'space', 'underwater', 'city', 'blank', 'xy-grid', 'xy-grid-20px', 'xy-grid-30px'].includes(id)) {
        entry.procedural = id === 'xy-grid' || id === 'xy-grid-20px' || id === 'xy-grid-30px' ? 'grid' : id;
      }
      allItems.push(entry);
      return entry;
    });
    categories.push({ id: catName.toLowerCase(), name: catName, backdrops: items });
  });

  categories.unshift({ id: 'all', name: 'All', backdrops: allItems.slice() });
  return categories;
}

export const BACKDROP_LIBRARY = buildLibrary();

export function findLibraryBackdrop(id) {
  for (const cat of BACKDROP_LIBRARY) {
    if (cat.id === 'all') continue;
    const hit = cat.backdrops.find((b) => b.id === id || b.name === id);
    if (hit) return hit;
  }
  return null;
}

export function getAllBackdropEntries() {
  const all = BACKDROP_LIBRARY.find((c) => c.id === 'all');
  return all ? all.backdrops.slice() : [];
}

/** Dropdown options for Blockly: [label, id] */
export function getBackdropLibraryOptions() {
  return getAllBackdropEntries().map((b) => [b.name, b.id]);
}
