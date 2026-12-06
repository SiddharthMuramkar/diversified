import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/geist';
import '@fontsource-variable/newsreader/standard.css';
import './globals.css';
import SiteHeader from './_frame/site-header';
import SkipLink from './_frame/skip-link';
import { BRAND_NAME, BRAND_TAGLINE } from '@/lib/brand';
import { THEME_RESTORE_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  title: { template: `%s · ${BRAND_NAME}`, default: BRAND_NAME },
  description: BRAND_TAGLINE,
  applicationName: BRAND_NAME,
  openGraph: { siteName: BRAND_NAME, type: 'website', locale: 'en_IN' },
};

// The frame shows whether the visitor is signed in, so it is rendered for each
// request. Without this, a build made before the auth settings exist would
// freeze every page's bar as signed out.
export const dynamic = 'force-dynamic';

// The site frame: every page, and the not-found page, renders inside it.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: in-page links glide (see "Motion on this page" in
    // globals.css), and this keeps Next.js moving between pages instantly.
    <html lang="en-IN" data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME_RESTORE_SCRIPT }} /></head>
      <body>
        <SkipLink />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
