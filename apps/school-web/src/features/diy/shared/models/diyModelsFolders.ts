import type { Class5LabRoute } from '@/lib/class5-diy-projects';
import type { Class7LabRoute } from '@/lib/class7-diy-projects';
import type { Class8LabRoute } from '@/lib/class8-diy-projects';
import type { Class9LabRoute } from '@/lib/class9-diy-projects';
import type { Class10LabRoute } from '@/lib/class10-diy-projects';

/**
 * LMS `GET /lms/projects/files?folder=` values — same names as former
 * `public/models/<folder>/` directories (and S3 `models/<folder>/`).
 */
export const DIY_MODELS_FOLDERS = {
  // Class 6
  diylab: 'soil-dryness-detection',
  diylab2: 'motion-detection-light',
  diylab3: 'auto-headlight-system',
  diylab4: 'intrusion-alert-system',
  diylab5: 'obstacle-alert-system',
  diylab6: 'visitor-counter',
  diylab7: 'temperature-monitor',
  // Class 7 — folder names match `public/models/<folder>/` and LMS files API
  class7agritech: 'smart-rainwater-conservation',
  class7smartinfra: 'automatic-dustbin',
  class7mobility: 'display-parking-distance',
  class7defence: 'defence-security-alert',
  class7aerospace: 'launch-countdown-aerospace',
  class7it: 'password-authentication',
  class7alcohol: 'alcohol-detection-alert',
  // Class 8
  class8agritech: 'rainwater-tank-monitoring',
  class8smartinfra: 'smart-drainage-monitoring',
  class8mobility: 'engine-overheating-warning',
  class8defence: 'flood-level-monitoring',
  class8aerospace: 'aircraft-b-scope-radar',
  class8it: 'color-sorting-machine',
  class8health: 'smart-drip-level-monitoring',
  // Class 9
  class9agritech: 'crop-ripeness-analyzer',
  class9smartinfra: 'automated-waste-segregation',
  class9mobility: 'emergency-braking-system',
  class9defence: 'laser-protection-system',
  class9aerospace: 'space-debris-detection',
  class9it: 'smart-employee-login',
  class9health: 'patient-assistance-alert',
  // Class 10 — assembly models live in the shared common catalog
  class10agritech: 'common',
  class10smartinfra: 'common',
  class10mobility: 'common',
  class10defence: 'common',
  class10aerospace: 'common',
  class10it: 'common',
  class10health: 'common',
} as const satisfies Record<
  Class5LabRoute | Class7LabRoute | Class8LabRoute | Class9LabRoute | Class10LabRoute,
  string
>;

export type DiyModelsFolder =
  (typeof DIY_MODELS_FOLDERS)[keyof typeof DIY_MODELS_FOLDERS];

export function getDiyModelsFolder(
  labRoute: Class5LabRoute | Class7LabRoute | Class8LabRoute | Class9LabRoute | Class10LabRoute | string,
): string {
  const folder = DIY_MODELS_FOLDERS[labRoute as keyof typeof DIY_MODELS_FOLDERS];
  if (!folder) {
    throw new Error(`No DIY models folder registered for lab route: ${labRoute}`);
  }
  return folder;
}
