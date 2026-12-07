import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BRAND_MARK } from '@/lib/brand-mark';

// Generated images cannot read CSS custom properties or the bundled woff2 fonts.
// These restate the dark-theme workbench tokens from globals.css (test/tokens.test.ts
// fails when they drift), and assets/fonts holds static Geist Mono cuts made
// from @fontsource/geist-mono.
export const ink = {
  bg: '#050e17',
  surface: '#081522',
  panel: '#0c1926',
  line: '#273745',
  lineStrong: '#526a7d',
  text: '#c9dbe6',
  muted: '#8da3b6',
  accent: '#93d6e3',
};

// The image routes are prerendered at build time, so each cut is read then.
async function monoCut(file: string, weight: 400 | 600) {
  const data = await readFile(join(process.cwd(), 'assets/fonts', file));
  return { name: 'Geist Mono', data, weight, style: 'normal' as const };
}

export function monoFonts() {
  return Promise.all([
    monoCut('geist-mono-latin-600.woff', 600),
    monoCut('geist-mono-latin-400.woff', 400),
  ]);
}

type TileShape = 'rounded' | 'square';

export function BarsTile({ size, shape }: { size: number; shape: TileShape }) {
  const {
    grid,
    tile,
    tileBorder,
    tileCorner,
    baselineColor,
    baselineY,
    baselineX1,
    baselineX2,
    barColor,
    highlightBarColor,
    highlightFrameColor,
    barWidth,
    barBottom,
    barOrigins,
    barCorner,
    highlightIndex,
    highlightPad,
  } = BRAND_MARK;
  const unit = size / grid;
  const highlightOrigin = barOrigins[highlightIndex];

  return (
    <div
      style={{
        width: size,
        height: size,
        display: 'flex',
        position: 'relative',
        background: tile,
        border: shape === 'rounded' ? `${Math.max(1, 1.5 * unit)}px solid ${tileBorder}` : 'none',
        borderRadius: shape === 'rounded' ? tileCorner * unit : 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: (highlightOrigin.x - highlightPad) * unit,
          top: (highlightOrigin.y - highlightPad) * unit,
          width: (barWidth + highlightPad * 2) * unit,
          height: (barBottom - highlightOrigin.y + highlightPad * 1.6) * unit,
          background: 'rgba(147, 214, 227, 0.14)',
          border: `${Math.max(1, 1 * unit)}px solid ${highlightFrameColor}`,
          borderRadius: (barCorner + 1) * unit,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: baselineX1 * unit,
          top: (baselineY - 0.6) * unit,
          width: (baselineX2 - baselineX1) * unit,
          height: Math.max(1, 1.25 * unit),
          background: baselineColor,
          borderRadius: unit,
        }}
      />
      {barOrigins.map(({ x, y }, index) => (
        <div
          key={x}
          style={{
            position: 'absolute',
            left: x * unit,
            top: y * unit,
            width: barWidth * unit,
            height: (barBottom - y) * unit,
            background: index === highlightIndex ? highlightBarColor : barColor,
            borderTopLeftRadius: barCorner * unit,
            borderTopRightRadius: barCorner * unit,
          }}
        />
      ))}
    </div>
  );
}

export function barsMark(size: number, shape: TileShape) {
  return new ImageResponse(<BarsTile size={size} shape={shape} />, { width: size, height: size });
}
