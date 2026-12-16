import type { DomainId } from '@edinnoverse/config';
import { getDomainMascotUrl } from './domain-mascots';

export interface DomainTheme {
  id: DomainId;
  icon: string;
  mascot: string;
  hubTitle: string;
  hubDescription: string;
  focusArea: string;
  missionCount: number;
  statusLabel: string;
  pageBg: string;
  starColor: string;
  headerBg: string;
  headerText: string;
  headerSubtext: string;
  titleGradient: string;
  accent: string;
  accentMuted: string;
  accentSoft: string;
  accentBorder: string;
  badgeBg: string;
  badgeText: string;
  ring: string;
  orbit: string;
  glow: string;
  particle: string;
  buttonGradient: string;
  panelBg: string;
  panelBorder: string;
  cardGlow: string;
  heroGradient: string;
  borderGradient: string;
}

const HERO_GRADIENT: Record<DomainId, string> = {
  agritech: 'bg-gradient-to-br from-[#f0fdf4] via-[#dcfce7] to-[#fef9c3]',
  'smart-infra': 'bg-gradient-to-br from-[#334155] via-[#1e293b] to-[#0f172a]',
  mobility: 'bg-gradient-to-br from-[#1a0800] via-[#3d1806] to-[#120600]',
  defence: 'bg-gradient-to-br from-[#050a06] via-[#102818] to-[#081410]',
  aerospace: 'bg-gradient-to-br from-[#030818] via-[#0c1d45] to-[#050a1a]',
  'it-ai': 'bg-gradient-to-br from-[#0d0520] via-[#220840] to-[#08031a]',
  health: 'bg-gradient-to-br from-[#ecfeff] via-[#f0fdfa] to-[#ccfbf1]',
};

const BORDER_GRADIENT: Record<DomainId, string> = {
  agritech: 'linear-gradient(90deg, #34d399, #a3e635, #fbbf24, #34d399)',
  'smart-infra': 'linear-gradient(90deg, #facc15, #f97316, #94a3b8, #facc15)',
  mobility: 'linear-gradient(90deg, #fb923c, #ef4444, #fbbf24, #fb923c)',
  defence: 'linear-gradient(90deg, #4ade80, #78716c, #22c55e, #4ade80)',
  aerospace: 'linear-gradient(90deg, #38bdf8, #6366f1, #22d3ee, #38bdf8)',
  'it-ai': 'linear-gradient(90deg, #22d3ee, #e879f9, #a855f7, #22d3ee)',
  health: 'linear-gradient(90deg, #2dd4bf, #fb7185, #f472b6, #2dd4bf)',
};

type DomainThemeBase = Omit<DomainTheme, 'heroGradient' | 'borderGradient'>;

export const DOMAIN_THEMES: Record<DomainId, DomainThemeBase> = {
  agritech: {
    id: 'agritech',
    icon: '🌱',
    mascot: getDomainMascotUrl('agritech'),
    hubTitle: 'AgriTech Greenhouse Hub',
    hubDescription: 'Grow smart farms, monitor soil health, and build sustainable environmental systems in a living green command lab.',
    focusArea: 'Soil sensing, irrigation automation, climate monitoring',
    missionCount: 12,
    statusLabel: 'SUNNY FARM LAB • GROW READY',
    pageBg: 'bg-[linear-gradient(180deg,#87ceeb_0%,#b8e6b8_40%,#d4e8a0_100%)]',
    starColor: 'rgba(250,204,21,0.5)',
    headerBg: 'border-emerald-400/30 bg-[#fffdf5]/90',
    headerText: 'text-emerald-900',
    headerSubtext: 'text-emerald-700/80',
    titleGradient: 'from-emerald-700 via-lime-600 to-amber-600',
    accent: 'text-emerald-700',
    accentMuted: 'text-emerald-600/75',
    accentSoft: 'bg-emerald-100/80',
    accentBorder: 'border-emerald-400/40',
    badgeBg: 'bg-emerald-100/90 border-emerald-400/35',
    badgeText: 'text-emerald-900',
    ring: 'from-lime-300/60 to-amber-200/40',
    orbit: 'border-emerald-500/35',
    glow: 'shadow-[0_0_40px_rgba(250,204,21,0.25)]',
    particle: 'bg-lime-500',
    buttonGradient: 'from-green-600 to-lime-500 hover:from-green-500 hover:to-lime-400',
    panelBg: 'bg-white/75',
    panelBorder: 'border-emerald-400/30',
    cardGlow: 'shadow-[0_8px_32px_rgba(22,101,52,0.12)]',
  },
  'smart-infra': {
    id: 'smart-infra',
    icon: '🏭',
    mascot: getDomainMascotUrl('smart-infra'),
    hubTitle: 'Smart Infra Control Center',
    hubDescription: 'Design automated buildings, wire smart sensors, and orchestrate infrastructure systems from a digital command deck.',
    focusArea: 'Building automation, IoT networks, smart city systems',
    missionCount: 14,
    statusLabel: 'AUTOMATION PLANT • SYSTEMS ONLINE',
    pageBg: 'bg-[linear-gradient(165deg,#2d3a4f_0%,#1e293b_50%,#0f172a_100%)]',
    starColor: 'rgba(250,204,21,0.45)',
    headerBg: 'border-orange-500/35 bg-[#1e293b]/92',
    headerText: 'text-slate-50',
    headerSubtext: 'text-orange-200/75',
    titleGradient: 'from-amber-200 via-orange-200 to-slate-200',
    accent: 'text-orange-400',
    accentMuted: 'text-slate-300/75',
    accentSoft: 'bg-orange-500/12',
    accentBorder: 'border-orange-500/35',
    badgeBg: 'bg-orange-500/15 border-orange-400/35',
    badgeText: 'text-orange-100',
    ring: 'from-orange-400/50 to-amber-500/25',
    orbit: 'border-orange-400/40',
    glow: 'shadow-[0_0_50px_rgba(249,115,22,0.3)]',
    particle: 'bg-amber-400',
    buttonGradient: 'from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400',
    panelBg: 'bg-slate-800/75',
    panelBorder: 'border-orange-500/25',
    cardGlow: 'shadow-[0_8px_32px_rgba(0,0,0,0.35)]',
  },
  mobility: {
    id: 'mobility',
    icon: '🚗',
    mascot: getDomainMascotUrl('mobility'),
    hubTitle: 'Mobility Engineering Bay',
    hubDescription: 'Prototype autonomous vehicles, test motion sensors, and simulate automotive tech missions in a high-speed lab.',
    focusArea: 'Autonomous driving, motor control, obstacle detection',
    missionCount: 13,
    statusLabel: 'IMMERSIVE LAB • DRIVE READY',
    pageBg: 'bg-[radial-gradient(ellipse_at_top,_#2a1408_0%,_#140a04_45%,_#0a0502_100%)]',
    starColor: 'rgba(251,191,36,0.5)',
    headerBg: 'border-orange-500/20 bg-[#140a04]/80',
    headerText: 'text-orange-50',
    headerSubtext: 'text-orange-200/70',
    titleGradient: 'from-orange-200 via-amber-200 to-red-200',
    accent: 'text-orange-300',
    accentMuted: 'text-orange-200/60',
    accentSoft: 'bg-orange-500/10',
    accentBorder: 'border-orange-400/25',
    badgeBg: 'bg-orange-500/15 border-orange-400/30',
    badgeText: 'text-orange-100',
    ring: 'from-orange-400/50 to-amber-500/20',
    orbit: 'border-amber-300/40',
    glow: 'shadow-[0_0_60px_rgba(251,146,60,0.35)]',
    particle: 'bg-amber-400',
    buttonGradient: 'from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400',
    panelBg: 'bg-orange-950/30',
    panelBorder: 'border-orange-400/20',
    cardGlow: 'shadow-[0_0_40px_rgba(249,115,22,0.15)]',
  },
  defence: {
    id: 'defence',
    icon: '🛡️',
    mascot: getDomainMascotUrl('defence'),
    hubTitle: 'Defence Operations Center',
    hubDescription: 'Secure perimeters, deploy alert systems, and train for disaster response in a tactical command environment.',
    focusArea: 'Surveillance systems, intrusion alerts, emergency response',
    missionCount: 11,
    statusLabel: 'IMMERSIVE LAB • DEFENCE READY',
    pageBg: 'bg-[radial-gradient(ellipse_at_top,_#0f1a12_0%,_#08100a_45%,_#040806_100%)]',
    starColor: 'rgba(134,239,172,0.45)',
    headerBg: 'border-green-600/20 bg-[#08100a]/80',
    headerText: 'text-green-50',
    headerSubtext: 'text-green-200/70',
    titleGradient: 'from-green-200 via-emerald-200 to-stone-200',
    accent: 'text-green-300',
    accentMuted: 'text-green-200/60',
    accentSoft: 'bg-green-600/10',
    accentBorder: 'border-green-500/25',
    badgeBg: 'bg-green-600/15 border-green-500/30',
    badgeText: 'text-green-100',
    ring: 'from-green-500/40 to-stone-500/20',
    orbit: 'border-green-400/35',
    glow: 'shadow-[0_0_60px_rgba(34,197,94,0.3)]',
    particle: 'bg-green-500',
    buttonGradient: 'from-green-600 to-emerald-700 hover:from-green-500 hover:to-emerald-600',
    panelBg: 'bg-green-950/30',
    panelBorder: 'border-green-500/20',
    cardGlow: 'shadow-[0_0_40px_rgba(22,163,74,0.15)]',
  },
  aerospace: {
    id: 'aerospace',
    icon: '🚀',
    mascot: getDomainMascotUrl('aerospace'),
    hubTitle: 'Aerospace Command Center',
    hubDescription: 'Build spacecraft systems, monitor cabin air, and simulate orbital missions in a space-themed command hub.',
    focusArea: 'Space systems, altitude sensing, orbital simulations',
    missionCount: 15,
    statusLabel: 'IMMERSIVE LAB • COMMAND READY',
    pageBg: 'bg-[radial-gradient(ellipse_at_top,_#0b1530_0%,_#060b18_45%,_#03050c_100%)]',
    starColor: 'rgba(186,230,253,0.65)',
    headerBg: 'border-blue-500/20 bg-[#060b18]/80',
    headerText: 'text-sky-50',
    headerSubtext: 'text-sky-200/70',
    titleGradient: 'from-sky-100 via-blue-100 to-indigo-100',
    accent: 'text-sky-300',
    accentMuted: 'text-sky-200/60',
    accentSoft: 'bg-sky-500/10',
    accentBorder: 'border-sky-400/25',
    badgeBg: 'bg-sky-500/15 border-sky-400/30',
    badgeText: 'text-sky-100',
    ring: 'from-cyan-400/55 to-blue-600/25',
    orbit: 'border-cyan-300/45',
    glow: 'shadow-[0_0_80px_rgba(56,189,248,0.4)]',
    particle: 'bg-cyan-400',
    buttonGradient: 'from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500',
    panelBg: 'bg-slate-900/40',
    panelBorder: 'border-sky-400/20',
    cardGlow: 'shadow-[0_0_50px_rgba(56,189,248,0.18)]',
  },
  'it-ai': {
    id: 'it-ai',
    icon: '💻',
    mascot: getDomainMascotUrl('it-ai'),
    hubTitle: 'AI Innovation Lab',
    hubDescription: 'Train neural networks, explore data pipelines, and launch intelligent automation projects in a neon tech workspace.',
    focusArea: 'Machine learning, data systems, intelligent automation',
    missionCount: 16,
    statusLabel: 'IMMERSIVE LAB • NEURAL ONLINE',
    pageBg: 'bg-[radial-gradient(ellipse_at_top,_#1a0a2e_0%,_#0d0518_45%,_#06030f_100%)]',
    starColor: 'rgba(232,121,249,0.55)',
    headerBg: 'border-fuchsia-500/20 bg-[#0d0518]/80',
    headerText: 'text-fuchsia-50',
    headerSubtext: 'text-fuchsia-200/70',
    titleGradient: 'from-cyan-200 via-fuchsia-200 to-purple-200',
    accent: 'text-fuchsia-300',
    accentMuted: 'text-fuchsia-200/60',
    accentSoft: 'bg-fuchsia-500/10',
    accentBorder: 'border-fuchsia-400/25',
    badgeBg: 'bg-fuchsia-500/15 border-fuchsia-400/30',
    badgeText: 'text-fuchsia-100',
    ring: 'from-cyan-400/50 to-fuchsia-500/25',
    orbit: 'border-purple-300/40',
    glow: 'shadow-[0_0_70px_rgba(217,70,239,0.35)]',
    particle: 'bg-fuchsia-400',
    buttonGradient: 'from-cyan-500 to-fuchsia-600 hover:from-cyan-400 hover:to-fuchsia-500',
    panelBg: 'bg-fuchsia-950/30',
    panelBorder: 'border-fuchsia-400/20',
    cardGlow: 'shadow-[0_0_40px_rgba(192,38,211,0.18)]',
  },
  health: {
    id: 'health',
    icon: '🏥',
    mascot: getDomainMascotUrl('health'),
    hubTitle: 'Health Tech Wellness Lab',
    hubDescription: 'Design medical sensors, monitor vitals, and prototype healthcare robotics inside a calm clinical command suite.',
    focusArea: 'Vital monitoring, assistive devices, wellness robotics',
    missionCount: 10,
    statusLabel: 'IMMERSIVE LAB • CARE READY',
    pageBg: 'bg-[linear-gradient(180deg,#ecfeff_0%,#ccfbf1_45%,#a7f3d0_100%)]',
    starColor: 'rgba(20,184,166,0.35)',
    headerBg: 'border-teal-400/30 bg-[#f0fdfa]/92',
    headerText: 'text-teal-900',
    headerSubtext: 'text-teal-700/80',
    titleGradient: 'from-teal-700 via-rose-600 to-pink-600',
    accent: 'text-teal-700',
    accentMuted: 'text-teal-600/75',
    accentSoft: 'bg-teal-100/80',
    accentBorder: 'border-teal-400/35',
    badgeBg: 'bg-teal-100/90 border-teal-400/35',
    badgeText: 'text-teal-900',
    ring: 'from-teal-400/50 to-rose-500/20',
    orbit: 'border-rose-300/35',
    glow: 'shadow-[0_0_60px_rgba(45,212,191,0.35)]',
    particle: 'bg-rose-400',
    buttonGradient: 'from-teal-500 to-rose-500 hover:from-teal-400 hover:to-rose-400',
    panelBg: 'bg-white/75',
    panelBorder: 'border-teal-400/30',
    cardGlow: 'shadow-[0_0_40px_rgba(20,184,166,0.15)]',
  },
};

function withVisualTokens(theme: Omit<DomainTheme, 'heroGradient' | 'borderGradient'>): DomainTheme {
  return {
    ...theme,
    heroGradient: HERO_GRADIENT[theme.id],
    borderGradient: BORDER_GRADIENT[theme.id],
  };
}

export function getDomainTheme(id: DomainId): DomainTheme {
  return withVisualTokens(DOMAIN_THEMES[id]);
}
