import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchWithAuth } from '@/lib/fetch-with-auth';

/** Single file entry from GET /lms/projects/files */
export interface LmsProjectModelFile {
  key: string;
  url: string;
  file_name: string;
  size: number;
  last_modified: string;
}

/** Payload under `data` for GET /lms/projects/files?folder=… */
export interface LmsProjectModelsData {
  folder: string;
  s3_prefix: string;
  common_folder: string;
  common_s3_prefix: string;
  folder_files: LmsProjectModelFile[];
  common_files: LmsProjectModelFile[];
}

interface LmsProjectModelsApiResponse {
  success: boolean;
  status: number;
  message?: string;
  data: LmsProjectModelsData;
}

const inflight = new Map<string, Promise<LmsProjectModelsData>>();

/**
 * List project + common 3D model files (CDN URLs) for a DIY lab folder.
 * Example: `Soil-dryness-detection` → models/soil-dryness-detection + models/common.
 * Duplicate in-flight requests for the same folder share one network call.
 */
export async function fetchLmsProjectModelFiles(
  folder: string,
  accessToken?: string,
): Promise<LmsProjectModelsData> {
  const key = folder.trim();
  const pending = inflight.get(key);
  if (pending) return pending;

  const request = (async () => {
    const query = new URLSearchParams({ folder: key });
    const url = `${getApiBaseUrl()}/lms/projects/files?${query.toString()}`;
    const response = await fetchWithAuth(
      url,
      {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      },
      accessToken,
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        (errorData as { message?: string }).message ||
          `Failed to fetch project model files: ${response.status}`,
      );
    }

    const payload = (await response.json()) as LmsProjectModelsApiResponse;
    if (!payload?.data) {
      throw new Error('Project model files response missing data');
    }
    return payload.data;
  })();

  inflight.set(key, request);
  try {
    return await request;
  } finally {
    inflight.delete(key);
  }
}
