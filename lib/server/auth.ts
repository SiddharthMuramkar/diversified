import { withAuth } from '@workos-inc/authkit-nextjs';
import { unstable_rethrow } from 'next/navigation';
import { hasAuthConfiguration } from '@/lib/auth-config';

export function isLocalLesson() {
  return process.env.NODE_ENV === 'development' && !hasAuthConfiguration();
}

export async function getViewer() {
  if (!hasAuthConfiguration()) return null;
  const { user } = await withAuth();
  if (!user) return null;
  return { id: user.id };
}

// The viewer for the site frame, which wraps every page.
//
// The frame also wraps the not-found page, and that page is shown for
// addresses the auth proxy skips on purpose, such as a missing file or an
// unknown path under /api. AuthKit throws when asked for the session there,
// which would turn a 404 into a 500. The frame shows those visitors the
// signed-out bar instead. Pages and API routes that act on the session keep
// calling getViewer(), which still fails loudly off the proxy.
export async function getFrameViewer() {
  try {
    return await getViewer();
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof Error && error.message.includes('AuthKit middleware'))) {
      console.error('The site frame could not read the session and is showing the signed-out bar.', error);
    }
    return null;
  }
}
