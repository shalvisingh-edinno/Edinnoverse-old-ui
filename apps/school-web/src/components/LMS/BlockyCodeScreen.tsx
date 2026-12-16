'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';
import { useSearchParams } from 'next/navigation';
import { FullScreenLoader } from '@edinnoverse/ui';
import { useTrackResumeActivity } from '@/hooks/useTrackResumeActivity';

type BlockyCodeAppProps = {
  onBack: () => void;
  highlightedCreationId?: string | null;
  initialCreationId?: string | null;
};

const BlockyCodeApp = dynamic(
  () => import('@/features/blockycode/BlockyCodeApp'),
  {
    ssr: false,
    loading: () => <FullScreenLoader open message="Edibot is getting things ready..." />,
  },
) as ComponentType<BlockyCodeAppProps>;

interface BlockyCodeScreenProps {
  onBack: () => void;
}

/** Full-screen Blockly workspace for higher-class visual coding (separate from DIY). */
export function BlockyCodeScreen({ onBack }: BlockyCodeScreenProps) {
  const searchParams = useSearchParams();
  const chapterId = searchParams.get('chapter_id');
  const projectId = searchParams.get('project_id');
  const highlight = searchParams.get('highlight');
  const start = searchParams.get('start');

  useTrackResumeActivity(
    chapterId && projectId
      ? {
          activityType: 'diy',
          chapterId,
          projectId,
        }
      : null,
  );

  return (
    <BlockyCodeApp
      onBack={onBack}
      highlightedCreationId={highlight === 'hardware' ? 'hardware' : null}
      initialCreationId={start === 'hardware' ? 'hardware' : null}
    />
  );
}
