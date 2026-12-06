export type WaterfallStep = {
  readonly label: string;
  readonly value: number;
  readonly kind: 'total' | 'change';
};

/** Totals begin at zero. Each change begins where the previous bar ended. */
export function waterfallCoordinates(steps: readonly WaterfallStep[]) {
  let end = 0;
  let min = 0;
  let max = 0;
  const bars = steps.map(({ value, kind }) => {
    const start = kind === 'total' ? 0 : end;
    end = start + value;
    min = Math.min(min, end);
    max = Math.max(max, end);
    return { start, end };
  });
  const extent = max - min || 1;
  const position = (value: number) => 100 * (value - min) / extent;
  return {
    zero: position(0),
    bars: bars.map(({ start, end }) => ({ start: position(start), end: position(end) })),
  };
}
