'use client';

import { Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { DiyLabViewLockProvider } from '@/features/diy/shared/DiyLabViewLockContext';
import { DiyAchievementOverlay } from '@/features/diy/shared/DiyAchievementOverlay';
import { buildDefaultJourney } from '@/features/diy/shared/defaultJourney';
import { DiyProblemStory } from '@/features/diy/shared/problem-story';
import { DiyPreAssemblyQuiz, DiyQuizIntro } from '@/features/diy/shared/pre-assembly-quiz';
import type { DiyPreAssemblyQuizConfig } from '@/features/diy/shared/pre-assembly-quiz';
import { useLmsProjectQuiz } from '@/hooks/useLmsProjectQuiz';
import { useTrackResumeActivity } from '@/hooks/useTrackResumeActivity';
import { getDomainMascotUrl } from '@/lib/domain-mascots';
import { FullScreenLoader, toast } from '@edinnoverse/ui';
import { LMS_DROP_HEAVY_VIEW, useLmsNavLoader } from '@/components/LMS/LmsNavLoader';
import type { DiyPartConfig, DiyPartId, DiyJourneyConfig } from '@/features/diy/registry/types';
import type { DiyProblemStoryConfig } from '@/features/diy/shared/problem-story/types';
import { useDiyStageProgress } from '@/hooks/useDiyStageProgress';
import { resolveDiyProgressContext } from '@/lib/resolve-diy-progress-context';
import { isClass5LabRoute } from '@/lib/class5-diy-projects';
import { isClass7LabRoute } from '@/lib/class7-diy-projects';
import { isClass8LabRoute } from '@/lib/class8-diy-projects';
import { isClass9LabRoute } from '@/lib/class9-diy-projects';
import { isClass10LabRoute } from '@/lib/class10-diy-projects';
import {
  clearDiyActivityContext,
  formatQuizActivityDetail,
  formatQuizIntroActivityDetail,
  formatSimulationActivityDetail,
  formatStoryActivityDetail,
  setDiyActivityDetail,
  setDiyActivityIdentity,
} from '@/features/chatbot/activityContext';
import { mapDomainIdToApiCode } from '@/lib/domain-api-mapping';
import { MEDIA_UNAVAILABLE_MESSAGES } from '@/lib/chapter-media-display';
import { upsertComponentProgress } from '@/lib/lms-chapter-progress-api';
import { refreshResumeActivityAfterComplete } from '@/lib/lms-resume-activity-api';
import {
  awardXpCompleteInBackground,
  isXpUuid,
  type ArduinoXpStage,
} from '@/lib/lms-xp-api';
import { lmsRoutes } from '@/lib/lms-routes';
import { WiringLabSessionProvider, clearWiringLabSessionStorage } from '@/features/diy/shared/assembly';
import {
  clearClass10LocalProgress,
  isClass10TrackedSession,
  readClass10LocalStage,
  writeClass10LocalStage,
} from '@/features/diy/class-10/localStage';
import { clearAllBlockPrograms } from '@/features/diy/shared/block-programming/programMemory';
import { useDiyLabTheme } from '@/context/DiyLabThemeContext';
import { DiyLabNavProvider } from '@/context/DiyLabNavContext';
import { useLmsUser } from '@/context/LmsUserContext';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import { DiyJourneyProvider } from '@/features/diy/shared/DiyJourneyContext';
import { ProjectModelsGate, prefetchProjectModelFolders, shouldPreferLocalPublicModels } from '@/features/diy/shared/models';
import { DiyModelsLoadingCover } from '@/features/diy/shared/DiyModelsLoadingCover';
import {
  LmsBreadcrumbs,
  buildLmsCrumbs,
  lmsChapterCrumb,
  lmsHomeCrumb,
} from '@/components/LMS/LmsBreadcrumbs';
import { CheckCircle, RotateCcw, Upload } from '../icons';
import {
  PushToHardwarePanel,
  getDiyArduinoSketch,
  subscribeDiyArduinoSketch,
} from '@/features/diy/shared/push-to-hardware';

export interface Class7DiyLabScreenProps {
  onBack: () => void;
  emoji: string;
  title: string;
  subtitle: string;
  projectNum?: number;
  completionTitle: string;
  completionDescription: string;
  parts?: DiyPartConfig[];
  journey?: DiyJourneyConfig;
  problemStory?: DiyProblemStoryConfig;
  preAssemblyQuiz?: DiyPreAssemblyQuizConfig;
  AssemblyLab?: ComponentType<{ onComplete?: (options?: { navigate?: boolean }) => void }>;
  BlockProgrammingLab?: ComponentType<{ onComplete?: () => void }>;
  SimulationLab?: ComponentType<{ onComplete?: () => void; onRunAgain?: () => void }>;
  BlockAchievementVisual?: ComponentType;
  wiringSessionKey?: string;
  /**
   * LMS models folder (`GET /lms/projects/files?folder=…`) — or local `public/models/<folder>/`
   * when the folder is in LOCAL_PUBLIC_MODEL_FOLDERS.
   */
  modelsFolder: string;
  /**
   * Extra LMS folders to catalog for Part C when the sim reuses another lab’s GLBs
   * (same files API as Class 6).
   */
  extraSimulationModelFolders?: readonly string[];
  /** Show % loader on Block Programming while simulation GLBs preload in the background. */
  simulationWarmup?: boolean;
  /** Class 6 soil dryness — restart problem story when simulation Run Again is clicked */
  simulationStoryRestart?: boolean;
  /** Class 6 soil dryness — hide Part A/B/C tabs during simulation & ending */
  hidePartTabsDuringSimulation?: boolean;
  Lab?: ComponentType<{ onComplete?: (options?: { navigate?: boolean }) => void }>;
}

const DEFAULT_PARTS: DiyPartConfig[] = [
  { id: 'partA', label: 'Assemble' },
  { id: 'partB', label: 'Block Programming' },
  { id: 'partC', label: 'Simulation' },
];

const VISIBLE_PART_IDS = new Set<DiyPartId>(['partA', 'partB', 'partC']);

type OnboardingPhase = 'story' | 'quiz-intro' | 'quiz' | 'lab';

const VALID_PHASES = new Set<OnboardingPhase>(['story', 'quiz-intro', 'quiz', 'lab']);
const VALID_PARTS = new Set<DiyPartId>(['partA', 'partB', 'partC']);

/** URL query keys — keep lab step restorable across browser refresh. */
const PHASE_PARAM = 'phase';
const PART_PARAM = 'part';
const CLASS_ID_PARAM = 'class_id';
const DOMAIN_ID_PARAM = 'domain_id';
const PROJECT_ID_PARAM = 'project_id';
const CHAPTER_ID_PARAM = 'chapter_id';

function gradeForLabRoute(labRoute: string | null): number | null {
  if (!labRoute) return null;
  if (isClass5LabRoute(labRoute)) return 6;
  if (isClass7LabRoute(labRoute)) return 7;
  if (isClass8LabRoute(labRoute)) return 8;
  if (isClass9LabRoute(labRoute)) return 9;
  if (isClass10LabRoute(labRoute)) return 10;
  return null;
}

function activityStep(input: {
  showLab: boolean;
  onboardingPhase: OnboardingPhase;
  activeTab: DiyPartId;
  uploadToUnoOpen: boolean;
}): string {
  if (!input.showLab) {
    if (input.onboardingPhase === 'story') return 'Problem story';
    if (input.onboardingPhase === 'quiz-intro') return 'Quiz introduction';
    if (input.onboardingPhase === 'quiz') return 'Pre-assembly quiz';
  }
  if (input.uploadToUnoOpen) return 'Upload to Uno';
  if (input.activeTab === 'partB') return 'Block Programming';
  if (input.activeTab === 'partC') return 'Simulation';
  return 'Assemble';
}

function labRouteFromPathname(pathname: string): string | null {
  const match = pathname.match(/\/lms\/diy\/([^/?#]+)/);
  if (!match?.[1]) return null;
  const labRoute = decodeURIComponent(match[1]);
  if (isClass5LabRoute(labRoute) || isClass7LabRoute(labRoute) || isClass8LabRoute(labRoute)) return labRoute;
  return labRoute;
}

function parsePhaseParam(value: string | null): OnboardingPhase | null {
  if (value && VALID_PHASES.has(value as OnboardingPhase)) return value as OnboardingPhase;
  return null;
}

function parsePartParam(value: string | null): DiyPartId | null {
  if (value && VALID_PARTS.has(value as DiyPartId)) return value as DiyPartId;
  return null;
}

function defaultPhase(
  problemStory?: DiyProblemStoryConfig,
  preAssemblyQuiz?: DiyPreAssemblyQuizConfig,
): OnboardingPhase {
  if (problemStory) return 'story';
  if (preAssemblyQuiz) return 'quiz-intro';
  return 'lab';
}

function partHasContent(
  partId: DiyPartId,
  hasBlock: boolean,
  hasSim: boolean,
): boolean {
  if (partId === 'partA') return true;
  if (partId === 'partB') return hasBlock;
  if (partId === 'partC') return hasSim;
  return false;
}

function formatResetRedoList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function buildResetConfirmCopy(options: {
  quizCompleted: boolean;
  assemblyCompleted: boolean;
  blockCompleted: boolean;
  simulationCompleted: boolean;
  hasQuiz: boolean;
}): { title: string; body: string; bullets: string[] } {
  const bullets: string[] = [];
  if (options.hasQuiz && options.quizCompleted) {
    bullets.push('Attempt the pre-assembly quiz again');
  }
  if (options.assemblyCompleted) {
    bullets.push('Rebuild and rewire the circuit assembly');
  }
  if (options.blockCompleted) {
    bullets.push('Redo block programming');
  }
  if (options.simulationCompleted) {
    bullets.push('Rerun the simulation');
  }

  if (bullets.length === 0) {
    return {
      title: 'Reset project progress?',
      body: 'Are you sure you want to reset? This starts a fresh attempt for this project.',
      bullets: [],
    };
  }

  return {
    title: 'Reset project progress?',
    body: `Are you sure you want to reset? You will have to ${formatResetRedoList(
      bullets.map((item) => item.charAt(0).toLowerCase() + item.slice(1)),
    )}.`,
    bullets,
  };
}

const QUIZ_RESULTS_PREFIX = 'diy-quiz-results:';

function quizResultsStorageKey(projectId: string) {
  return `${QUIZ_RESULTS_PREFIX}${projectId}`;
}

function readQuizResultsSnapshot(projectId: string | null): Record<string, string> | null {
  if (!projectId || typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(quizResultsStorageKey(projectId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const answers: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === 'string' && value) answers[key] = value;
    }
    return Object.keys(answers).length > 0 ? answers : null;
  } catch {
    return null;
  }
}

function writeQuizResultsSnapshot(projectId: string, answers: Record<string, string>) {
  try {
    localStorage.setItem(quizResultsStorageKey(projectId), JSON.stringify(answers));
  } catch {
    // Progress is still saved on the server. Resume opens Circuit Assembly.
  }
}

function clearQuizResultsSnapshot(projectId: string | null) {
  if (!projectId || typeof window === 'undefined') return;
  localStorage.removeItem(quizResultsStorageKey(projectId));
}

/** Resume lab phase/tab from Stage Progress API — does not change in-stage behavior. */
function resumeLocationFromProgress(
  saved: {
    quiz_completed: boolean;
    assembly_completed: boolean;
    programming_completed: boolean;
    simulation_completed: boolean;
  } | null,
  options: {
    problemStory?: DiyProblemStoryConfig;
    preAssemblyQuiz?: DiyPreAssemblyQuizConfig;
    hasBlockProgramming: boolean;
    hasSimulation: boolean;
  },
): { phase: OnboardingPhase; part: DiyPartId } {
  const beginning = {
    phase: defaultPhase(options.problemStory, options.preAssemblyQuiz),
    part: 'partA' as DiyPartId,
  };

  if (!saved) return beginning;

  // 4. All stages false → start from the beginning (story / quiz).
  const noneCompleted =
    !saved.quiz_completed &&
    !saved.assembly_completed &&
    !saved.programming_completed &&
    !saved.simulation_completed;
  if (noneCompleted) return beginning;

  // Quiz done, assembly not → Circuit Assembly.
  // A saved results snapshot (handled by the caller) reopens the quiz results screen instead.
  if (saved.quiz_completed && !saved.assembly_completed) {
    return { phase: 'lab', part: 'partA' };
  }

  // Assembly not done but quiz not marked (e.g. no-quiz projects with partial progress).
  if (!saved.assembly_completed) {
    return { phase: 'lab', part: 'partA' };
  }

  // 2. Assembly done, programming not → Block Programming.
  if (options.hasBlockProgramming && !saved.programming_completed) {
    return { phase: 'lab', part: 'partB' };
  }

  // 3. Programming done, simulation not → Simulation.
  if (options.hasSimulation && saved.programming_completed && !saved.simulation_completed) {
    return { phase: 'lab', part: 'partC' };
  }
  if (options.hasSimulation && !saved.simulation_completed) {
    return { phase: 'lab', part: 'partC' };
  }

  // All available stages complete — stay on the last stage.
  if (options.hasSimulation) return { phase: 'lab', part: 'partC' };
  if (options.hasBlockProgramming) return { phase: 'lab', part: 'partB' };
  return { phase: 'lab', part: 'partA' };
}

export function Class7DiyLabScreen(props: Class7DiyLabScreenProps) {
  return (
    <Suspense fallback={null}>
      <Class7DiyLabScreenInner {...props} />
    </Suspense>
  );
}

function Class7DiyLabScreenInner({
  onBack,
  emoji,
  title,
  subtitle: _subtitle,
  projectNum,
  completionTitle,
  completionDescription,
  parts = DEFAULT_PARTS,
  journey: journeyProp,
  problemStory,
  preAssemblyQuiz,
  AssemblyLab,
  BlockProgrammingLab,
  SimulationLab,
  BlockAchievementVisual,
  wiringSessionKey,
  modelsFolder,
  extraSimulationModelFolders,
  simulationWarmup = false,
  simulationStoryRestart = false,
  hidePartTabsDuringSimulation = false,
  Lab,
}: Class7DiyLabScreenProps) {
  const Assembly = AssemblyLab ?? Lab;
  if (!Assembly) {
    throw new Error('Class7DiyLabScreen requires AssemblyLab or Lab');
  }

  /** Local-only folders: skip LMS files API / CDN (see LOCAL_PUBLIC_MODEL_FOLDERS). Rainwater uses CDN. */
  const preferLocalModels = shouldPreferLocalPublicModels(modelsFolder);
  const extraFoldersKey = (extraSimulationModelFolders ?? []).join('|');

  useEffect(() => {
    if (preferLocalModels || !modelsFolder) return;
    prefetchProjectModelFolders([modelsFolder, ...(extraSimulationModelFolders ?? [])]);
  }, [modelsFolder, extraFoldersKey, preferLocalModels, extraSimulationModelFolders]);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { navigate } = useLmsNavLoader();
  const { userProfile } = useLmsUser();
  const { isAdminPreview } = useAdminLmsPreview();

  const labTheme = useDiyLabTheme();
  const accent = labTheme?.tokens.colorPrimary ?? '#ab47bc';
  const journey = journeyProp ?? buildDefaultJourney(title, emoji);
  const labRoute = labRouteFromPathname(pathname);
  const [resolvedProgressIds, setResolvedProgressIds] = useState<{
    classId?: string;
    domainId?: string;
    projectId?: string;
  } | null>(null);
  const [resolvingProgressIds, setResolvingProgressIds] = useState(false);

  const progressProjectId =
    searchParams.get(PROJECT_ID_PARAM) ?? resolvedProgressIds?.projectId ?? null;
  const progressDomainId =
    searchParams.get(DOMAIN_ID_PARAM) ??
    resolvedProgressIds?.domainId ??
    (labTheme?.domainId ? mapDomainIdToApiCode(labTheme.domainId) : null);
  const progressClassId =
    searchParams.get(CLASS_ID_PARAM) ??
    resolvedProgressIds?.classId ??
    userProfile?.classroom?.id ??
    null;

  const stageProgress = useDiyStageProgress({
    classId: progressClassId,
    domainId: progressDomainId,
    projectId: progressProjectId,
  });

  const {
    config: apiQuizConfig,
    introConfig,
    chapterId: quizChapterId,
    loading: quizLoading,
    error: quizError,
    refetch: refetchProjectQuiz,
  } = useLmsProjectQuiz(progressProjectId, preAssemblyQuiz);

  const progressChapterId = searchParams.get(CHAPTER_ID_PARAM) ?? quizChapterId ?? null;

  useTrackResumeActivity(
    !isAdminPreview && progressChapterId && progressProjectId
      ? {
          activityType: 'diy',
          chapterId: progressChapterId,
          projectId: progressProjectId,
        }
      : null,
  );

  // Home DIY cards open without project_id — resolve LMS IDs so progress APIs can run.
  useEffect(() => {
    const urlProjectId = searchParams.get(PROJECT_ID_PARAM);
    if (urlProjectId) return;
    if (!labRoute) return;

    const classId = userProfile?.classroom?.id;
    if (!classId) return;

    let cancelled = false;
    setResolvingProgressIds(true);

    void resolveDiyProgressContext(labRoute, classId)
      .then((resolved) => {
        if (cancelled || !resolved) return;
        setResolvedProgressIds(resolved);

        const params = new URLSearchParams(searchParams.toString());
        params.set(PROJECT_ID_PARAM, resolved.projectId);
        params.set(DOMAIN_ID_PARAM, resolved.domainId);
        params.set(CLASS_ID_PARAM, resolved.classId);
        if (resolved.chapterId) params.set(CHAPTER_ID_PARAM, resolved.chapterId);
        const next = params.toString();
        if (next === searchParams.toString()) return;
        router.replace(`${pathname}?${next}`, { scroll: false });
      })
      .finally(() => {
        if (!cancelled) setResolvingProgressIds(false);
      });

    return () => {
      cancelled = true;
    };
    // Only resolve when the lab opens without a project_id — not on every phase/tab URL update.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [labRoute, pathname, router, userProfile?.classroom?.id]);

  // Block programs use in-session memory (Part B ↔ Part C). When Stage Progress marks
  // programming complete, Part B restores from each project's canonical completedSolution.

  const [quizCompleted, setQuizCompleted] = useState(false);
  const [resumeQuizAnswers, setResumeQuizAnswers] = useState<Record<string, string> | null>(null);
  const [assemblyCompleted, setAssemblyCompleted] = useState(false);
  const [blockCompleted, setBlockCompleted] = useState(false);
  const [uploadToUnoOpen, setUploadToUnoOpen] = useState(false);
  const [arduinoSketch, setArduinoSketch] = useState(() => getDiyArduinoSketch().sketch);
  const [simulationCompleted, setSimulationCompleted] = useState(false);
  const [showBlockAchievement, setShowBlockAchievement] = useState(false);
  const [heavyViewDropped, setHeavyViewDropped] = useState(false);

  useEffect(() => {
    const dropHeavyView = () => {
      flushSync(() => setHeavyViewDropped(true));
    };
    window.addEventListener(LMS_DROP_HEAVY_VIEW, dropHeavyView);
    return () => window.removeEventListener(LMS_DROP_HEAVY_VIEW, dropHeavyView);
  }, []);

  const [activeTab, setActiveTab] = useState<DiyPartId>(() => {
    const fromUrl = parsePartParam(searchParams.get(PART_PARAM));
    if (fromUrl === 'partB' && !BlockProgrammingLab) return 'partA';
    if (fromUrl === 'partC' && !SimulationLab) return 'partA';
    return fromUrl ?? 'partA';
  });

  const [onboardingPhase, setOnboardingPhase] = useState<OnboardingPhase>(() => {
    const fromUrl = parsePhaseParam(searchParams.get(PHASE_PARAM));
    if (fromUrl === 'story' && !problemStory) return defaultPhase(problemStory, preAssemblyQuiz);
    if ((fromUrl === 'quiz-intro' || fromUrl === 'quiz') && !preAssemblyQuiz) {
      return defaultPhase(problemStory, preAssemblyQuiz);
    }
    // A stored part implies the user was already in the lab steps.
    if (!fromUrl && parsePartParam(searchParams.get(PART_PARAM))) return 'lab';
    return fromUrl ?? defaultPhase(problemStory, preAssemblyQuiz);
  });

  const [storyRestartKey, setStoryRestartKey] = useState(0);
  const [edibotMessage, setEdibotMessage] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [labSessionEpoch, setLabSessionEpoch] = useState(0);
  const progressHydratedRef = useRef(false);
  const [progressResumeReady, setProgressResumeReady] = useState(false);

  // Persist lab step in the URL so refresh restores Assemble / Blocks / Simulation
  // (and story/quiz) without changing the /lms/diy/:labRoute path.
  // Skip while waiting for Stage Progress resume so we don't briefly write phase=story.
  useEffect(() => {
    if (resolvingProgressIds || (stageProgress.enabled && !progressResumeReady)) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set(PHASE_PARAM, onboardingPhase);
    if (onboardingPhase === 'lab') {
      params.set(PART_PARAM, activeTab);
    } else {
      params.delete(PART_PARAM);
    }
    const next = params.toString();
    const current = searchParams.toString();
    if (next === current) return;
    router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
  }, [
    activeTab,
    onboardingPhase,
    pathname,
    progressResumeReady,
    resolvingProgressIds,
    router,
    searchParams,
    stageProgress.enabled,
  ]);

  // Hydrate stage flags + resume navigation from Stage Progress API once per open.
  // Do not re-apply on every tab change (that kicked users back while progressing).
  useEffect(() => {
    // No progress context (local-only) — never block the lab behind a resume state.
    if (!stageProgress.enabled) {
      progressHydratedRef.current = false;
      if (isClass10TrackedSession(wiringSessionKey)) {
        const local = readClass10LocalStage(wiringSessionKey);
        if (local.quiz) setQuizCompleted(true);
        if (local.assembly) setAssemblyCompleted(true);
        if (local.programming) setBlockCompleted(true);
        if (local.simulation) setSimulationCompleted(true);
        if (local.quiz || local.assembly || local.programming || local.simulation) {
          const resume = resumeLocationFromProgress(
            {
              quiz_completed: local.quiz,
              assembly_completed: local.assembly,
              programming_completed: local.programming,
              simulation_completed: local.simulation,
            },
            {
              problemStory,
              preAssemblyQuiz,
              hasBlockProgramming: Boolean(BlockProgrammingLab),
              hasSimulation: Boolean(SimulationLab),
            },
          );
          setOnboardingPhase(resume.phase);
          setActiveTab(resume.part);
        }
      }
      setProgressResumeReady(true);
      return;
    }
    // Wait until the initial GET has settled (success or error) before resuming.
    if (!stageProgress.loaded || progressHydratedRef.current) return;

    progressHydratedRef.current = true;
    const saved = stageProgress.progress;
    const local = isClass10TrackedSession(wiringSessionKey)
      ? readClass10LocalStage(wiringSessionKey)
      : { quiz: false, assembly: false, programming: false, simulation: false };
    const quizDone = Boolean(saved?.quiz_completed) || local.quiz;
    const assemblyDone = Boolean(saved?.assembly_completed) || local.assembly;
    const programmingDone = Boolean(saved?.programming_completed) || local.programming;
    const simulationDone = Boolean(saved?.simulation_completed) || local.simulation;

    setQuizCompleted(quizDone);
    setAssemblyCompleted(assemblyDone);
    setBlockCompleted(programmingDone);
    setSimulationCompleted(simulationDone);

    if (
      isClass10TrackedSession(wiringSessionKey) &&
      ((local.quiz && !saved?.quiz_completed) ||
        (local.assembly && !saved?.assembly_completed) ||
        (local.programming && !saved?.programming_completed) ||
        (local.simulation && !saved?.simulation_completed))
    ) {
      void stageProgress.saveStages({
        quiz_completed: quizDone,
        assembly_completed: assemblyDone,
        programming_completed: programmingDone,
        simulation_completed: simulationDone,
      });
    }

    const resume = resumeLocationFromProgress(
      saved || quizDone || assemblyDone || programmingDone || simulationDone
        ? {
            quiz_completed: quizDone,
            assembly_completed: assemblyDone,
            programming_completed: programmingDone,
            simulation_completed: simulationDone,
          }
        : null,
      {
      problemStory,
      preAssemblyQuiz,
      hasBlockProgramming: Boolean(BlockProgrammingLab),
      hasSimulation: Boolean(SimulationLab),
    });
    const pendingAnswers = assemblyDone
      ? null
      : readQuizResultsSnapshot(progressProjectId);
    if (pendingAnswers) {
      setResumeQuizAnswers(pendingAnswers);
      setQuizCompleted(true);
      setOnboardingPhase('quiz');
      setActiveTab('partA');
      if (!saved?.quiz_completed) {
        void stageProgress.saveStages({
          quiz_completed: true,
          assembly_completed: assemblyDone,
          programming_completed: programmingDone,
          simulation_completed: simulationDone,
        });
      }
    } else {
      setResumeQuizAnswers(null);
      setOnboardingPhase(resume.phase);
      setActiveTab(resume.part);
    }
    setProgressResumeReady(true);
  }, [
    BlockProgrammingLab,
    SimulationLab,
    preAssemblyQuiz,
    problemStory,
    progressProjectId,
    stageProgress.enabled,
    stageProgress.loaded,
    stageProgress.progress,
    stageProgress.saveStages,
    wiringSessionKey,
  ]);

  // After a reset, allow the next successful load to hydrate again.
  useEffect(() => {
    if (stageProgress.resetting) {
      progressHydratedRef.current = false;
      setProgressResumeReady(false);
    }
  }, [stageProgress.resetting]);

  const resolvedParts = parts
    .filter((part) => VISIBLE_PART_IDS.has(part.id))
    .map((part) => {
      if (part.id === 'partB' && BlockProgrammingLab) {
        return { ...part, label: part.label || 'Block Programming' };
      }
      if (part.id === 'partC' && SimulationLab) {
        return { ...part, label: part.label || 'Simulation' };
      }
      return part;
    });

  const isFullBleedTab = activeTab === 'partA' || activeTab === 'partB' || activeTab === 'partC';
  const awaitingProgressResume =
    resolvingProgressIds || (stageProgress.enabled && !progressResumeReady);
  const showStory = !awaitingProgressResume && onboardingPhase === 'story' && !!problemStory;
  const showQuizIntro =
    !awaitingProgressResume &&
    !quizLoading &&
    onboardingPhase === 'quiz-intro' &&
    !!introConfig &&
    !!apiQuizConfig;
  const showQuiz =
    !awaitingProgressResume &&
    !quizLoading &&
    onboardingPhase === 'quiz' &&
    !!apiQuizConfig &&
    (apiQuizConfig.questions?.length ?? 0) > 0;

  // Project quiz questions come only from the API. Skip quiz if unavailable.
  useEffect(() => {
    if (awaitingProgressResume || quizLoading) return;
    if (onboardingPhase !== 'quiz-intro' && onboardingPhase !== 'quiz') return;
    if (apiQuizConfig?.questions?.length) return;
    if (quizError || !progressProjectId) {
      setOnboardingPhase('lab');
    }
  }, [
    awaitingProgressResume,
    quizLoading,
    onboardingPhase,
    apiQuizConfig,
    quizError,
    progressProjectId,
  ]);
  const showLab = !awaitingProgressResume && onboardingPhase === 'lab';
  const showHeavyLabs = showLab && !heavyViewDropped;

  useEffect(() => {
    const step = activityStep({ showLab, onboardingPhase, activeTab, uploadToUnoOpen });
    setDiyActivityIdentity({
      projectTitle: title.replace(/^DIY Lab —\s*/i, '').trim(),
      grade: gradeForLabRoute(labRoute),
      step,
    });
    if (step === 'Problem story') setDiyActivityDetail(formatStoryActivityDetail());
    else if (step === 'Quiz introduction') setDiyActivityDetail(formatQuizIntroActivityDetail());
    else if (step === 'Pre-assembly quiz') setDiyActivityDetail(formatQuizActivityDetail());
    else if (step === 'Simulation') {
      setDiyActivityDetail(
        formatSimulationActivityDetail({
          hasSimulation: Boolean(SimulationLab),
          assemblyCompleted,
          blockCompleted,
          simulationCompleted,
        }),
      );
    }
  }, [
    title,
    labRoute,
    showLab,
    onboardingPhase,
    activeTab,
    uploadToUnoOpen,
    assemblyCompleted,
    blockCompleted,
    simulationCompleted,
    SimulationLab,
  ]);

  useEffect(() => () => clearDiyActivityContext(), []);

  const breadcrumbs = useMemo(() => {
    if (!labRoute) return buildLmsCrumbs(lmsHomeCrumb());

    const diyHref = lmsRoutes.diy(labRoute, {
      projectId: progressProjectId ?? undefined,
      domainId: progressDomainId ?? undefined,
      classId: progressClassId ?? undefined,
      chapterId: progressChapterId ?? undefined,
    });

    const crumbs = [lmsHomeCrumb()];
    if (progressChapterId) crumbs.push(lmsChapterCrumb(progressChapterId));
    crumbs.push({ label: 'DIY', href: diyHref });
    return buildLmsCrumbs(...crumbs);
  }, [
    labRoute,
    progressChapterId,
    progressClassId,
    progressDomainId,
    progressProjectId,
  ]);

  const mascotUrl = labTheme ? getDomainMascotUrl(labTheme.domainId) : '/assets/login/Robot1.png';
  const progressSyncLabel = !stageProgress.enabled
    ? resolvingProgressIds
      ? 'Resolving progress...'
      : !progressClassId
        ? 'Missing class id'
        : !progressProjectId
          ? 'Missing project id'
          : 'Local progress'
    : !progressResumeReady || stageProgress.loading
      ? 'Syncing progress...'
      : stageProgress.saving
        ? 'Saving progress...'
        : stageProgress.resetting
          ? 'Resetting progress...'
          : stageProgress.error
            ? 'Progress not saved'
            : stageProgress.lastSavedAt
              ? 'Progress saved'
              : 'Progress ready';

  function saveCurrentProgress(
    overrides: Partial<{
      quiz_completed: boolean;
      assembly_completed: boolean;
      programming_completed: boolean;
      simulation_completed: boolean;
    }>,
  ) {
    const next = {
      quiz_completed: quizCompleted,
      assembly_completed: assemblyCompleted,
      programming_completed: blockCompleted,
      simulation_completed: simulationCompleted,
      ...overrides,
    };
    void stageProgress.saveStages(next);
    // Chapter DIY % is posted only on "Complete Project" (simulation onComplete).
  }

  function awardArduinoStageXp(stage: ArduinoXpStage) {
    if (isAdminPreview) return;
    if (!isXpUuid(progressProjectId)) return;
    awardXpCompleteInBackground({
      type: 'arduino_diy',
      entity_id: progressProjectId,
      chapter_id: progressChapterId ?? undefined,
      domain_id: isXpUuid(progressDomainId) ? progressDomainId : undefined,
      stage,
    });
  }

  function canOpenPart(partId: DiyPartId): boolean {
    if (partId === 'partA') return true;
    // Temporary: later stages stay open even if earlier stages are not finished.
    if (partId === 'partB') return Boolean(BlockProgrammingLab);
    if (partId === 'partC') return Boolean(SimulationLab);
    return false;
  }

  function openLabPart(partId: DiyPartId) {
    if (partId === 'partB') {
      setEdibotMessage('Edibot is getting things ready...');
      setActiveTab(partId);
      window.setTimeout(() => setEdibotMessage(null), 700);
      return;
    }
    setEdibotMessage(null);
    setActiveTab(partId);
  }

  function handleStoryComplete() {
    awardArduinoStageXp('problem_story_and_statement');
    if (introConfig || preAssemblyQuiz) {
      setOnboardingPhase('quiz-intro');
      return;
    }
    setOnboardingPhase('lab');
  }

  function handleQuizPassed(answers: Record<string, string>) {
    if (progressProjectId) writeQuizResultsSnapshot(progressProjectId, answers);
    setQuizCompleted(true);
    if (isClass10TrackedSession(wiringSessionKey)) writeClass10LocalStage(wiringSessionKey, { quiz: true });
    saveCurrentProgress({ quiz_completed: true });
    awardArduinoStageXp('quiz');
  }

  function handleQuizComplete() {
    clearQuizResultsSnapshot(progressProjectId);
    setResumeQuizAnswers(null);
    setQuizCompleted(true);
    if (isClass10TrackedSession(wiringSessionKey)) writeClass10LocalStage(wiringSessionKey, { quiz: true });
    saveCurrentProgress({ quiz_completed: true });
    awardArduinoStageXp('quiz');
    setOnboardingPhase('lab');
    setActiveTab('partA');
  }

  function openProjectMedia(screen: 'video' | 'ebook') {
    if (!progressChapterId || !progressProjectId) {
      toast.info(MEDIA_UNAVAILABLE_MESSAGES[screen]);
      return;
    }
    navigate(lmsRoutes[screen](progressChapterId, progressProjectId, 'PROJECT'), 'Edibot is getting things ready...');
  }

  function handleSimulationRunAgain() {
    setSimulationCompleted(false);
    setOnboardingPhase('story');
    setStoryRestartKey((k) => k + 1);
    setActiveTab('partC');
  }

  function handleAssemblyComplete(options?: { navigate?: boolean }) {
    setAssemblyCompleted(true);
    if (isClass10TrackedSession(wiringSessionKey)) {
      writeClass10LocalStage(wiringSessionKey, { assembly: true });
    }
    saveCurrentProgress({ assembly_completed: true });
    awardArduinoStageXp('circuit_assembly');
    if (options?.navigate === false) return;
    if (BlockProgrammingLab) {
      openLabPart('partB');
    }
  }

  function handleBlockComplete() {
    setBlockCompleted(true);
    if (isClass10TrackedSession(wiringSessionKey)) {
      writeClass10LocalStage(wiringSessionKey, { programming: true });
    }
    saveCurrentProgress({ programming_completed: true });
    awardArduinoStageXp('block_programming');
    setShowBlockAchievement(false);
    if (SimulationLab) {
      openLabPart('partC');
      return;
    }
    setShowBlockAchievement(true);
  }

  async function handleProjectSubmit() {
    const stages = {
      quiz_completed: true,
      assembly_completed: true,
      programming_completed: true,
      simulation_completed: true,
    };
    setQuizCompleted(true);
    setAssemblyCompleted(true);
    setBlockCompleted(true);
    setSimulationCompleted(true);
    if (isClass10TrackedSession(wiringSessionKey)) {
      writeClass10LocalStage(wiringSessionKey, {
        quiz: true,
        assembly: true,
        programming: true,
        simulation: true,
      });
    }

    awardArduinoStageXp('simulation');

    try {
      await stageProgress.saveStages(stages);
      if (progressChapterId && progressProjectId) {
        await upsertComponentProgress({
          chapterId: progressChapterId,
          entityId: progressProjectId,
          sectionCode: 'PROJECT',
          componentCode: 'DIY',
          progressPercentage: 100,
        });
        refreshResumeActivityAfterComplete();
      }
    } catch (error) {
      console.warn('[school-web] DIY complete progress save failed:', error);
    }
    onBack();
  }

  async function handleProgressReset() {
    const reset = await stageProgress.resetProgress();
    if (!reset) return;

    clearAllBlockPrograms();
    if (wiringSessionKey) clearWiringLabSessionStorage(wiringSessionKey);
    if (isClass10TrackedSession(wiringSessionKey)) clearClass10LocalProgress(wiringSessionKey);
    clearQuizResultsSnapshot(progressProjectId);
    setResumeQuizAnswers(null);
    setQuizCompleted(false);
    setAssemblyCompleted(false);
    setBlockCompleted(false);
    setSimulationCompleted(false);
    setShowBlockAchievement(false);
    setShowResetConfirm(false);
    setUploadToUnoOpen(false);
    setLabSessionEpoch((value) => value + 1);
    setActiveTab('partA');
    setOnboardingPhase(preAssemblyQuiz ? 'quiz-intro' : problemStory ? 'story' : 'lab');
  }

  const resetConfirmCopy = buildResetConfirmCopy({
    quizCompleted,
    assemblyCompleted,
    blockCompleted,
    simulationCompleted,
    hasQuiz: Boolean(preAssemblyQuiz),
  });

  const hidePartTabs =
    hidePartTabsDuringSimulation && showLab && activeTab === 'partC';

  useEffect(() => {
    setArduinoSketch(getDiyArduinoSketch().sketch);
    return subscribeDiyArduinoSketch(() => {
      setArduinoSketch(getDiyArduinoSketch().sketch);
    });
  }, []);

  // Same unlock gate as Simulation: after Block Programming is finished.
  const uploadToUnoReady = canOpenPart('partC') || (!SimulationLab && blockCompleted);

  const screen = (
    <div className="diy-lab-screen relative flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <DiyAchievementOverlay
        visible={showBlockAchievement}
        achievement={{
          ...journey.blockProgramming,
          primaryCta: SimulationLab
            ? journey.blockProgramming.primaryCta
            : 'Continue',
        }}
        accent={accent}
        visual={BlockAchievementVisual ? <BlockAchievementVisual /> : undefined}
        onPrimary={() => {
          setShowBlockAchievement(false);
          if (SimulationLab) openLabPart('partC');
        }}
      />

      {showResetConfirm && (
        <div className="absolute inset-0 z-[300] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="diy-reset-title"
            className="w-full max-w-md rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-card)] p-5 shadow-2xl"
          >
            <h2
              id="diy-reset-title"
              className="m-0 text-base font-bold text-[var(--color-text-primary)]"
            >
              {resetConfirmCopy.title}
            </h2>
            <p className="mt-2 mb-0 text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {resetConfirmCopy.body}
            </p>
            {resetConfirmCopy.bullets.length > 0 && (
              <ul className="mt-3 mb-0 list-disc space-y-1 pl-5 text-sm text-[var(--color-text-secondary)]">
                {resetConfirmCopy.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                disabled={stageProgress.resetting}
                className="rounded-xl border border-[var(--color-border)] px-4 py-2 text-sm font-semibold text-[var(--color-text-primary)] transition hover:bg-[var(--badge-bg)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void handleProgressReset();
                }}
                disabled={stageProgress.resetting}
                className="rounded-xl px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                style={{
                  background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 70%, #000))`,
                }}
              >
                {stageProgress.resetting ? 'Resetting...' : 'Yes, reset'}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="diy-lab-header shrink-0 border-b border-[var(--color-border)] bg-[var(--color-bg-card)] px-4 py-3 sm:px-5">
        <div className="flex items-start gap-3 sm:items-center">
          <LmsBreadcrumbs
            items={breadcrumbs}
            className="diy-lab-breadcrumbs max-w-full rounded-xl border border-[var(--color-border)] bg-[var(--badge-bg)] px-3 py-2"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-base font-bold text-[var(--color-text-primary)] sm:text-lg">
                {showStory
                  ? problemStory!.storyTitle
                  : showQuizIntro || showQuiz
                    ? (apiQuizConfig?.title ?? introConfig?.title ?? title.replace(/^DIY Lab —\s*/i, '').trim())
                    : title.replace(/^DIY Lab —\s*/i, '').trim()}
              </h1>
              {projectNum != null && showLab && (
                <span className="diy-lab-project-pill shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide">
                  Project {projectNum}
                </span>
              )}
              {showLab && (
                <span
                  className={`shrink-0 rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                    stageProgress.error
                      ? 'border-red-300 bg-red-50 text-red-700'
                      : stageProgress.enabled
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-slate-300 bg-slate-50 text-slate-500'
                  }`}
                  title={stageProgress.error ?? undefined}
                >
                  {progressSyncLabel}
                </span>
              )}
            </div>
          </div>
          {showLab && stageProgress.enabled && (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              disabled={stageProgress.loading || stageProgress.saving || stageProgress.resetting}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-3 py-2 text-xs font-bold text-[var(--color-text-primary)] transition hover:bg-[var(--badge-bg)] disabled:cursor-not-allowed disabled:opacity-50"
              title="Start a fresh project attempt"
            >
              <RotateCcw size={14} />
              <span className="hidden sm:inline">Reset Progress</span>
            </button>
          )}
        </div>
      </header>

      {showLab && !hidePartTabs && (
      <nav className="diy-lab-tabs shrink-0 border-b border-[var(--color-border)] bg-[var(--color-bg-sidebar)] px-3 sm:px-5">
        <div className="flex items-center gap-1 overflow-x-auto py-2">
          {resolvedParts.map((part) => {
            const isActive = activeTab === part.id;
            const hasContent = partHasContent(part.id, !!BlockProgrammingLab, !!SimulationLab);
            const isUnlocked = canOpenPart(part.id);
            return (
              <button
                key={part.id}
                type="button"
                onClick={() => {
                  if (!isUnlocked) return;
                  openLabPart(part.id);
                }}
                disabled={!isUnlocked || part.disabled}
                title={!isUnlocked ? 'Complete the previous stage first' : undefined}
                className={`diy-lab-tab inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                  isActive ? 'diy-lab-tab--active' : ''
                } ${!isUnlocked ? 'cursor-not-allowed opacity-50' : ''}`}
              >
                {part.label}
                {part.soon && !hasContent && (
                  <span className="diy-lab-soon ml-1">Soon</span>
                )}
                {part.id === 'partA' && assemblyCompleted && (
                  <CheckCircle size={12} className="text-[var(--status-success)]" />
                )}
                {part.id === 'partB' && blockCompleted && (
                  <CheckCircle size={12} className="text-[var(--status-success)]" />
                )}
                {part.id === 'partC' && simulationCompleted && (
                  <CheckCircle size={12} className="text-[var(--status-success)]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              if (!uploadToUnoReady) return;
              setUploadToUnoOpen(true);
            }}
            disabled={!uploadToUnoReady}
            title={
              uploadToUnoReady
                ? 'Compile and flash your sketch to Arduino Uno'
                : 'Finish Block Programming to unlock Simulation and Upload to Uno'
            }
            className={`ml-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
              uploadToUnoReady
                ? 'bg-[#1A4B7C] text-white shadow-sm hover:bg-[#163d66]'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            <Upload size={14} />
            Upload to Uno
          </button>
        </div>
      </nav>
      )}

      <main
        className={`flex min-h-0 flex-1 flex-col overflow-hidden ${
          showStory || showQuizIntro || showQuiz ? 'p-0' : isFullBleedTab ? 'p-0' : 'diy-lab-workspace p-3 sm:p-4'
        }`}
      >
        <FullScreenLoader
          open={
            awaitingProgressResume ||
            Boolean(edibotMessage) ||
            (!awaitingProgressResume &&
              (onboardingPhase === 'quiz-intro' || onboardingPhase === 'quiz') &&
              (quizLoading || (!!progressProjectId && !apiQuizConfig && !quizError)))
          }
          message={
            awaitingProgressResume
              ? 'Edibot is getting things ready...'
              : edibotMessage ?? 'Edibot is getting things ready...'
          }
        />

        {showStory && problemStory && (
          <DiyProblemStory
            key={simulationStoryRestart ? storyRestartKey : undefined}
            config={problemStory}
            onComplete={handleStoryComplete}
          />
        )}

        {showQuizIntro && introConfig && (
          <DiyQuizIntro
            config={introConfig}
            accent={accent}
            onStart={() => {
              if (!apiQuizConfig?.questions?.length) {
                return;
              }
              setOnboardingPhase('quiz');
            }}
            onSkip={handleQuizComplete}
          />
        )}

        {showQuiz && apiQuizConfig && (
          <DiyPreAssemblyQuiz
            key={`${apiQuizConfig.questions?.map((q) => q.id).join('-') ?? 'quiz'}-${progressProjectId ?? ''}`}
            config={apiQuizConfig}
            accent={accent}
            mascotUrl={mascotUrl}
            onComplete={handleQuizComplete}
            onPassed={handleQuizPassed}
            initialAnswers={resumeQuizAnswers ?? undefined}
            initialShowSummary={Boolean(resumeQuizAnswers)}
            onRetry={refetchProjectQuiz}
            onWatchVideo={() => openProjectMedia('video')}
            onReadEbook={() => openProjectMedia('ebook')}
            onSkip={handleQuizComplete}
          />
        )}

        {showHeavyLabs && activeTab === 'partA' && (
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <ProjectModelsGate
                folder={modelsFolder}
                alsoFolders={extraSimulationModelFolders}
                waitForAlsoFolders={false}
                preferLocal={preferLocalModels}
              >
                <Assembly onComplete={handleAssemblyComplete} />
              </ProjectModelsGate>
            </div>
            {assemblyCompleted && (
              <div className="diy-lab-success-banner mx-3 mb-2 flex shrink-0 items-center gap-3 rounded-xl border px-4 py-3 sm:mx-4">
                <CheckCircle size={28} className="shrink-0 text-[var(--color-primary)]" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 mb-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                    {completionTitle}
                  </p>
                  <p className="m-0 text-xs text-[var(--color-text-secondary)]">
                    {completionDescription}
                  </p>
                </div>
                {BlockProgrammingLab && (
                  <button
                    type="button"
                    onClick={() => openLabPart('partB')}
                    className="diy-lab-continue-btn shrink-0 rounded-lg px-3 py-2 text-xs font-bold text-white"
                    style={{
                      background: `linear-gradient(135deg, ${accent}, color-mix(in srgb, ${accent} 70%, #000))`,
                    }}
                  >
                    Continue to {resolvedParts.find((part) => part.id === 'partB')?.label ?? 'Block Programming'} →
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {showHeavyLabs && activeTab === 'partB' && BlockProgrammingLab && (
          <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden p-2">
            <div className="diy-lab-circuit-frame relative min-h-0 flex-1 overflow-hidden rounded-2xl border-2">
              {simulationWarmup && <DiyModelsLoadingCover accent={accent} />}
              <BlockProgrammingLab onComplete={handleBlockComplete} />
            </div>
          </div>
        )}

        {showHeavyLabs && activeTab === 'partC' && SimulationLab && (
          <div className="flex min-h-[420px] min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <ProjectModelsGate
                folder={modelsFolder}
                alsoFolders={extraSimulationModelFolders}
                preferLocal={preferLocalModels}
              >
                <SimulationLab
                  onComplete={() => {
                    void handleProjectSubmit();
                  }}
                  onRunAgain={simulationStoryRestart ? handleSimulationRunAgain : undefined}
                />
              </ProjectModelsGate>
            </div>
          </div>
        )}

        {showHeavyLabs && activeTab === 'partC' && !SimulationLab && (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
            <span className="text-3xl">🚧</span>
            <p className="m-0 text-sm font-bold text-[var(--color-text-primary)]">
              Simulation — Coming Soon
            </p>
            <p className="m-0 text-xs text-[var(--color-text-secondary)]">
              We are building the 3D simulation for this project. Your assembly and block
              programming progress is saved.
            </p>
          </div>
        )}
      </main>

      <PushToHardwarePanel
        open={uploadToUnoOpen}
        onClose={() => setUploadToUnoOpen(false)}
        sketch={arduinoSketch}
        boardName="Arduino Uno"
      />
    </div>
  );

  const wrapped = (
    <DiyLabViewLockProvider
      key={`lock-${labSessionEpoch}`}
      initialAssemblyLocked={assemblyCompleted}
      initialProgramLocked={blockCompleted}
    >
      <DiyJourneyProvider externalCelebrations={false}>
        {screen}
      </DiyJourneyProvider>
    </DiyLabViewLockProvider>
  );

  if (wiringSessionKey) {
    return (
      <DiyLabNavProvider onBack={onBack}>
        <WiringLabSessionProvider
          key={`${wiringSessionKey}-${labSessionEpoch}`}
          sessionKey={wiringSessionKey}
          initialViewOnly={assemblyCompleted}
        >
          {wrapped}
        </WiringLabSessionProvider>
      </DiyLabNavProvider>
    );
  }
  return <DiyLabNavProvider onBack={onBack}>{wrapped}</DiyLabNavProvider>;
}
