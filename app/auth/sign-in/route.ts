import { getSignInUrl, getSignUpUrl } from '@workos-inc/authkit-nextjs';
import { type NextRequest, NextResponse } from 'next/server';
import { hasAuthConfiguration } from '@/lib/auth-config';
import { returnPathFrom } from '@/lib/return-path';

export async function GET(request: NextRequest) {
  if (!hasAuthConfiguration()) return new Response('Sign-in is currently unavailable.', { status: 503 });
  const shouldSignUp = request.nextUrl.searchParams.get('mode') === 'signup';
  // Signing in returns the visitor to the page they started from. The path
  // comes from the link they followed, so it is checked first: anything but a
  // plain path on this site becomes the home page.
  const returnTo = returnPathFrom(request.nextUrl.searchParams);
  const url = shouldSignUp ? await getSignUpUrl({ returnTo }) : await getSignInUrl({ returnTo });
  return NextResponse.redirect(url);
}
