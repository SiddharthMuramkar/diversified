import { BRAND_MARK } from '@/lib/brand-mark';

export default function BrandMark() {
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

  const highlightOrigin = barOrigins[highlightIndex];

  return (
    <svg className="brand-mark" viewBox={`0 0 ${grid} ${grid}`} aria-hidden="true" focusable="false">
      <rect
        x={0.75}
        y={0.75}
        width={grid - 1.5}
        height={grid - 1.5}
        rx={tileCorner}
        fill={tile}
        stroke={tileBorder}
        strokeWidth={1.5}
      />
      <rect
        x={highlightOrigin.x - highlightPad}
        y={highlightOrigin.y - highlightPad}
        width={barWidth + highlightPad * 2}
        height={barBottom - highlightOrigin.y + highlightPad * 1.6}
        rx={barCorner + 1}
        fill={barColor}
        fillOpacity={0.14}
        stroke={highlightFrameColor}
        strokeWidth={1}
      />
      <line
        x1={baselineX1}
        y1={baselineY}
        x2={baselineX2}
        y2={baselineY}
        stroke={baselineColor}
        strokeWidth={1.25}
        strokeLinecap="round"
      />
      {barOrigins.map(({ x, y }, index) => {
        const right = x + barWidth;
        const fill = index === highlightIndex ? highlightBarColor : barColor;
        return (
          <path
            key={x}
            fill={fill}
            d={`M ${x} ${barBottom} V ${y + barCorner} A ${barCorner} ${barCorner} 0 0 1 ${x + barCorner} ${y} H ${right - barCorner} A ${barCorner} ${barCorner} 0 0 1 ${right} ${y + barCorner} V ${barBottom} Z`}
          />
        );
      })}
    </svg>
  );
}
