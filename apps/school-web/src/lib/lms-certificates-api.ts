import { getApiBaseUrl } from '@edinnoverse/config';
import { fetchJsonWithAuth, fetchWithAuth } from '@/lib/fetch-with-auth';
import { sharedInflightRequest } from '@/lib/inflight-request';

export type CertificateType = 'GRADE';

/** User-certificate lifecycle from the LMS certificates API. */
export type UserCertificateStatus =
  | 'LOCKED'
  | 'UNLOCKED'
  | 'ISSUED'
  | 'EARNED'
  | 'COMPLETED'
  | string;

export interface GradeCertificateMeta {
  id: string;
  grade: number | null;
  certificateType: CertificateType | string;
  certificateTitle: string;
  pdfUrl: string;
  status: string;
}

export interface UserGradeCertificate {
  id: string;
  studentId: string;
  certificateId: string;
  status: UserCertificateStatus;
  issuedAt: string | null;
  expiresAt: string | null;
  certificate: GradeCertificateMeta;
}

interface UserCertificateApiResponse {
  success?: boolean;
  status?: number;
  message?: string;
  data?: Record<string, unknown> | null;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeStatus(raw: string): UserCertificateStatus {
  const status = raw.trim().toUpperCase();
  return status || 'LOCKED';
}

export function isCertificateLocked(status: UserCertificateStatus): boolean {
  return normalizeStatus(String(status)) === 'LOCKED';
}

/** Chapters complete — eligible for master assessment / viewing unlock state. */
export function isCertificateUnlocked(status: UserCertificateStatus): boolean {
  const s = normalizeStatus(String(status));
  return s === 'UNLOCKED' || s === 'ELIGIBLE' || s === 'READY';
}

/** Master assessment passed — certificate earned and viewable. */
export function isCertificateEarned(status: UserCertificateStatus): boolean {
  const s = normalizeStatus(String(status));
  return s === 'ISSUED' || s === 'EARNED' || s === 'COMPLETED' || s === 'ACTIVE';
}

function readGrade(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Maps both nested (`data.certificate`) and flat UAT payloads:
 * `{ id, studentId, certificateType, status, issuedAt, grade }`
 */
function mapUserGradeCertificate(data: Record<string, unknown>): UserGradeCertificate {
  const certRaw =
    data.certificate && typeof data.certificate === 'object'
      ? (data.certificate as Record<string, unknown>)
      : data;

  const grade = readGrade(certRaw.grade ?? data.grade);
  const pdfUrl = readString(
    certRaw.pdf_url ??
      certRaw.pdfUrl ??
      data.pdf_url ??
      data.pdfUrl ??
      data.download_url ??
      data.downloadUrl,
  );

  const certificateId =
    readString(data.certificate_id ?? data.certificateId) ||
    readString(certRaw.id) ||
    readString(data.id);

  return {
    id: readString(data.id),
    studentId: readString(data.student_id ?? data.studentId),
    certificateId,
    status: normalizeStatus(readString(data.status) || 'LOCKED'),
    issuedAt: readString(data.issued_at ?? data.issuedAt) || null,
    expiresAt: readString(data.expires_at ?? data.expiresAt) || null,
    certificate: {
      id: readString(certRaw.id) || certificateId,
      grade,
      certificateType:
        readString(certRaw.certificate_type ?? certRaw.certificateType ?? data.certificateType) ||
        'GRADE',
      certificateTitle:
        readString(certRaw.certificate_title ?? certRaw.certificateTitle) ||
        (grade != null
          ? `Edinnoverse Grade ${grade} Completion Certificate`
          : 'Edinnoverse Grade Completion Certificate'),
      pdfUrl,
      status: readString(certRaw.status ?? data.status) || 'ACTIVE',
    },
  };
}

/**
 * GET /lms/certificates/user?userId=&certificateType=GRADE
 * Status only (LOCKED / UNLOCKED / EARNED). Does not return the PDF file.
 */
export async function fetchUserGradeCertificate(
  userId: string,
  accessToken?: string,
): Promise<UserGradeCertificate | null> {
  const id = userId.trim();
  if (!id) return null;

  const params = new URLSearchParams({
    userId: id,
    certificateType: 'GRADE',
  });
  const url = `${getApiBaseUrl()}/lms/certificates/user?${params.toString()}`;

  return sharedInflightRequest(`lms-cert-grade:${id}`, async () => {
    const payload = await fetchJsonWithAuth<UserCertificateApiResponse>(
      url,
      { method: 'GET' },
      accessToken,
    );

    if (!payload?.data || typeof payload.data !== 'object') {
      return null;
    }

    return mapUserGradeCertificate(payload.data);
  });
}

/**
 * GET /lms/certificates/download?userId=&certificateType=GRADE
 * Generates / returns the certificate PDF (Accept: application/pdf).
 * Caller must revoke the returned object URL when done.
 */
export async function downloadGradeCertificatePdf(
  userId: string,
  accessToken?: string,
): Promise<string> {
  const id = userId.trim();
  if (!id) {
    throw new Error('User id is required to download the certificate.');
  }

  const params = new URLSearchParams({
    userId: id,
    certificateType: 'GRADE',
  });
  const url = `${getApiBaseUrl()}/lms/certificates/download?${params.toString()}`;

  const response = await fetchWithAuth(
    url,
    {
      method: 'GET',
      headers: {
        Accept: 'application/pdf',
      },
    },
    accessToken,
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message =
      (errorData as { message?: string }).message ||
      `Certificate download failed: ${response.status}`;
    throw new Error(message);
  }

  const blob = await response.blob();
  if (!blob || blob.size === 0) {
    throw new Error('Certificate download returned an empty file.');
  }

  const type = blob.type || 'application/pdf';
  const pdfBlob = type.includes('pdf') ? blob : new Blob([blob], { type: 'application/pdf' });
  return URL.createObjectURL(pdfBlob);
}

