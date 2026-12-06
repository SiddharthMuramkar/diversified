import { authkitProxy } from '@workos-inc/authkit-nextjs';
import { type NextFetchEvent, type NextRequest, NextResponse } from 'next/server';
import { hasAuthConfiguration } from '@/lib/auth-config';

const workos = authkitProxy();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  return hasAuthConfiguration() ? workos(request, event) : NextResponse.next();
}

// The site frame shows sign in, sign up or sign out on every page, so the
// proxy runs on every page. The first pattern is "every path except": the API
// and auth routes, Next's own static and image paths, the generated icon and
// share-image routes, and anything with a file extension. The two API
// patterns after it are the routes that read the session themselves.
export const config = {
  matcher: [
    '/((?!api(?:/|$)|auth(?:/|$)|_next/static|_next/image|(?:icon|apple-icon|opengraph-image)(?:/|$)|.*\\..*).*)',
    '/api/progress/:path*',
    '/api/tutor',
  ],
};
