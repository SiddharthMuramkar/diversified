import { handleAuth } from '@workos-inc/authkit-nextjs';
import type { NextRequest } from 'next/server';
import { hasAuthConfiguration } from '@/lib/auth-config';

const callback = handleAuth({ returnPathname: '/' });

export async function GET(request: NextRequest) {
  if (!hasAuthConfiguration()) return new Response('Sign-in is currently unavailable.', { status: 503 });
  return callback(request);
}
