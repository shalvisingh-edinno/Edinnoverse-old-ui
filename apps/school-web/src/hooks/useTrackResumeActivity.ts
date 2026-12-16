'use client';

import { useEffect } from 'react';
import { useAdminLmsPreview } from '@/context/AdminLmsPreviewContext';
import {
  trackResumeActivity,
  type TrackResumeActivityPayload,
} from '@/lib/lms-resume-activity-api';

/** POST /lms/resume-activity when a content screen opens. Fire-and-forget. */
export function useTrackResumeActivity(payload: TrackResumeActivityPayload | null) {
  const { isAdminPreview } = useAdminLmsPreview();
  const activityType = payload?.activityType;
  const chapterId = payload && 'chapterId' in payload ? payload.chapterId : undefined;
  const topicId = payload && 'topicId' in payload ? payload.topicId : undefined;
  const projectId = payload && 'projectId' in payload ? payload.projectId : undefined;
  const assessmentId = payload && 'assessmentId' in payload ? payload.assessmentId : undefined;
  const videoId = payload && 'videoId' in payload ? payload.videoId : undefined;
  const ebookId = payload && 'ebookId' in payload ? payload.ebookId : undefined;

  useEffect(() => {
    if (isAdminPreview || !payload) return;
    if (activityType === 'master_assessment') {
      if (!assessmentId) return;
    } else if (!chapterId) {
      return;
    }
    void trackResumeActivity(payload);
    // Intentionally track once per open of this activity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminPreview, activityType, chapterId, topicId, projectId, assessmentId, videoId, ebookId]);
}
