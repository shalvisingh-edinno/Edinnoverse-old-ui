import { getAuthLoginUrl } from '@edinnoverse/config';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_ROUTES = [
  '/auth/callback',
  '/login',
  '/register',
  '/forgot-password',
  '/verify-otp',
  '/reset-password',
  '/confirm-password',
  '/school-admin/gate',
];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('access_token')?.value;
  const preview = request.cookies.get('school_admin_preview')?.value;

  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) {
    return NextResponse.redirect(new URL('/school-admin', request.url));
  }

  // School Admin: a real login cookie, or an explicit preview session from the gate.
  // A logged-out browser (including incognito) goes to the login page.
  if (pathname.startsWith('/school-admin')) {
    if (token || preview === '1') {
      return NextResponse.next();
    }
    const redirectUrl = new URL(getAuthLoginUrl());
    redirectUrl.searchParams.set('redirect', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(redirectUrl);
  }

  if (!token) {
    const redirectUrl = new URL(getAuthLoginUrl());
    redirectUrl.searchParams.set('redirect', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api|.*\\.svg|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.ico).*)',
  ],
};
