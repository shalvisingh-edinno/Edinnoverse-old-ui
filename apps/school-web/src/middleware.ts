import { getAuthLoginUrl } from '@edinnoverse/config';
import { NextResponse, type NextRequest } from 'next/server';
import { ADMIN_LMS_PREVIEW_COOKIE, ADMIN_LMS_PREVIEW_PARAM } from '@/lib/admin-lms-preview';

// Public routes that don't require authentication
const PUBLIC_ROUTES = [
  '/auth/callback',
  '/login',
  '/register',
  '/forgot-password',
  '/verify-otp',
  '/reset-password',
  '/confirm-password',
  '/edi-quest',  // EdiQuest routes handle their own auth check
];

// Check if the current path is public
function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some(route => pathname.startsWith(route));
}

function isAdminLmsPreview(request: NextRequest): boolean {
  if (!request.nextUrl.pathname.startsWith('/lms')) return false;
  if (request.nextUrl.searchParams.get('preview') === ADMIN_LMS_PREVIEW_PARAM) return true;
  return request.cookies.get(ADMIN_LMS_PREVIEW_COOKIE)?.value === '1';
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('access_token')?.value;

  // Allow public routes to pass through
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  // School Admin → Student Preview Mode (no student session required)
  if (isAdminLmsPreview(request)) {
    const response = NextResponse.next();
    if (request.nextUrl.searchParams.get('preview') === ADMIN_LMS_PREVIEW_PARAM) {
      response.cookies.set(ADMIN_LMS_PREVIEW_COOKIE, '1', {
        path: '/',
        sameSite: 'lax',
        httpOnly: false,
      });
    }
    return response;
  }

  // If no token and trying to access protected route, redirect to auth
  if (!token) {
    const redirectUrl = new URL(getAuthLoginUrl());
    const redirectTarget = `${pathname}${request.nextUrl.search}`;
    redirectUrl.searchParams.set('redirect', redirectTarget);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

// Match all routes except static files, Next internals, API, and DIY / master-assessment CDN proxies.
// Simulation assets (models, transcoders, audio) must never redirect to login —
// a 307 to an HTML login page fails the loader instead of returning the asset.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api|models/|models-optimized/|cdn-models/|cdn-master-assessment/|cdn-master-assessments/|unity-builds/|basis/|draco/|sounds/|.*\\.svg|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.ico|.*\\.glb|.*\\.fbx|.*\\.gltf|.*\\.bin|.*\\.wasm|.*\\.unityweb|.*\\.mp3|.*\\.wav|.*\\.ogg).*)',
  ],
};
