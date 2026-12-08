import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/geist-mono';
import '@fontsource-variable/geist-mono/wght-italic.css';
import './globals.css';
import './widget-pane-motion.css';
import AuthProvider from './_auth/auth-provider';
import SiteHeader from './_frame/site-header';
import SkipLink from './_frame/skip-link';
import { publicAuthConfig } from '@/lib/auth/config';
import { AUTH_HINT_SCRIPT } from '@/lib/auth/hint';
import { BRAND_NAME, BRAND_TAGLINE } from '@/lib/brand';
import { THEME_RESTORE_SCRIPT } from '@/lib/theme';

export const metadata: Metadata = {
  metadataBase: new URL('https://learn.value-it.xyz'),
  title: { template: `%s · ${BRAND_NAME}`, default: BRAND_NAME },
  description: BRAND_TAGLINE,
  applicationName: BRAND_NAME,
  openGraph: { siteName: BRAND_NAME, type: 'website', locale: 'en_IN' },
};

// The site frame: every page, and the not-found page, renders inside it.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: in-page links glide (see "Motion on this page" in
    // globals.css), and this keeps Next.js moving between pages instantly.
    <html lang="en-IN" data-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="dark light" />
        <script dangerouslySetInnerHTML={{ __html: THEME_RESTORE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: AUTH_HINT_SCRIPT }} />
      </head>
      <body>
        {/* Only the origin and provider list reach the browser. */}
        <AuthProvider config={publicAuthConfig()}>
          <SkipLink />
          <SiteHeader />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
