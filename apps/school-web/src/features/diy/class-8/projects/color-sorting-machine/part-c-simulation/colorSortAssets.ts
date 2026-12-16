/**
 * Color Sorting Machine — 3D asset paths.
 * App paths `/models/…` → LMS `GET /lms/projects/files?folder=color-sorting-machine`
 * (+ `temperature-monitor` / `automatic-dustbin` for yard props) → `/cdn-models/…`
 * via ProjectModelsGate.
 */
const BASE = '/models/color-sorting-machine';

export const COLOR_SORT_MODELS = {
  factory: `${BASE}/factory.glb`,
  conveyor: `${BASE}/conveyor-machine.glb`,
  workerBeta: `${BASE}/worker-beta.glb`,
  workersAnimated: `${BASE}/workers-animated.glb`,
  packageBox: `${BASE}/package-box.glb`,
  plasticCrate: `${BASE}/plastic-crate.glb`,
  truckPack: `${BASE}/aperture-truck-container-pack.glb`,
  shippingContainer: `${BASE}/shipping-container-20ft.glb`,
  colorSensor: '/models/common/color-sensor-tcs3200.glb',
} as const;

/** Critical first-wave props for the sorting demo. */
export const COLOR_SORT_WARMUP = [
  COLOR_SORT_MODELS.factory,
  COLOR_SORT_MODELS.conveyor,
  COLOR_SORT_MODELS.packageBox,
  COLOR_SORT_MODELS.plasticCrate,
  COLOR_SORT_MODELS.colorSensor,
] as const;

/** Workers + yard cargo — load after the cover dismisses. */
export const COLOR_SORT_REST = [
  // Visitors rendered by the scene but previously in neither wave, so they
  // loaded the moment the conveyor scene showed people.
  '/models/automatic-dustbin/gentleman_reading_news_paper.glb',
  '/models/automatic-dustbin/low_poly_business_girl_002.glb',
  '/models/automatic-dustbin/sophia_animated_003_-_animated_3d_woman.glb',
  '/models/automatic-dustbin/two_people_met.glb',
  COLOR_SORT_MODELS.workerBeta,
  COLOR_SORT_MODELS.workersAnimated,
  COLOR_SORT_MODELS.truckPack,
  COLOR_SORT_MODELS.shippingContainer,
] as const;
