'use client';

export function FoodDeliverySimulationComingSoon({
  onComplete,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <div className="relative flex h-full min-h-[420px] flex-1 flex-col items-center justify-center gap-3 overflow-hidden bg-[color-mix(in_srgb,var(--color-bg-page)_96%,#060a1a)] p-6 text-center">
      <span className="text-4xl" aria-hidden>
        🍽️
      </span>
      <p className="m-0 text-lg font-black text-[var(--color-text-primary)]">
        Simulation — Coming Soon
      </p>
      <p className="m-0 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
        The 3D hotel room-service delivery missions are being built. Your assembly and coding are
        saved. Mark the delivery shift complete to continue.
      </p>
      {onComplete && (
        <button
          type="button"
          onClick={onComplete}
          className="diy-domain-btn-primary mt-3 px-5 py-2.5 text-xs font-black"
        >
          🏆 Delivery Shift Complete
        </button>
      )}
    </div>
  );
}
