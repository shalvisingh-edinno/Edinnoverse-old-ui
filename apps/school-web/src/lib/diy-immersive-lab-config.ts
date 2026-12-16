import type { DomainId } from '@edinnoverse/config';
import { getDomainMascotUrl } from './domain-mascots';

export interface CircuitLegendItem {
  label: string;
  color: string;
}

export interface DiyImmersiveLabConfig {
  domainId: DomainId;
  badgeTitle: string;
  badgeSubtitle: string;
  trayIcon: string;
  myHubLabel: string;
  sceneClass: string;
  trayGradient: string;
  trayBorder: string;
  trayCardSurface: string;
  trayPreviewBg: string;
  trayStepBanner: string;
  trayText: string;
  trayTextMuted: string;
  stepBadgeColors: string[];
  progressGradient: string;
  accent: string;
  accentSoft: string;
  viewportOverlay: string;
  instructionBg: string;
  mascotUrl: string;
}

export const DIY_IMMERSIVE_LAB_CONFIG: Record<DomainId, DiyImmersiveLabConfig> = {
  agritech: {
    domainId: 'agritech',
    badgeTitle: 'AGRI TECH',
    badgeSubtitle: 'Smart Farming Solutions',
    trayIcon: '🌱',
    myHubLabel: 'My Farm',
    sceneClass: 'diy-scene-agritech',
    trayGradient: 'linear-gradient(180deg, #f9f9f0 0%, #f0f7eb 100%)',
    trayBorder: 'rgba(45, 79, 30, 0.12)',
    trayCardSurface: '#ffffff',
    trayPreviewBg: '#eef3ea',
    trayStepBanner: '#e3f0dc',
    trayText: '#2d4f1e',
    trayTextMuted: '#607d4b',
    stepBadgeColors: ['#15803d', '#2563eb', '#ea580c'],
    progressGradient: 'linear-gradient(90deg, #22c55e, #84cc16)',
    accent: '#15803d',
    accentSoft: '#4ade80',
    viewportOverlay: 'linear-gradient(180deg, rgba(255,253,245,0.15) 0%, rgba(34,197,94,0.08) 100%)',
    instructionBg: 'rgba(255,255,255,0.92)',
    mascotUrl: getDomainMascotUrl('agritech'),
  },
  'smart-infra': {
    domainId: 'smart-infra',
    badgeTitle: 'SMART INFRA',
    badgeSubtitle: 'Building Automation Lab',
    trayIcon: '🏭',
    myHubLabel: 'My Plant',
    sceneClass: 'diy-scene-smart-infra',
    trayGradient: 'linear-gradient(180deg, rgba(30,41,59,0.97) 0%, rgba(15,23,42,0.98) 100%)',
    trayBorder: 'rgba(249, 115, 22, 0.35)',
    trayCardSurface: 'rgba(255,255,255,0.07)',
    trayPreviewBg: 'rgba(0,0,0,0.35)',
    trayStepBanner: 'rgba(249,115,22,0.15)',
    trayText: 'rgba(255,255,255,0.92)',
    trayTextMuted: 'rgba(255,255,255,0.55)',
    stepBadgeColors: ['#f97316', '#eab308', '#38bdf8'],
    progressGradient: 'linear-gradient(90deg, #f97316, #facc15)',
    accent: '#f97316',
    accentSoft: '#fb923c',
    viewportOverlay: 'linear-gradient(180deg, rgba(15,23,42,0.2) 0%, rgba(249,115,22,0.12) 100%)',
    instructionBg: 'rgba(30,41,59,0.9)',
    mascotUrl: getDomainMascotUrl('smart-infra'),
  },
  mobility: {
    domainId: 'mobility',
    badgeTitle: 'MOBILITY',
    badgeSubtitle: 'Automotive Engineering Bay',
    trayIcon: '🚗',
    myHubLabel: 'My Garage',
    sceneClass: 'diy-scene-mobility',
    trayGradient: 'linear-gradient(180deg, rgba(42,20,8,0.97) 0%, rgba(20,10,4,0.98) 100%)',
    trayBorder: 'rgba(251, 146, 60, 0.35)',
    trayCardSurface: 'rgba(255,255,255,0.07)',
    trayPreviewBg: 'rgba(0,0,0,0.35)',
    trayStepBanner: 'rgba(234,88,12,0.18)',
    trayText: 'rgba(255,255,255,0.92)',
    trayTextMuted: 'rgba(255,255,255,0.55)',
    stepBadgeColors: ['#ea580c', '#dc2626', '#fbbf24'],
    progressGradient: 'linear-gradient(90deg, #fb923c, #ef4444)',
    accent: '#ea580c',
    accentSoft: '#f97316',
    viewportOverlay: 'linear-gradient(180deg, rgba(20,10,4,0.25) 0%, rgba(234,88,12,0.15) 100%)',
    instructionBg: 'rgba(20,10,4,0.88)',
    mascotUrl: getDomainMascotUrl('mobility'),
  },
  defence: {
    domainId: 'defence',
    badgeTitle: 'DEFENCE TECH',
    badgeSubtitle: 'Tactical Security Systems',
    trayIcon: '🛡️',
    myHubLabel: 'My Base',
    sceneClass: 'diy-scene-defence',
    trayGradient: 'linear-gradient(180deg, rgba(8,16,10,0.97) 0%, rgba(4,8,6,0.98) 100%)',
    trayBorder: 'rgba(34, 197, 94, 0.35)',
    trayCardSurface: 'rgba(255,255,255,0.07)',
    trayPreviewBg: 'rgba(0,0,0,0.35)',
    trayStepBanner: 'rgba(34,197,94,0.15)',
    trayText: 'rgba(255,255,255,0.92)',
    trayTextMuted: 'rgba(255,255,255,0.55)',
    stepBadgeColors: ['#22c55e', '#78716c', '#eab308'],
    progressGradient: 'linear-gradient(90deg, #22c55e, #78716c)',
    accent: '#22c55e',
    accentSoft: '#4ade80',
    viewportOverlay: 'linear-gradient(180deg, rgba(4,8,6,0.3) 0%, rgba(34,197,94,0.12) 100%)',
    instructionBg: 'rgba(8,16,10,0.9)',
    mascotUrl: getDomainMascotUrl('defence'),
  },
  aerospace: {
    domainId: 'aerospace',
    badgeTitle: 'AEROSPACE',
    badgeSubtitle: 'Orbital Systems Lab',
    trayIcon: '🚀',
    myHubLabel: 'My Deck',
    sceneClass: 'diy-scene-aerospace',
    trayGradient: 'linear-gradient(180deg, rgba(6,11,24,0.97) 0%, rgba(3,5,12,0.98) 100%)',
    trayBorder: 'rgba(56, 189, 248, 0.35)',
    trayCardSurface: 'rgba(255,255,255,0.07)',
    trayPreviewBg: 'rgba(0,0,0,0.35)',
    trayStepBanner: 'rgba(56,189,248,0.15)',
    trayText: 'rgba(255,255,255,0.92)',
    trayTextMuted: 'rgba(255,255,255,0.55)',
    stepBadgeColors: ['#38bdf8', '#6366f1', '#22d3ee'],
    progressGradient: 'linear-gradient(90deg, #38bdf8, #6366f1)',
    accent: '#38bdf8',
    accentSoft: '#22d3ee',
    viewportOverlay: 'linear-gradient(180deg, rgba(3,5,12,0.35) 0%, rgba(56,189,248,0.12) 100%)',
    instructionBg: 'rgba(6,11,24,0.9)',
    mascotUrl: getDomainMascotUrl('aerospace'),
  },
  'it-ai': {
    domainId: 'it-ai',
    badgeTitle: 'IT & AI',
    badgeSubtitle: 'Neural Innovation Lab',
    trayIcon: '💻',
    myHubLabel: 'My Lab',
    sceneClass: 'diy-scene-it-ai',
    trayGradient: 'linear-gradient(180deg, rgba(13,5,24,0.97) 0%, rgba(6,3,15,0.98) 100%)',
    trayBorder: 'rgba(217, 70, 239, 0.35)',
    trayCardSurface: 'rgba(255,255,255,0.07)',
    trayPreviewBg: 'rgba(0,0,0,0.35)',
    trayStepBanner: 'rgba(217,70,239,0.15)',
    trayText: 'rgba(255,255,255,0.92)',
    trayTextMuted: 'rgba(255,255,255,0.55)',
    stepBadgeColors: ['#d946ef', '#22d3ee', '#a855f7'],
    progressGradient: 'linear-gradient(90deg, #22d3ee, #d946ef)',
    accent: '#d946ef',
    accentSoft: '#22d3ee',
    viewportOverlay: 'linear-gradient(180deg, rgba(6,3,15,0.35) 0%, rgba(217,70,239,0.12) 100%)',
    instructionBg: 'rgba(13,5,24,0.9)',
    mascotUrl: getDomainMascotUrl('it-ai'),
  },
  health: {
    domainId: 'health',
    badgeTitle: 'HEALTH TECH',
    badgeSubtitle: 'Clinical Monitoring Suite',
    trayIcon: '🏥',
    myHubLabel: 'My Clinic',
    sceneClass: 'diy-scene-health',
    trayGradient: 'linear-gradient(180deg, #f5fffe 0%, #ecfdf5 100%)',
    trayBorder: 'rgba(13, 148, 136, 0.15)',
    trayCardSurface: '#ffffff',
    trayPreviewBg: '#e6faf5',
    trayStepBanner: '#ccfbf1',
    trayText: '#134e4a',
    trayTextMuted: '#0f766e',
    stepBadgeColors: ['#0d9488', '#0891b2', '#fb7185'],
    progressGradient: 'linear-gradient(90deg, #2dd4bf, #fb7185)',
    accent: '#0d9488',
    accentSoft: '#2dd4bf',
    viewportOverlay: 'linear-gradient(180deg, rgba(240,253,250,0.2) 0%, rgba(45,212,191,0.1) 100%)',
    instructionBg: 'rgba(255,255,255,0.92)',
    mascotUrl: getDomainMascotUrl('health'),
  },
};

export function getDiyImmersiveLabConfig(domainId: DomainId): DiyImmersiveLabConfig {
  return DIY_IMMERSIVE_LAB_CONFIG[domainId];
}
