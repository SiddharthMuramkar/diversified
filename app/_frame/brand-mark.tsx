import { BRAND_MARK } from '@/lib/brand-mark';

export default function BrandMark() {
  const { grid, tile, barColor, tileCorner, barWidth, barBottom, barOrigins, barCorner } = BRAND_MARK;

  return (
    <svg className="brand-mark" viewBox={`0 0 ${grid} ${grid}`} aria-hidden="true" focusable="false">
      <rect width={grid} height={grid} rx={tileCorner} fill={tile} />
      {barOrigins.map(({ x, y }) => {
        const right = x + barWidth;
        return (
          <path
            key={x}
            fill={barColor}
            d={`M ${x} ${barBottom} V ${y + barCorner} A ${barCorner} ${barCorner} 0 0 1 ${x + barCorner} ${y} H ${right - barCorner} A ${barCorner} ${barCorner} 0 0 1 ${right} ${y + barCorner} V ${barBottom} Z`}
          />
        );
      })}
    </svg>
  );
}
