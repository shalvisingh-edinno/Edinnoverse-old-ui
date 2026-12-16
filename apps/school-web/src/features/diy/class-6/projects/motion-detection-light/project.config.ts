import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_6_DEFAULT_PARTS } from '../../shared/defaultParts';

export const motionDetectionConfig: DiyProjectConfig = {
  id: 'motion-detection-light',
  classLevel: 6,
  title: 'DIY Lab — Motion Detection Light System',
  emoji: '💡',
  subtitle: 'Arduino Uno · PIR Sensor · LED · Buzzer',
  completionTitle: 'Circuit Complete! Motion Light Active',
  completionDescription: 'PIR detects movement → LED turns on automatically!',
  parts: CLASS_6_DEFAULT_PARTS,
};
