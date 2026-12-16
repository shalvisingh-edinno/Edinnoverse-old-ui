/**
 * Smart Drip Level Monitoring — 3D asset paths.
 * App paths `/models/…` → LMS `GET /lms/projects/files?folder=smart-drip-level-monitoring`
 * (+ `temperature-monitor` for ward props) → `/cdn-models/…` via ProjectModelsGate.
 * Nurse Mixamo clips stay FBX (not GLB) — loaded from the same CDN catalog.
 */
const TEMP = '/models/temperature-monitor';
const DRIP = '/models/smart-drip-level-monitoring';

export const SMART_DRIP_MODELS = {
  hospital: `${TEMP}/hospital.glb?v=front-yaw-p90`,
  bed: `${TEMP}/hospital_bed.glb`,
  sleeper: `${TEMP}/hoda_sleeping.glb`,
  /** IV saline drip stand — CDN via smart-drip-level-monitoring folder API. */
  salineStand: `${DRIP}/saline_stand.glb`,
  /** Mixamo Standing Torch Light — CDN FBX (GLB breaks skinned mesh). */
  nurseStanding: `${DRIP}/nurse-standing-torch.fbx`,
  /** Mixamo Standard Walk — CDN FBX (GLB breaks skinned mesh). */
  nurseWalking: `${DRIP}/nurse-standard-walk.fbx`,
  bedCurtain: `${TEMP}/bed_curtain_vital_monitor.glb`,
  reception: `${TEMP}/hospital_reception.glb`,
  ukswStation: `${TEMP}/rumah_sakit_uksw.glb?v=opt-webp-1`,
} as const;

/** Exterior first paint — hospital shell only. Fleet / shops / ward load after. */
export const SMART_DRIP_EXTERIOR_WARMUP = [SMART_DRIP_MODELS.hospital] as const;
