import type { DomainId } from '@edinnoverse/config';

export type SceneVariant = 'hub' | 'detail' | 'mission';

export type SceneTone = 'light' | 'dark';

export interface DomainSceneConfig {
  showStarfield: boolean;
  /** Light = sunny/open scenes (minimal dark overlay); dark = command-center style */
  sceneTone: SceneTone;
  /** Primary icon on action buttons (launch, play) */
  actionIcon: string;
  /** Icon for continue / resume actions */
  continueIcon: string;
  /** DIY / hands-on lab section header — distinct from domain brand icon */
  labIcon: string;
  /** Secondary equipment icons shown on buttons and badges */
  equipmentIcons: string[];
  sceneLabel: string;
}

export const DOMAIN_SCENE_CONFIG: Record<DomainId, DomainSceneConfig> = {
  agritech: {
    showStarfield: false,
    sceneTone: 'light',
    actionIcon: '🚜',
    continueIcon: '🌱',
    labIcon: '🛠️',
    equipmentIcons: ['🌾', '🚜', '🪣', '🧑‍🌾', '🌻', '💧'],
    sceneLabel: 'Green Farm Valley',
  },
  'smart-infra': {
    showStarfield: false,
    sceneTone: 'dark',
    actionIcon: '🎛️',
    continueIcon: '⚡',
    labIcon: '🛠️',
    equipmentIcons: ['🏢', '⚡', '🔧', '📡', '🤖', '💡', '🔌', '🎛️'],
    sceneLabel: 'Automation Plant Floor',
  },
  mobility: {
    showStarfield: false,
    sceneTone: 'dark',
    actionIcon: '🏎️',
    continueIcon: '🚗',
    labIcon: '🔧',
    equipmentIcons: ['🚗', '🏎️', '🔧', '⛽', '🛞', '🚦'],
    sceneLabel: 'Engineering Speedway',
  },
  defence: {
    showStarfield: false,
    sceneTone: 'dark',
    actionIcon: '🛡️',
    continueIcon: '📡',
    labIcon: '🎯',
    equipmentIcons: ['📡', '🛡️', '🚁', '🎯', '🔦', '📻'],
    sceneLabel: 'Tactical Operations Base',
  },
  aerospace: {
    showStarfield: true,
    sceneTone: 'dark',
    actionIcon: '🤖',
    continueIcon: '🛰️',
    labIcon: '🔩',
    equipmentIcons: ['🚀', '🛰️', '🌙', '⭐', '🛸', '🌍'],
    sceneLabel: 'Orbital Command Deck',
  },
  'it-ai': {
    showStarfield: true,
    sceneTone: 'dark',
    actionIcon: '🤖',
    continueIcon: '💻',
    labIcon: '🔌',
    equipmentIcons: ['💻', '🤖', '🧠', '⚡', '🔌', '📊'],
    sceneLabel: 'Neural Data Nexus',
  },
  health: {
    showStarfield: false,
    sceneTone: 'light',
    actionIcon: '🩺',
    continueIcon: '❤️',
    labIcon: '🧪',
    equipmentIcons: ['🏥', '🩺', '💊', '❤️', '🧬', '🩹'],
    sceneLabel: 'Wellness Care Campus',
  },
};

export function getDomainSceneConfig(id: DomainId): DomainSceneConfig {
  return DOMAIN_SCENE_CONFIG[id];
}
