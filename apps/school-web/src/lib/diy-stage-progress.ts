import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchJsonWithAuth } from '@/lib/fetch-with-auth';
import { sharedInflightRequest } from '@/lib/inflight-request';

const STAGE_PROGRESS_PATH = '/lms/projects/stage-progress';

export interface DiyStageProgressParams {
  class_id: string;
  domain_id: string;
  project_id: string;
}

export interface DiyStageProgressStages {
  quiz_completed: boolean;
  assembly_completed: boolean;
  programming_completed: boolean;
  simulation_completed: boolean;
}

export interface DiyStageProgressRecord extends DiyStageProgressParams, DiyStageProgressStages {
  id: string;
  user_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface DiyStageProgressApiResponse {
  success: boolean;
  status: number;
  data: DiyStageProgressRecord | null;
}

export type DiyStageProgressUpsertPayload = DiyStageProgressParams & DiyStageProgressStages;

function stageProgressUrl(path = STAGE_PROGRESS_PATH): string {
  return `${getApiBaseUrl()}${path}`;
}

function progressKey(params: DiyStageProgressParams): string {
  return `${params.class_id}|${params.domain_id}|${params.project_id}`;
}

export function emptyDiyStageProgressStages(): DiyStageProgressStages {
  return {
    quiz_completed: false,
    assembly_completed: false,
    programming_completed: false,
    simulation_completed: false,
  };
}

export function areDiyStageFlagsEqual(
  a: Partial<DiyStageProgressStages> | null | undefined,
  b: Partial<DiyStageProgressStages> | null | undefined,
): boolean {
  return (
    Boolean(a?.quiz_completed) === Boolean(b?.quiz_completed) &&
    Boolean(a?.assembly_completed) === Boolean(b?.assembly_completed) &&
    Boolean(a?.programming_completed) === Boolean(b?.programming_completed) &&
    Boolean(a?.simulation_completed) === Boolean(b?.simulation_completed)
  );
}

export async function fetchDiyStageProgress(
  params: DiyStageProgressParams,
): Promise<DiyStageProgressRecord | null> {
  return sharedInflightRequest(`diy-stage-progress:get:${progressKey(params)}`, async () => {
    const query = new URLSearchParams({
      class_id: params.class_id,
      domain_id: params.domain_id,
      project_id: params.project_id,
    });
    const payload = await fetchJsonWithAuth<DiyStageProgressApiResponse>(
      `${stageProgressUrl()}?${query.toString()}`,
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      },
    );

    return payload.data ?? null;
  });
}

export async function upsertDiyStageProgress(
  payload: DiyStageProgressUpsertPayload,
): Promise<DiyStageProgressRecord> {
  const saveKey = [
    'diy-stage-progress:post',
    progressKey(payload),
    Number(payload.quiz_completed),
    Number(payload.assembly_completed),
    Number(payload.programming_completed),
    Number(payload.simulation_completed),
  ].join(':');

  return sharedInflightRequest(saveKey, async () => {
    const response = await fetchJsonWithAuth<DiyStageProgressApiResponse>(stageProgressUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.data) {
      throw new Error('Progress API returned an empty response.');
    }

    return response.data;
  });
}

export async function resetDiyStageProgress(
  payload: DiyStageProgressParams,
): Promise<DiyStageProgressRecord> {
  return sharedInflightRequest(`diy-stage-progress:reset:${progressKey(payload)}`, async () => {
    const response = await fetchJsonWithAuth<DiyStageProgressApiResponse>(
      stageProgressUrl(`${STAGE_PROGRESS_PATH}/reset`),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
    );

    if (!response.data) {
      throw new Error('Progress reset API returned an empty response.');
    }

    return response.data;
  });
}
