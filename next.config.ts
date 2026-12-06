import type { NextConfig } from 'next';
import { TOPICS_HREF, lessonHref } from './lib/site-nav';

const config: NextConfig = {
  async redirects() {
    return [
      {
        source: lessonHref({ topicSlug: 'numbers-and-stats', slug: 'compound-growth' }),
        destination: lessonHref({ topicSlug: 'basics-of-finance', slug: 'compound-growth' }),
        permanent: true,
      },
      {
        source: lessonHref({ topicSlug: 'basics-of-finance', slug: 'profit-and-cash' }),
        destination: lessonHref({ topicSlug: 'numbers-and-stats', slug: 'profit-and-cash' }),
        permanent: true,
      },
      { source: '/classes/:path*', destination: `${TOPICS_HREF}/:path*`, permanent: true },
    ];
  },
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
