import type { DomainId } from '@edinnoverse/config';

/**
 * Figma redesign (Edinnoverse file · node 750-1409) — per-domain visual language
 * for every screen after login. Structure is shared by all 7 domains; only the
 * palette, hero art, Edibot outfit, journey-path style and tagline change.
 *
 * Asset slots live in `public/figma-assets/domains/<domainId>/`:
 *   - `edibot.png` — domain Edibot (exported from Figma)
 *   - `hero.jpg`   — hero landscape. Domains without an exported hero fall back
 *                    to `heroFallback` automatically (CSS layers the gradient
 *                    under the image), so dropping a `hero.jpg` in is enough.
 */

export type JourneyPathStyle = 'road' | 'field' | 'trail' | 'sky' | 'circuit';

export interface FigmaDomainDesign {
  /** Short headline under "CHAPTERS" on the home screen. */
  tagline: string;
  /** Base page tint (top) and the deeper tint the page fades to. */
  pageBg: string;
  pageBgDeep: string;
  /** Main domain accent — journey nodes, active tiles, eyebrow labels. */
  accent: string;
  accentDeep: string;
  /** Pale tint of the accent for chips, icon tiles and active rows. */
  accentSoft: string;
  /** Readable accent text on light surfaces. */
  accentText: string;
  /** Primary action buttons on inner screens (Figma: teal for Mobility). */
  action: string;
  actionDeep: string;
  actionSoft: string;
  /** Inner-screen navbar gradient (Figma: sky gradient behind the logo). */
  navbar: string;
  heroImage: string | null;
  heroFallback: string;
  edibot: string;
  path: JourneyPathStyle;
  /** Small vehicle/marker that sits on the "You are here" node. */
  marker: string;
  /** Optional Figma marker art (used instead of the emoji when present). */
  markerImage?: string;
  /** Home-screen look measured on each domain's Figma home frame (Section 2). */
  home: FigmaHomeStyle;
}

/** Journey artwork drawn behind the chapter nodes. */
export type JourneyArt =
  | { kind: 'road' }
  /** Exported Figma strip; positioned from node 1 to node N (px offsets at 1x). */
  | { kind: 'image'; src: string; height: number; top: number; left: number; right: number }
  /** Defence trail: dirt path, dashed centre, grass, rocks, log and a break. */
  | { kind: 'trail' }
  /** Circuit-style line drawn through the nodes (Smart Infra, Health, AI & IT). */
  | {
      kind: 'circuit';
      band: string;
      bandWidth: number;
      line: string;
      lineWidth: number;
      /** Second parallel line (Health / AI) — px offset; 0 = single line. */
      double: number;
      bead: 'diamond' | 'dot';
      beadColor: string;
      branch: string;
      branchEnd: 'square' | 'circle';
      /** Draw the traces upward, with an elbow, like the AI & IT frame. */
      branchUp?: boolean;
      glow?: string;
    }
  /** Dashed flight line with clouds (Aerospace). */
  | { kind: 'sky' };

export interface FigmaHomeStyle {
  /** Headings: welcome, CHAPTERS, tagline, card + tile titles. */
  heading: string;
  /** Hero welcome + subtitle text. */
  heroText: string;
  /** Description under the tagline. */
  desc: string;
  /** "Hi! I'm Edibot!" bubble title. */
  bubble: string;
  cardEyebrow: string;
  cardMeta: string;
  cardCta: string;
  /** Locked / other chapter cards. */
  cardBg: string;
  /** "You are here" chapter card. */
  cardBgCurrent: string;
  /** Thick bottom edge + border of the current card. */
  cardEdge: string;
  /** Node shape and colours. */
  node: 'circle' | 'square';
  nodeRadius: number;
  nodeCurrent: string;
  nodeText: string;
  /** Small decoration on square nodes. */
  nodeDeco?: 'dot' | 'plus';
  /** Vertical offsets (px) of each node centre from node 1, repeating. */
  nodeOffsets: number[];
  /** Height (px) of the node/path band above the cards. */
  trackHeight: number;
  /** Node 1 centre from the top of the band. */
  nodeTop: number;
  art: JourneyArt;
  /** Marker next to the "You are here" node. */
  marker:
    | { kind: 'image'; src: string; width: number; side: 'left' | 'right'; dx: number; dy: number }
    | { kind: 'edibot'; height: number; side: 'left' | 'right'; dx: number; dy: number; src?: string }
    | { kind: 'plus' }
    | { kind: 'rocket' }
    | { kind: 'tank' };
  /** Panel behind the journey + cards (null = page background). */
  panel: string | null;
  pill: string;
  pillBg: string;
  tileActiveBg: string;
  tileActiveBorder: string;
  tileActiveText: string;
  /** null = Mobility's multi-colour tile icons; otherwise one domain tint. */
  tileIcon: { bg: string; fg: string } | null;
  tileTrack: string;
  /** Hero image is a 1440 × 294 Figma crop (vs. Mobility's full landscape). */
  heroCrop: boolean;
  /** Chapter card width (px) — 210 on most frames, 234 on Agritech / Smart Infra / Health. */
  cardWidth?: number;
}

const ASSET_BASE = '/figma-assets/domains';

export const FIGMA_DOMAIN_DESIGN: Record<DomainId, FigmaDomainDesign> = {
  mobility: {
    tagline: 'Build. Practice. Progress.',
    pageBg: '#F9EFDF',
    pageBgDeep: '#FEE2C4',
    accent: '#F28A36',
    accentDeep: '#D9701F',
    accentSoft: '#FFF0DA',
    accentText: '#B86526',
    action: '#429F86',
    actionDeep: '#295D56',
    actionSoft: '#EEF6F4',
    navbar: 'linear-gradient(90deg, #6E9DCE 0%, #9BB6D8 100%)',
    heroImage: `${ASSET_BASE}/mobility/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #4D8FE8 0%, #F6B37A 55%, #F9EFDF 100%)',
    edibot: `${ASSET_BASE}/mobility/edibot.png`,
    path: 'road',
    marker: '🚗',
    markerImage: '/figma-assets/road-vehicle.png',
    home: {
      heading: '#101C56',
      heroText: '#172D55',
      desc: '#6574A3',
      bubble: '#7B4BE0',
      cardEyebrow: '#A7845D',
      cardMeta: '#9A8B76',
      cardCta: '#B77C3E',
      cardBg: 'linear-gradient(180deg, #FFFEF9 7%, #FFF8ED 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #FFFEF9 7%, #FFF8ED 100%)',
      cardEdge: '#F28A36',
      node: 'circle',
      nodeRadius: 999,
      nodeCurrent: '#F28A36',
      nodeText: '#665340',
      nodeOffsets: [0, 0, -6, -3, 0],
      trackHeight: 122,
      nodeTop: 87,
      art: { kind: 'road' },
      marker: { kind: 'image', src: '/figma-assets/road-vehicle.png', width: 114, side: 'right', dx: -12, dy: 2 },
      panel: null,
      pill: '#B86526',
      pillBg: 'rgba(255, 255, 255, 0.85)',
      tileActiveBg: '#FFF0DA',
      tileActiveBorder: 'rgba(242, 138, 54, 0.55)',
      tileActiveText: '#B86526',
      tileIcon: null,
      tileTrack: '#CBD1DE',
      heroCrop: false,
    },
  },
  agritech: {
    tagline: 'Grow ideas. Cultivate your future.',
    pageBg: '#F3F7E8',
    pageBgDeep: '#E8F2DF',
    accent: '#5EAA7A',
    accentDeep: '#3F8A5E',
    accentSoft: '#E8F6E9',
    accentText: '#287C4C',
    action: '#4E9A4A',
    actionDeep: '#3A7537',
    actionSoft: '#EAF5E6',
    navbar: 'linear-gradient(90deg, #D6ECEC 0%, #72BCFA 100%)',
    heroImage: `${ASSET_BASE}/agritech/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #5AA7F0 0%, #A8D99A 55%, #EFF7E7 100%)',
    edibot: `${ASSET_BASE}/agritech/edibot.png`,
    path: 'field',
    marker: '🚜',
    home: {
      heading: '#214A35',
      heroText: '#214A35',
      desc: '#6C8975',
      bubble: '#34895A',
      cardEyebrow: '#8B9A70',
      cardMeta: '#96A080',
      cardCta: '#7B9259',
      cardBg: 'linear-gradient(180deg, #FDFEF8 7%, #F6F9ED 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #F5F9EC 7%, #EEF5E2 100%)',
      cardEdge: '#8DC69A',
      node: 'circle',
      nodeRadius: 999,
      nodeCurrent: '#5EAA7A',
      nodeText: '#849363',
      nodeOffsets: [0, -21],
      trackHeight: 150,
      nodeTop: 92,
      art: { kind: 'image', src: `${ASSET_BASE}/agritech/path.png`, height: 79, top: -49, left: -34, right: 2 },
      marker: { kind: 'image', src: `${ASSET_BASE}/agritech/marker.png`, width: 136, side: 'right', dx: -24, dy: -2 },
      panel: 'linear-gradient(180deg, #EEF5DF 0%, #F4F8EA 100%)',
      pill: '#6B844A',
      pillBg: 'rgba(255, 255, 255, 0.9)',
      tileActiveBg: '#E8F6E9',
      tileActiveBorder: '#4D9B6B',
      tileActiveText: '#287C4C',
      tileIcon: { bg: '#E3ECCF', fg: '#5E8A4E' },
      tileTrack: '#E0E7D1',
      heroCrop: true,
      cardWidth: 234,
    },
  },
  defence: {
    tagline: 'Your defence tech mission starts here.',
    pageBg: '#F1F4E7',
    pageBgDeep: '#E8ECDA',
    accent: '#829D5F',
    accentDeep: '#5F7742',
    accentSoft: '#EEF4DF',
    accentText: '#57733E',
    action: '#5F7742',
    actionDeep: '#465A30',
    actionSoft: '#EEF1E4',
    navbar: 'linear-gradient(90deg, #A6C1BE 0%, #236987 100%)',
    heroImage: `${ASSET_BASE}/defence/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #8FB4D6 0%, #C9D3B5 55%, #E6E9D7 100%)',
    edibot: `${ASSET_BASE}/defence/edibot.png`,
    path: 'trail',
    marker: '🛡️',
    home: {
      heading: '#263B2D',
      heroText: '#263B2D',
      desc: '#78806E',
      bubble: '#5E7D4C',
      cardEyebrow: '#8B9A70',
      cardMeta: '#96A080',
      cardCta: '#7B9259',
      cardBg: 'linear-gradient(180deg, #FEFFF9 7%, #F5F8EC 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #F6F9EE 7%, #EFF4E3 100%)',
      cardEdge: '#E3BD8E',
      node: 'circle',
      nodeRadius: 999,
      nodeCurrent: '#829D5F',
      nodeText: '#849363',
      nodeOffsets: [0, 52, 12, 60],
      trackHeight: 186,
      nodeTop: 80,
      art: { kind: 'trail' },
      marker: { kind: 'tank' },
      panel: null,
      pill: '#6B844A',
      pillBg: 'rgba(255, 255, 255, 0.9)',
      tileActiveBg: '#EEF4DF',
      tileActiveBorder: '#839B5F',
      tileActiveText: '#57733E',
      tileIcon: { bg: '#E3ECCF', fg: '#6E8A4E' },
      tileTrack: '#E0E7D1',
      heroCrop: true,
    },
  },
  aerospace: {
    tagline: 'Your aerospace adventure starts here.',
    pageBg: '#EAF6FE',
    pageBgDeep: '#DCEFFF',
    accent: '#42A6DD',
    accentDeep: '#2185BC',
    accentSoft: '#E6F6FF',
    accentText: '#1476AC',
    action: '#2F8FD8',
    actionDeep: '#2270AC',
    actionSoft: '#E6F3FC',
    navbar: 'linear-gradient(90deg, #B3DEFE 0%, #5CB3FD 100%)',
    heroImage: `${ASSET_BASE}/aerospace/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #7CC3F5 0%, #C7E7FB 55%, #DFF4FF 100%)',
    edibot: `${ASSET_BASE}/aerospace/edibot.png`,
    path: 'sky',
    marker: '🚀',
    home: {
      heading: '#123657',
      heroText: '#123F65',
      desc: '#607F9D',
      bubble: '#288CC9',
      cardEyebrow: '#5E92B7',
      cardMeta: '#7E9AB2',
      cardCta: '#4B96C1',
      cardBg: 'linear-gradient(180deg, #FFFFFF 7%, #F3FBFF 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #F4FBFF 7%, #EAF7FF 100%)',
      cardEdge: '#329ED9',
      node: 'circle',
      nodeRadius: 999,
      nodeCurrent: '#42A6DD',
      nodeText: '#5281A2',
      nodeOffsets: [0, -30],
      trackHeight: 205,
      nodeTop: 108,
      art: { kind: 'sky' },
      marker: { kind: 'rocket' },
      panel: 'linear-gradient(180deg, #D9EFFC 0%, #E6F6FF 55%, #EEF8FF 100%)',
      pill: '#2185BC',
      pillBg: 'rgba(255, 255, 255, 0.92)',
      tileActiveBg: '#E6F6FF',
      tileActiveBorder: '#329ED9',
      tileActiveText: '#1476AC',
      tileIcon: { bg: '#DDF1FF', fg: '#2E8FCB' },
      tileTrack: '#D9EAF5',
      heroCrop: true,
    },
  },
  'it-ai': {
    tagline: 'Think. Code. Create.',
    pageBg: '#EEEEFA',
    pageBgDeep: '#E1DEEF',
    accent: '#7766BE',
    accentDeep: '#5B4BA6',
    accentSoft: '#F1EDFF',
    accentText: '#6550B7',
    action: '#6E5AE0',
    actionDeep: '#5243B8',
    actionSoft: '#EFECFF',
    navbar: 'linear-gradient(90deg, #C5D2F9 0%, #2D6CDD 100%)',
    heroImage: `${ASSET_BASE}/it-ai/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #8F8BE8 0%, #C9C4F5 55%, #E8EDFF 100%)',
    edibot: `${ASSET_BASE}/it-ai/edibot.png`,
    path: 'circuit',
    marker: '🤖',
    home: {
      heading: '#292947',
      heroText: '#272041',
      desc: '#777B9D',
      bubble: '#6954C8',
      cardEyebrow: '#6F61A9',
      cardMeta: '#7E71AF',
      cardCta: '#5D4C9F',
      cardBg: 'linear-gradient(180deg, #FAF9FE 7%, #EEEBF9 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #EEEBFA 7%, #E6E1F6 100%)',
      cardEdge: '#7766BE',
      node: 'square',
      nodeRadius: 14,
      nodeCurrent: '#6E5BD4',
      nodeText: '#5C4E9A',
      nodeOffsets: [0, 67, -7, 65, 0],
      trackHeight: 248,
      nodeTop: 108,
      art: {
        kind: 'circuit',
        band: 'rgba(186, 232, 246, 0.72)',
        bandWidth: 30,
        line: '#67D6F2',
        lineWidth: 1.8,
        double: 8,
        bead: 'dot',
        beadColor: '#5ECBEA',
        branch: '#7ED6F0',
        branchEnd: 'square',
        branchUp: true,
      },
      marker: { kind: 'edibot', height: 76, side: 'left', dx: 4, dy: -10, src: `${ASSET_BASE}/it-ai/journey-robot.png` },
      panel: 'linear-gradient(180deg, #F4F2FC 0%, #EEF0FB 100%)',
      pill: '#6A5BB8',
      pillBg: 'rgba(255, 255, 255, 0.92)',
      tileActiveBg: '#F1EDFF',
      tileActiveBorder: '#8C7BD4',
      tileActiveText: '#6550B7',
      tileIcon: { bg: '#E9E4FB', fg: '#6F5CC4' },
      tileTrack: '#D3CEEA',
      heroCrop: true,
    },
  },
  health: {
    tagline: 'Care. Connect. Discover.',
    pageBg: '#EEF8F7',
    pageBgDeep: '#DEEFEE',
    accent: '#49B1A9',
    accentDeep: '#2E8F88',
    accentSoft: '#E5F7F5',
    accentText: '#227F7B',
    action: '#2E9C8F',
    actionDeep: '#237569',
    actionSoft: '#E5F5F2',
    navbar: 'linear-gradient(90deg, #68B8E9 0%, #68B8E9 100%)',
    heroImage: `${ASSET_BASE}/health/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #7CC6D8 0%, #BFE6DE 55%, #E3F4F1 100%)',
    edibot: `${ASSET_BASE}/health/edibot.png`,
    path: 'circuit',
    marker: '➕',
    home: {
      heading: '#183E4B',
      heroText: '#173F4B',
      desc: '#68888E',
      bubble: '#258F8C',
      cardEyebrow: '#A7845D',
      cardMeta: '#9A8B76',
      cardCta: '#B77C3E',
      cardBg: 'linear-gradient(180deg, #FFFEF9 7%, #FDF6EA 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #F6FDFC 7%, #EBF9F7 100%)',
      cardEdge: '#71BDB6',
      node: 'square',
      nodeRadius: 14,
      nodeCurrent: '#49B1A9',
      nodeText: '#665340',
      nodeDeco: 'plus',
      nodeOffsets: [0, 66, -7, 65, -1],
      trackHeight: 200,
      nodeTop: 78,
      art: {
        kind: 'circuit',
        band: 'rgba(73, 177, 169, 0.16)',
        bandWidth: 14,
        line: '#4FB3AA',
        lineWidth: 1.8,
        double: 6,
        bead: 'dot',
        beadColor: '#4FB3AA',
        branch: '#5DB8AF',
        branchEnd: 'circle',
      },
      marker: { kind: 'plus' },
      panel: 'linear-gradient(180deg, #E1F5F3 0%, #EAF8F6 100%)',
      pill: '#B86526',
      pillBg: '#FFF7EC',
      tileActiveBg: '#E5F7F5',
      tileActiveBorder: '#43AAA3',
      tileActiveText: '#227F7B',
      tileIcon: { bg: '#D5EFEB', fg: '#2F9C94' },
      tileTrack: '#CFE7E5',
      heroCrop: true,
      cardWidth: 234,
    },
  },
  'smart-infra': {
    tagline: 'Connect. Automate. Improve.',
    pageBg: '#EFF5F8',
    pageBgDeep: '#E6EEF3',
    accent: '#3576D9',
    accentDeep: '#1F54B5',
    accentSoft: '#EDF4FF',
    accentText: '#194AA6',
    action: '#2F6FD8',
    actionDeep: '#2156AE',
    actionSoft: '#E8F0FC',
    navbar: 'linear-gradient(90deg, #68B8E9 0%, #68B8E9 100%)',
    heroImage: `${ASSET_BASE}/smart-infra/hero.jpg`,
    heroFallback: 'linear-gradient(180deg, #7FAEE8 0%, #C3D6F0 55%, #E9F0FA 100%)',
    edibot: `${ASSET_BASE}/smart-infra/edibot.png`,
    path: 'circuit',
    marker: '🤖',
    home: {
      heading: '#203C50',
      heroText: '#183D54',
      desc: '#203C50',
      bubble: '#1D4ED8',
      cardEyebrow: '#285CA8',
      cardMeta: '#55709A',
      cardCta: '#2158B7',
      cardBg: 'linear-gradient(180deg, #FFFFFF 7%, #F8FAFC 100%)',
      cardBgCurrent: 'linear-gradient(180deg, #F7FAFF 7%, #F0F5FF 100%)',
      cardEdge: '#7EA5DF',
      node: 'square',
      nodeRadius: 10,
      nodeCurrent: '#3576D9',
      nodeText: '#665340',
      nodeDeco: 'dot',
      nodeOffsets: [0, 57, -15, 55, -9],
      trackHeight: 248,
      nodeTop: 112,
      art: {
        kind: 'circuit',
        band: 'rgba(126, 176, 240, 0.3)',
        bandWidth: 16,
        line: '#78B0F2',
        lineWidth: 2,
        double: 0,
        bead: 'diamond',
        beadColor: '#7EB2F0',
        branch: '#86B4EC',
        branchEnd: 'square',
      },
      marker: { kind: 'edibot', height: 96, side: 'left', dx: -6, dy: -8 },
      panel: 'linear-gradient(180deg, #F2F7FB 0%, #EEF4F8 100%)',
      pill: '#194AA6',
      pillBg: 'rgba(255, 255, 255, 0.92)',
      tileActiveBg: '#EDF4FF',
      tileActiveBorder: '#5B8FE0',
      tileActiveText: '#194AA6',
      tileIcon: { bg: '#E6EFFF', fg: '#2F63C4' },
      tileTrack: '#D9E4EB',
      heroCrop: true,
      cardWidth: 233,
    },
  },
};

export function getFigmaDomainDesign(id: DomainId): FigmaDomainDesign {
  return FIGMA_DOMAIN_DESIGN[id];
}

/** Shared Figma neutrals — identical for every domain. */
export const FIGMA_NEUTRALS = {
  navy: '#101C56',
  ink: '#191D23',
  body: '#6574A3',
  muted: '#8A94B8',
  line: '#E3E8EE',
  surface: '#FFFFFF',
  surfaceWarm: '#FFFBF2',
  success: '#429F86',
  successDeep: '#327668',
  danger: '#E5484D',
  font: '"Figtree", "Segoe UI", system-ui, -apple-system, sans-serif',
} as const;

/** Number-chip palettes used for chapter indices (01 teal, 02 indigo, …). */
export const FIGMA_INDEX_CHIPS = [
  { bg: '#EAF4F2', fg: '#3C9A7F' },
  { bg: '#E7EAF9', fg: '#3D4FC4' },
  { bg: '#EAF4F2', fg: '#3C9A7F' },
  { bg: '#FFF1E7', fg: '#F28A36' },
  { bg: '#F1E7FF', fg: '#9E57FF' },
] as const;

export function getIndexChip(index: number) {
  return FIGMA_INDEX_CHIPS[index % FIGMA_INDEX_CHIPS.length];
}
