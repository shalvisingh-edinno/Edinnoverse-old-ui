'use client';

const FOOD_DELIVERY_SIM_URL = 'https://food-delivery-robot-seven.vercel.app';

export function FoodDeliverySimulation({
  onComplete: _onComplete,
  onRunAgain: _onRunAgain,
}: {
  onComplete?: () => void;
  onRunAgain?: () => void;
}) {
  return (
    <iframe
      title="Food Delivery Robot"
      src={FOOD_DELIVERY_SIM_URL}
      className="h-full min-h-[420px] w-full flex-1 border-0 bg-[#07140c]"
      allow="fullscreen"
    />
  );
}
