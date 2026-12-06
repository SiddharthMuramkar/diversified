import { ImageResponse } from 'next/og';
import { BRAND_NAME, BRAND_TAGLINE, BRAND_TAGLINE_SENTENCES } from '@/lib/brand';
import { BarsTile, ink, serifFonts } from './brand-image';

export const alt = `${BRAND_NAME}. ${BRAND_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: ink.bg,
          fontFamily: 'Newsreader',
        }}
      >
        <BarsTile size={120} shape="rounded" />
        <div style={{ marginTop: 40, color: ink.text, fontSize: 136, fontWeight: 600, lineHeight: 1, letterSpacing: '-0.01em' }}>{BRAND_NAME}</div>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            marginTop: 44,
            color: ink.muted,
            fontSize: 46,
            fontWeight: 400,
            lineHeight: 1.3,
          }}
        >
          {/* One sentence per line, so the tagline survives a square crop. */}
          {BRAND_TAGLINE_SENTENCES.map((line) => <div key={line}>{line}</div>)}
        </div>
      </div>
    ),
    { ...size, fonts: await serifFonts() },
  );
}
