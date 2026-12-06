import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { BRAND_MARK } from '@/lib/brand-mark';

// Generated images cannot read CSS custom properties or the bundled woff2 fonts.
// These restate the dark-theme tokens from globals.css (test/tokens.test.ts
// fails when they drift), and assets/fonts holds static Newsreader cuts made
// from the bundled variable font.
export const ink = { bg: '#05101c', text: '#edf1f6', muted: '#9cabbc' };

// The image routes are prerendered at build time, so each cut is read then.
async function serifCut(file: string, weight: 400 | 600) {
  const data = await readFile(join(process.cwd(), 'assets/fonts', file));
  return { name: 'Newsreader', data, weight, style: 'normal' as const };
}

export function serifFonts() {
  return Promise.all([
    serifCut('newsreader-wght600-opsz72.ttf', 600),
    serifCut('newsreader-wght400-opsz44.ttf', 400),
  ]);
}

type TileShape = 'rounded' | 'square';

export function BarsTile({ size, shape }: { size: number; shape: TileShape }) {
  const { grid, tile, barColor, tileCorner, barWidth, barBottom, barOrigins, barCorner } = BRAND_MARK;
  const unit = size / grid;

  return (
    <div
      style={{
        width: size,
        height: size,
        display: 'flex',
        position: 'relative',
        background: tile,
        borderRadius: shape === 'rounded' ? tileCorner * unit : 0,
      }}
    >
      {barOrigins.map(({ x, y }) => (
        <div
          key={x}
          style={{
            position: 'absolute',
            left: x * unit,
            top: y * unit,
            width: barWidth * unit,
            height: (barBottom - y) * unit,
            background: barColor,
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
