/** Stadium & arena background assets */
export const ARENA_BACKGROUNDS = {
  /** Full reference mockup — pitch, Mr. Ramesh, players, circuit cross-section */
  reference: '/assets/virtual-arena/arena-reference.png',
  hero: '/assets/virtual-arena/stadium-hero.png',
  greenfield: '/assets/virtual-arena/stadium-greenfield.png',
  dry: '/assets/virtual-arena/stadium-dry.png',
} as const;

export function grassColorHex(wetness: number, crackLevel: number): string {
  const healthy = 0x2e7d32;
  const dry = 0xc9a227;
  const cracked = 0x8d6e63;
  const t = 1 - wetness;
  const r = Math.round(46 + (168 - 46) * t * 0.6 + (141 - 46) * crackLevel * 0.4);
  const g = Math.round(125 + (118 - 125) * t * 0.5);
  const b = Math.round(50 + (99 - 50) * t);
  return `rgb(${r},${g},${b})`;
}

export function pickStadiumBackground(wetness: number, crackLevel: number): string {
  if (crackLevel > 0.42 || wetness < 0.32) return ARENA_BACKGROUNDS.dry;
  return ARENA_BACKGROUNDS.reference;
}

export function backgroundFilters(
  wetness: number,
  crackLevel: number,
  cloudCover: number,
  sunIntensity: number,
): string {
  const sat = 0.78 + wetness * 0.32;
  let bright = 0.88 + wetness * 0.1 + sunIntensity * 0.14;
  bright -= cloudCover * 0.28;
  bright = Math.max(0.52, Math.min(1.08, bright));
  const contrast = 1 + sunIntensity * 0.06 - cloudCover * 0.08;
  return `saturate(${sat}) brightness(${bright}) contrast(${contrast})`;
}

export function dryOverlayOpacity(crackLevel: number, wetness: number): number {
  if (crackLevel < 0.1 && wetness > 0.42) return 0;
  return Math.min(0.82, (1 - wetness) * 0.48 + crackLevel * 0.52);
}

export function effectiveSunlight(sunIntensity: number, cloudCover: number): number {
  return sunIntensity * (1 - cloudCover * 0.88);
}
