import type { DiyProblemStoryConfig } from './types';
import { soilDrynessProblemStory } from '@/features/diy/class-6/projects/soil-dryness-indicator/problem-story/scenes';
import { motionDetectionProblemStory } from '@/features/diy/class-6/projects/motion-detection-light/problem-story/scenes';
import { obstacleAlertProblemStory } from '@/features/diy/class-6/projects/obstacle-alert-system/problem-story/scenes';
import { intrusionAlertProblemStory } from '@/features/diy/class-6/projects/intrusion-alert-system/problem-story/scenes';
import { visitorCounterProblemStory } from '@/features/diy/class-6/projects/visitor-counter/problem-story/scenes';
import { tempMonitorProblemStory } from '@/features/diy/class-6/projects/temperature-monitor/problem-story/scenes';
import { passwordAuthProblemStory } from '@/features/diy/class-7/projects/secure-access-it/problem-story/scenes';
import { alcoholDetectionProblemStory } from '@/features/diy/class-7/projects/alcohol-detection-alert/problem-story/scenes';
import { launchCountdownProblemStory } from '@/features/diy/class-7/projects/launch-countdown-aerospace/problem-story/scenes';
import { smokeAlertProblemStory } from '@/features/diy/class-7/projects/defence-security-alert/problem-story/scenes';
import { automaticDustbinProblemStory } from '@/features/diy/class-7/projects/automatic-dustbin/problem-story/scenes';
import { smartRainwaterProblemStory } from '@/features/diy/class-7/projects/smart-rainwater-conservation/problem-story/scenes';
import { displayParkingDistanceProblemStory } from '@/features/diy/class-7/projects/display-parking-distance/problem-story/scenes';
import { autoHeadlightProblemStory } from '../../class-6/projects/auto-headlight-system/problem-story/scenes';
import { CLASS_8_PROJECT_CONTENT } from '@/features/diy/class-8/projects/class8ProjectContent';
import { CLASS_9_PROJECT_CONTENT } from '@/features/diy/class-9/projects/class9ProjectContent';
import { smartSeedSortingStory } from '@/features/diy/class-10/projects/smart-seed-sorting/content';
import { smartFloorCleaningStory } from '@/features/diy/class-10/projects/smart-floor-cleaning/content';
import { smartCarWiperStory } from '@/features/diy/class-10/projects/smart-car-wiper/content';
import { fireResponseStory } from '@/features/diy/class-10/projects/fire-response-robot/content';
import { smartSatelliteLandingStory } from '@/features/diy/class-10/projects/smart-satellite-landing/content';
import { foodDeliveryRobotStory } from '@/features/diy/class-10/projects/food-delivery-robot/content';
import { smartPulseRateStory } from '@/features/diy/class-10/projects/smart-pulse-rate-monitoring/content';

/** Problem stories keyed by LMS lab route (chapter DIY button → labId). */
export const DIY_PROBLEM_STORIES: Record<string, DiyProblemStoryConfig> = {
  diylab: soilDrynessProblemStory,
  diylab2: motionDetectionProblemStory,
  diylab3: autoHeadlightProblemStory,
  diylab4: intrusionAlertProblemStory,
  diylab5: obstacleAlertProblemStory,
  diylab6: visitorCounterProblemStory,
  diylab7: tempMonitorProblemStory,
  class7agritech: smartRainwaterProblemStory,
  class7it: passwordAuthProblemStory,
  class7alcohol: alcoholDetectionProblemStory,
  class7aerospace: launchCountdownProblemStory,
  class7defence: smokeAlertProblemStory,
  class7smartinfra: automaticDustbinProblemStory,
  class7mobility: displayParkingDistanceProblemStory,
  class8agritech: CLASS_8_PROJECT_CONTENT.class8agritech.story,
  class8smartinfra: CLASS_8_PROJECT_CONTENT.class8smartinfra.story,
  class8mobility: CLASS_8_PROJECT_CONTENT.class8mobility.story,
  class8defence: CLASS_8_PROJECT_CONTENT.class8defence.story,
  class8aerospace: CLASS_8_PROJECT_CONTENT.class8aerospace.story,
  class8it: CLASS_8_PROJECT_CONTENT.class8it.story,
  class8health: CLASS_8_PROJECT_CONTENT.class8health.story,
  class9agritech: CLASS_9_PROJECT_CONTENT.class9agritech.story,
  class9smartinfra: CLASS_9_PROJECT_CONTENT.class9smartinfra.story,
  class9mobility: CLASS_9_PROJECT_CONTENT.class9mobility.story,
  class9defence: CLASS_9_PROJECT_CONTENT.class9defence.story,
  class9aerospace: CLASS_9_PROJECT_CONTENT.class9aerospace.story,
  class9it: CLASS_9_PROJECT_CONTENT.class9it.story,
  class9health: CLASS_9_PROJECT_CONTENT.class9health.story,
  class10agritech: smartSeedSortingStory,
  class10smartinfra: smartFloorCleaningStory,
  class10mobility: smartCarWiperStory,
  class10defence: fireResponseStory,
  class10aerospace: smartSatelliteLandingStory,
  class10it: foodDeliveryRobotStory,
  class10health: smartPulseRateStory,
};

export function getProblemStoryForLab(labRoute: string): DiyProblemStoryConfig | undefined {
  return DIY_PROBLEM_STORIES[labRoute];
}
