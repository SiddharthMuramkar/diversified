import { ImageResponse } from 'next/og';
import { BRAND_NAME, BRAND_TAGLINE, BRAND_TAGLINE_SENTENCES } from '@/lib/brand';
import { BarsTile, ink, monoFonts } from './brand-image';

export const alt = `${BRAND_NAME}. ${BRAND_TAGLINE}`;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const [firstSentence, secondSentence] = BRAND_TAGLINE_SENTENCES;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: ink.bg,
          fontFamily: 'Geist Mono',
          padding: 48,
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            background: ink.surface,
            border: `2px solid ${ink.line}`,
            borderRadius: 16,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: 54,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 28px',
              background: ink.panel,
              borderBottom: `2px solid ${ink.line}`,
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: ink.muted,
            }}
          >
            <span>{`${BRAND_NAME} · Financial workbench`}</span>
            <span style={{ color: ink.accent }}>Tutor + Widgets</span>
          </div>

          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              padding: '44px 56px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 32 }}>
              <BarsTile size={112} shape="rounded" />
              <div
                style={{
                  color: ink.text,
                  fontSize: 96,
                  fontWeight: 600,
                  lineHeight: 1,
                  letterSpacing: '-0.025em',
                }}
              >
                {BRAND_NAME}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                marginTop: 40,
                paddingTop: 32,
                borderTop: `1px solid ${ink.line}`,
                fontSize: 38,
                lineHeight: 1.38,
              }}
            >
              {firstSentence && <div style={{ color: ink.muted, fontWeight: 400 }}>{firstSentence}</div>}
              {secondSentence && <div style={{ color: ink.accent, fontWeight: 600 }}>{secondSentence}</div>}
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await monoFonts() },
  );
}
