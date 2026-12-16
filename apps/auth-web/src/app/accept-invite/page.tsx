'use client';

import { getUserApiUrl } from '@edinnoverse/config';
import { ConfirmPasswordScreen } from '@edinnoverse/ui';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

type InviteDetails = {
  email: string;
  name: string;
  schoolName: string;
  roleName: string;
};

type AcceptData = {
  user?: { id?: string; email?: string; name?: string; role?: string };
  tokens?: { access_token?: string; refresh_token?: string };
  role?:
    | string
    | {
        id?: string;
        name?: string;
        slug?: string;
        permission?: unknown[];
      };
  role_assignments?: Array<{ id?: string; name?: string; slug?: string }>;
  redirect_url?: string;
};

function encodeSession(payload: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function messageFrom(body: unknown, fallback: string): string {
  if (!body || typeof body !== 'object') return fallback;
  const message = (body as { message?: unknown }).message;
  if (Array.isArray(message)) return String(message[0] ?? fallback);
  if (typeof message === 'string' && message.trim()) return message;
  return fallback;
}

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const inviteToken = searchParams.get('invite_token') ?? '';

  const [details, setDetails] = useState<InviteDetails | null>(null);
  const [blocked, setBlocked] = useState('');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!email || !inviteToken) {
      setBlocked('Invitation is invalid or already used.');
      setChecking(false);
      return;
    }

    const params = new URLSearchParams({ invite_token: inviteToken, email });
    void fetch(`${getUserApiUrl('/auth/invite')}?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as {
          success?: boolean;
          message?: unknown;
          data?: {
            email?: string;
            name?: string;
            school?: { name?: string };
            role?: { name?: string } | string;
          };
        } | null;
        if (!res.ok || !body?.success || !body.data) {
          setBlocked(messageFrom(body, 'Invitation is invalid or already used.'));
          return;
        }
        const role = body.data.role;
        setDetails({
          email: body.data.email || email,
          name: body.data.name || '',
          schoolName: body.data.school?.name || '',
          roleName: typeof role === 'object' && role ? role.name || '' : '',
        });
      })
      .catch(() => setBlocked('Invitation is invalid or already used.'))
      .finally(() => setChecking(false));
  }, [email, inviteToken]);

  async function onSave(password: string, confirm: string) {
    const res = await fetch(getUserApiUrl('/auth/invite/accept'), {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        invite_token: inviteToken,
        new_password: password,
        confirm_password: confirm,
      }),
    });
    const body = (await res.json().catch(() => null)) as {
      success?: boolean;
      message?: unknown;
      data?: AcceptData;
    } | null;
    const accessToken = body?.data?.tokens?.access_token;
    if (!res.ok || !body?.success || !accessToken) {
      throw new Error(messageFrom(body, 'Could not activate this account.'));
    }

    const data = body.data;
    const redirect = data?.redirect_url || 'https://admin.edinnoverse.com/school-admin';
    const destination = new URL('/auth/callback', new URL(redirect).origin);
    destination.searchParams.set('token', accessToken);
    if (data?.tokens?.refresh_token) {
      destination.searchParams.set('refresh_token', data.tokens.refresh_token);
    }
    destination.searchParams.set(
      'session',
      encodeSession({
        user: data?.user,
        role: typeof data?.role === 'object' && data.role ? data.role : undefined,
        role_assignments: data?.role_assignments,
      }),
    );
    window.setTimeout(() => {
      window.location.href = destination.toString();
    }, 800);
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Checking invitation…
      </div>
    );
  }

  if (blocked || !details) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <p className="max-w-md text-center text-sm font-semibold text-amber-700">{blocked}</p>
      </div>
    );
  }

  return (
    <ConfirmPasswordScreen
      mode="invite"
      email={details.email}
      inviteSummary={[details.name, details.schoolName, details.roleName].filter(Boolean).join(' · ')}
      onInviteSubmit={onSave}
    />
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
          Loading…
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
