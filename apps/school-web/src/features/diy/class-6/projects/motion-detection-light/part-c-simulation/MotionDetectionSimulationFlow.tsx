'use client';

const MOTION_DETECTION_SIM_URL = 'https://motion-detection-light-system.vercel.app';

export function MotionDetectionSimulationFlow({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Motion Detection Light System"
      src={MOTION_DETECTION_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
