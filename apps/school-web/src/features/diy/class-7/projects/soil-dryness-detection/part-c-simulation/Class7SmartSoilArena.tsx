'use client';

const SOIL_DRYNESS_SIM_URL = 'https://soil-dryness-detection.vercel.app';

interface Class7SmartSoilArenaProps {
  onComplete?: () => void;
}

/** Class 7 Part C — the hosted soil-dryness simulation, on this screen. */
export function Class7SmartSoilArena(_props: Class7SmartSoilArenaProps) {
  return (
    <iframe
      title="Soil Dryness Detection"
      src={SOIL_DRYNESS_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
