'use client';

import { useState, useEffect, type ReactNode } from 'react';
import robotHero from '../../../assets/login/Robot1.png';
import learningIcon from '../../../assets/login/learning-icon.svg';
import educationIcon from '../../../assets/login/education-icon.svg';

export type SceneType =
  | 'teach'
  | 'help'
  | 'build'
  | 'art'
  | 'music'
  | 'science'
  | 'lead'
  | 'organize'
  | 'tech'
  | 'nature'
  | 'sport'
  | 'read'
  | 'team';

const KEYWORD_RULES: { type: SceneType; words: string[] }[] = [
  { type: 'teach', words: ['teach', 'train', 'coach', 'guide', 'mentor', 'instruct'] },
  { type: 'help', words: ['help', 'care', 'comfort', 'listen', 'friend', 'volunteer'] },
  { type: 'build', words: ['build', 'make', 'fix', 'repair', 'construct', 'tool', 'machine', 'hands-on'] },
  { type: 'art', words: ['art', 'paint', 'draw', 'create', 'design', 'creative', 'drama', 'theatre'] },
  { type: 'music', words: ['music', 'sing', 'song', 'instrument', 'dance'] },
  { type: 'science', words: ['science', 'research', 'study', 'experiment', 'analyze', 'solve', 'puzzle'] },
  { type: 'lead', words: ['lead', 'business', 'sell', 'persuade', 'debate', 'compete', 'manage'] },
  { type: 'organize', words: ['organize', 'file', 'data', 'detail', 'order', 'plan', 'checklist', 'records'] },
  { type: 'tech', words: ['computer', 'code', 'program', 'keyboard', 'technology', 'software'] },
  { type: 'nature', words: ['animal', 'pet', 'nature', 'outdoor', 'plant', 'tree', 'environment'] },
  { type: 'sport', words: ['sport', 'athletic', 'physical', 'exercise', 'outdoors'] },
  { type: 'read', words: ['read', 'book', 'write', 'story', 'learn'] },
];

const ICON_SCENE: Record<string, SceneType> = {
  teacher: 'teach',
  team: 'team',
  handshake: 'help',
  person: 'help',
  chat: 'help',
  tools: 'build',
  gear: 'build',
  palette: 'art',
  theatre: 'art',
  music: 'music',
  flask: 'science',
  microscope: 'science',
  brain: 'science',
  puzzle: 'science',
  search: 'science',
  magnifier: 'science',
  rocket: 'lead',
  crown: 'lead',
  shop: 'lead',
  chart: 'organize',
  checklist: 'organize',
  folder: 'organize',
  records: 'organize',
  keyboard: 'tech',
  globe: 'tech',
  tree: 'nature',
  paw: 'nature',
  pen: 'read',
  target: 'sport',
  lightning: 'sport',
};

const CATEGORY_FALLBACK: Record<string, SceneType> = {
  R: 'build',
  I: 'science',
  A: 'art',
  S: 'teach',
  E: 'lead',
  C: 'organize',
};

export function resolveSceneType(text: string, category: string, iconKey: string): SceneType {
  const lower = text.toLowerCase();
  for (const rule of KEYWORD_RULES) {
    if (rule.words.some((w) => lower.includes(w))) return rule.type;
  }
  if (ICON_SCENE[iconKey]) return ICON_SCENE[iconKey];
  return CATEGORY_FALLBACK[category] ?? 'team';
}

function RobotBubble({
  size = 'md',
  accent,
  emoji,
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  accent: string;
  emoji?: string;
  className?: string;
}) {
  const dim = size === 'lg' ? 'w-20 h-20 sm:w-24 sm:h-24' : size === 'md' ? 'w-16 h-16 sm:w-20 sm:h-20' : 'w-12 h-12 sm:w-14 sm:h-14';
  const img = size === 'lg' ? 'w-14 h-14 sm:w-16 sm:h-16' : size === 'md' ? 'w-11 h-11 sm:w-14 sm:h-14' : 'w-9 h-9 sm:w-11 sm:h-11';
  return (
    <div
      className={`relative ${dim} rounded-full ${accent} border-2 border-white dark:border-slate-600 shadow-lg flex items-center justify-center ${className}`}
    >
      <img src={robotHero.src} alt="" className={`${img} object-contain`} />
      {emoji && <span className="absolute -top-2 text-lg sm:text-xl">{emoji}</span>}
    </div>
  );
}

function RemoteQuestionImage({
  imageUrl,
  alt,
  accentGradient,
  onError,
}: {
  imageUrl: string;
  alt: string;
  accentGradient: string;
  onError: () => void;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="relative h-full min-h-[200px] w-full overflow-hidden sm:min-h-[240px]">
      <div
        className={`absolute inset-0 bg-gradient-to-br ${accentGradient} opacity-[0.12]`}
        aria-hidden
      />
      <img
        src={imageUrl}
        alt=""
        aria-hidden
        className={`absolute inset-0 h-full w-full scale-110 object-cover blur-2xl transition-opacity duration-500 ${
          loaded ? 'opacity-35' : 'opacity-0'
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/40 to-white/10 dark:from-slate-900/90 dark:via-slate-900/50 dark:to-slate-900/20" />

      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-teal-500" />
        </div>
      )}

      <div className="relative flex h-full items-center justify-center px-6 py-8 sm:px-10">
        <img
          src={imageUrl}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onError={onError}
          className={`max-h-[min(220px,42vh)] w-auto max-w-full object-contain drop-shadow-[0_20px_40px_rgba(15,23,42,0.18)] transition-all duration-500 ${
            loaded ? 'scale-100 opacity-100 ediquest-scene-enter' : 'scale-95 opacity-0'
          }`}
        />
      </div>
    </div>
  );
}

function FallbackScene({
  text,
  category,
  iconKey,
  accentGradient,
}: {
  text: string;
  category: string;
  iconKey: string;
  accentGradient: string;
}) {
  const scene = resolveSceneType(text, category, iconKey);

  const wrap = (content: ReactNode) => (
    <div className="relative flex h-full min-h-[200px] items-end justify-center sm:min-h-[240px] ediquest-scene-enter">
      {content}
      <div className={`absolute inset-x-8 bottom-6 h-10 rounded-[50%] bg-gradient-to-r ${accentGradient} opacity-25 blur-xl`} />
    </div>
  );

  switch (scene) {
    case 'teach':
      return wrap(
        <div className="relative flex items-end justify-center gap-3 sm:gap-5 pb-6">
          <div className="hidden sm:flex flex-col items-center gap-1">
            <img src={educationIcon.src} alt="" className="h-10 w-10 opacity-80" />
          </div>
          <div className="relative">
            <div className="absolute -top-8 left-1/2 flex h-14 w-28 -translate-x-1/2 items-center justify-center rounded-lg border-2 border-emerald-300 bg-emerald-100 sm:h-16 sm:w-36 dark:border-emerald-700 dark:bg-emerald-900/40">
              <span className="text-2xl">📚</span>
              <span className="absolute -right-2 -top-2 text-lg">💡</span>
            </div>
            <RobotBubble size="lg" accent="bg-emerald-100 dark:bg-emerald-900/50" emoji="👨‍🏫" className="relative z-10" />
          </div>
          <div className="relative">
            <RobotBubble size="md" accent="bg-teal-50 dark:bg-teal-900/30" emoji="❤️" />
            <img src={learningIcon.src} alt="" className="absolute -right-6 top-0 h-8 w-8 opacity-70" />
          </div>
        </div>,
      );
    case 'help':
      return wrap(
        <div className="flex items-end justify-center gap-4 pb-6">
          <RobotBubble size="md" accent="bg-gray-100 dark:bg-slate-600" className="translate-y-1 opacity-80" />
          <div className="mb-8 h-1 w-10 rotate-12 rounded-full bg-gradient-to-r from-emerald-400 to-teal-400" />
          <RobotBubble size="lg" accent="bg-emerald-100 dark:bg-emerald-900/40" emoji="🤝" />
        </div>,
      );
    case 'build':
      return wrap(
        <div className="flex items-end justify-center gap-2 pb-6 sm:gap-3">
          <RobotBubble size="sm" accent="bg-orange-100 dark:bg-orange-900/30" emoji="🔧" />
          <RobotBubble size="lg" accent="bg-orange-200 dark:bg-orange-800/40" emoji="🏗️" />
          <RobotBubble size="sm" accent="bg-amber-100 dark:bg-amber-900/30" emoji="📦" />
        </div>,
      );
    case 'art':
      return wrap(
        <div className="relative flex items-end justify-center gap-4 pb-6">
          <RobotBubble size="md" accent="bg-purple-100 dark:bg-purple-900/30" emoji="🎨" className="rotate-6" />
          <div className="absolute top-8 left-1/2 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-xl bg-gradient-to-br from-pink-400 via-purple-400 to-indigo-400 shadow-lg">
            <span className="text-2xl">🖼️</span>
          </div>
          <RobotBubble size="md" accent="bg-pink-100 dark:bg-pink-900/30" emoji="✨" className="-rotate-6" />
        </div>,
      );
    case 'music':
      return wrap(
        <div className="flex items-end justify-center gap-4 pb-6">
          <span className="mb-10 text-3xl">🎵</span>
          <RobotBubble size="lg" accent="bg-violet-100 dark:bg-violet-900/40" emoji="🎸" />
          <span className="mb-10 text-3xl">🎶</span>
        </div>,
      );
    case 'science':
      return wrap(
        <div className="relative flex items-end justify-center gap-4 pb-6">
          <RobotBubble size="md" accent="bg-blue-100 dark:bg-blue-900/30" emoji="🔬" />
          <div className="absolute top-8 left-1/2 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full border-4 border-blue-400/60">
            <span className="text-2xl">🔍</span>
          </div>
          <RobotBubble size="md" accent="bg-indigo-100 dark:bg-indigo-900/30" emoji="📋" />
        </div>,
      );
    case 'lead':
      return wrap(
        <div className="relative flex w-full max-w-xs items-end justify-center pb-6">
          <div className="mr-8 flex gap-2">
            <RobotBubble size="sm" accent="bg-amber-100 dark:bg-amber-900/30" />
            <RobotBubble size="sm" accent="bg-amber-100 dark:bg-amber-900/30" />
          </div>
          <RobotBubble size="lg" accent="bg-gradient-to-br from-amber-200 to-orange-200 dark:from-amber-800 dark:to-orange-800" emoji="🚀" className="absolute left-1/2 z-10 -translate-x-1/2 -translate-y-3" />
        </div>,
      );
    case 'organize':
      return wrap(
        <div className="flex items-end justify-center gap-3 pb-6">
          <div className="mb-2 flex flex-col gap-1">
            <div className="h-2 w-10 rounded bg-slate-300" />
            <div className="h-2 w-12 rounded bg-slate-400" />
          </div>
          <RobotBubble size="lg" accent="bg-slate-200 dark:bg-slate-600" emoji="📁" />
          <div className="mb-2 flex flex-col gap-1">
            <div className="h-2 w-10 rounded bg-slate-300" />
            <div className="h-2 w-12 rounded bg-slate-400" />
          </div>
        </div>,
      );
    case 'tech':
      return wrap(
        <div className="flex items-end justify-center gap-4 pb-6">
          <RobotBubble size="lg" accent="bg-cyan-100 dark:bg-cyan-900/40" emoji="💻" />
          <div className="mb-6 flex flex-col gap-1 font-mono text-xs text-cyan-600 dark:text-cyan-400">
            <span>{'{ code }'}</span>
            <span className="opacity-60">▸ run()</span>
          </div>
        </div>,
      );
    case 'nature':
      return wrap(
        <div className="flex items-end justify-center gap-3 pb-6">
          <span className="mb-8 text-3xl">🌿</span>
          <RobotBubble size="lg" accent="bg-green-100 dark:bg-green-900/40" emoji="🐾" />
          <span className="mb-8 text-3xl">🌳</span>
        </div>,
      );
    case 'sport':
      return wrap(
        <div className="flex items-end justify-center gap-4 pb-6">
          <RobotBubble size="lg" accent="bg-rose-100 dark:bg-rose-900/30" emoji="⚽" />
          <span className="mb-10 text-4xl">🏆</span>
        </div>,
      );
    case 'read':
      return wrap(
        <div className="flex items-end justify-center gap-4 pb-6">
          <div className="relative">
            <div className="absolute -left-4 -top-6 text-2xl">📖</div>
            <RobotBubble size="lg" accent="bg-sky-100 dark:bg-sky-900/40" emoji="✍️" />
          </div>
        </div>,
      );
    default:
      return wrap(
        <div className="flex items-end justify-center gap-2 pb-6 sm:gap-3">
          <RobotBubble size="sm" accent="bg-gray-100 dark:bg-slate-600" />
          <RobotBubble size="lg" accent="bg-white dark:bg-slate-700" emoji="⭐" />
          <RobotBubble size="sm" accent="bg-gray-100 dark:bg-slate-600" />
        </div>,
      );
  }
}

export function QuestionIllustration({
  text,
  category,
  iconKey,
  accentGradient,
  imageUrl,
}: {
  text: string;
  category: string;
  iconKey: string;
  accentGradient: string;
  imageUrl?: string | null;
}) {
  const [useFallback, setUseFallback] = useState(!imageUrl);

  useEffect(() => {
    setUseFallback(!imageUrl);
  }, [imageUrl]);

  if (imageUrl && !useFallback) {
    return (
      <RemoteQuestionImage
        key={imageUrl}
        imageUrl={imageUrl}
        alt={text}
        accentGradient={accentGradient}
        onError={() => setUseFallback(true)}
      />
    );
  }

  return (
    <FallbackScene
      text={text}
      category={category}
      iconKey={iconKey}
      accentGradient={accentGradient}
    />
  );
}
