import type { DiyPreAssemblyQuizConfig } from './types';
import { soilPreAssemblyQuiz } from '@/features/diy/class-6/projects/soil-dryness-indicator/pre-assembly-quiz/quiz';
import { motionPreAssemblyQuiz } from '@/features/diy/class-6/projects/motion-detection-light/pre-assembly-quiz/quiz';
import { passwordAuthPreAssemblyQuiz } from '@/features/diy/class-7/projects/secure-access-it/pre-assembly-quiz/quiz';
import { alcoholDetectionPreAssemblyQuiz } from '@/features/diy/class-7/projects/alcohol-detection-alert/pre-assembly-quiz/quiz';
import { launchCountdownPreAssemblyQuiz } from '@/features/diy/class-7/projects/launch-countdown-aerospace/pre-assembly-quiz/quiz';
import { smokeAlertPreAssemblyQuiz } from '@/features/diy/class-7/projects/defence-security-alert/pre-assembly-quiz/quiz';
import { obstaclePreAssemblyQuiz } from '@/features/diy/class-6/projects/obstacle-alert-system/pre-assembly-quiz/quiz';
import { intrusionPreAssemblyQuiz } from '@/features/diy/class-6/projects/intrusion-alert-system/pre-assembly-quiz/quiz';
import { visitorPreAssemblyQuiz } from '@/features/diy/class-6/projects/visitor-counter/pre-assembly-quiz/quiz';
import { tempPreAssemblyQuiz } from '@/features/diy/class-6/projects/temperature-monitor/pre-assembly-quiz/quiz';
import { automaticDustbinPreAssemblyQuiz } from '@/features/diy/class-7/projects/automatic-dustbin/pre-assembly-quiz/quiz';
import { smartRainwaterPreAssemblyQuiz } from '@/features/diy/class-7/projects/smart-rainwater-conservation/pre-assembly-quiz/quiz';
import { displayParkingDistancePreAssemblyQuiz } from '@/features/diy/class-7/projects/display-parking-distance/pre-assembly-quiz/quiz';
import { autoHeadlightPreAssemblyQuiz } from '../../class-6/projects/auto-headlight-system/pre-assembly-quiz/quiz';
import { CLASS_8_PROJECT_CONTENT } from '@/features/diy/class-8/projects/class8ProjectContent';
import { CLASS_9_PROJECT_CONTENT } from '@/features/diy/class-9/projects/class9ProjectContent';
import { smartSeedSortingQuiz } from '@/features/diy/class-10/projects/smart-seed-sorting/content';
import { smartFloorCleaningQuiz } from '@/features/diy/class-10/projects/smart-floor-cleaning/content';
import { smartCarWiperQuiz } from '@/features/diy/class-10/projects/smart-car-wiper/content';
import { fireResponseQuiz } from '@/features/diy/class-10/projects/fire-response-robot/content';
import { smartSatelliteLandingQuiz } from '@/features/diy/class-10/projects/smart-satellite-landing/content';
import { foodDeliveryRobotQuiz } from '@/features/diy/class-10/projects/food-delivery-robot/content';
import { smartPulseRateQuiz } from '@/features/diy/class-10/projects/smart-pulse-rate-monitoring/content';

/** Pre-assembly quizzes keyed by LMS lab route. */
export const DIY_PRE_ASSEMBLY_QUIZZES: Record<string, DiyPreAssemblyQuizConfig> = {
  diylab: soilPreAssemblyQuiz,
  diylab2: motionPreAssemblyQuiz,
  diylab3: autoHeadlightPreAssemblyQuiz,
  diylab4: intrusionPreAssemblyQuiz,
  diylab5: obstaclePreAssemblyQuiz,
  diylab6: visitorPreAssemblyQuiz,
  diylab7: tempPreAssemblyQuiz,
  class7agritech: smartRainwaterPreAssemblyQuiz,
  class7it: passwordAuthPreAssemblyQuiz,
  class7alcohol: alcoholDetectionPreAssemblyQuiz,
  class7aerospace: launchCountdownPreAssemblyQuiz,
  class7defence: smokeAlertPreAssemblyQuiz,
  class7smartinfra: automaticDustbinPreAssemblyQuiz,
  class7mobility: displayParkingDistancePreAssemblyQuiz,
  class8agritech: CLASS_8_PROJECT_CONTENT.class8agritech.quiz,
  class8smartinfra: CLASS_8_PROJECT_CONTENT.class8smartinfra.quiz,
  class8mobility: CLASS_8_PROJECT_CONTENT.class8mobility.quiz,
  class8defence: CLASS_8_PROJECT_CONTENT.class8defence.quiz,
  class8aerospace: CLASS_8_PROJECT_CONTENT.class8aerospace.quiz,
  class8it: CLASS_8_PROJECT_CONTENT.class8it.quiz,
  class8health: CLASS_8_PROJECT_CONTENT.class8health.quiz,
  class9agritech: CLASS_9_PROJECT_CONTENT.class9agritech.quiz,
  class9smartinfra: CLASS_9_PROJECT_CONTENT.class9smartinfra.quiz,
  class9mobility: CLASS_9_PROJECT_CONTENT.class9mobility.quiz,
  class9defence: CLASS_9_PROJECT_CONTENT.class9defence.quiz,
  class9aerospace: CLASS_9_PROJECT_CONTENT.class9aerospace.quiz,
  class9it: CLASS_9_PROJECT_CONTENT.class9it.quiz,
  class9health: CLASS_9_PROJECT_CONTENT.class9health.quiz,
  class10agritech: smartSeedSortingQuiz,
  class10smartinfra: smartFloorCleaningQuiz,
  class10mobility: smartCarWiperQuiz,
  class10defence: fireResponseQuiz,
  class10aerospace: smartSatelliteLandingQuiz,
  class10it: foodDeliveryRobotQuiz,
  class10health: smartPulseRateQuiz,
};

export function getPreAssemblyQuizForLab(labRoute: string): DiyPreAssemblyQuizConfig | undefined {
  return DIY_PRE_ASSEMBLY_QUIZZES[labRoute];
}
