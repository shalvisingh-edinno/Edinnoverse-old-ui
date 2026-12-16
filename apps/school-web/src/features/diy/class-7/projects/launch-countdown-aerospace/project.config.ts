import type { DiyProjectConfig } from '../../../registry/types';
import { CLASS_7_DEFAULT_PARTS } from '../../shared/defaultParts';

export const launchCountdownConfig: DiyProjectConfig = {
  id: 'launch-countdown-aerospace',
  classLevel: 7,
  title: 'DIY Lab — Aircraft Launch Countdown System',
  emoji: '🚀',
  subtitle: 'Arduino Uno · 7-Segment · LED · Buzzer · Servo',
  completionTitle: 'Circuit Complete! Launch Countdown Active',
  completionDescription: 'All 11 connections correct. Countdown on 4-digit display → LED, buzzer, and servo launch sequence!',
  parts: CLASS_7_DEFAULT_PARTS,
};
