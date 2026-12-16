/** Models for the Alcohol Detection ambulance-bay simulation. */
export const ALCOHOL_MODELS = {
  /** Same hospital GLB + framing as Class 6 Patient Temperature. */
  hospital: '/models/temperature-monitor/hospital.glb?v=front-yaw-p90',
  stand: '/models/alcohol-detection-alert/gm_hospitals_stand_design.glb',
  clipboardMedic: '/models/alcohol-detection-alert/medical_professional_with_clipboard.glb',
  /**
   * Hospital nurse walk — same Mixamo nurse as Smart Drip (FBX keeps skinned mesh;
   * GLB convert breaks it). Replaces alcohol `walking.fbx` schoolgirl.
   */
  driverWalk: '/models/smart-drip-level-monitoring/nurse-standard-walk.fbx?v=nurse-1',
  vomiting: '/models/alcohol-detection-alert/laying_vomiting.glb',
  stretcher: '/models/alcohol-detection-alert/old_hospital_stretcher.glb',
  fleetAmbulance: '/models/alcohol-detection-alert/stw_ambulance.glb',
  mq3: '/models/common/MQ3 Sensor.glb',
  arduino: '/models/common/arduino-uno.glb',
  led: '/models/common/led.glb',
  buzzer: '/models/common/Buzzer.glb',
} as const;
