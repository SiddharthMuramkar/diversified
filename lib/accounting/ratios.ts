export type RatioFormat = 'percent' | 'multiple';

export type RatioOperands = Readonly<{
  numerator: number;
  denominator: number;
}>;

export type RatioLabels = Readonly<{
  numerator: string;
  denominator: string;
  result: string;
}>;

export type RatioSource = Readonly<{
  url: string;
  pages: readonly number[];
}>;

export type RatioComparisonRow = RatioOperands & Readonly<{
  name: string;
  source?: RatioSource;
  note?: string;
}>;

const percent = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 2 });
const decimal = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function ratioValue(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(denominator) || denominator <= 0) return null;
  const quotient = numerator / denominator;
  return Number.isFinite(quotient) ? quotient : null;
}

export function formatRatio(value: number | null, format: RatioFormat): string {
  if (value === null) return 'Unavailable';
  const result = format === 'percent' ? percent.format(value) : `${decimal.format(value)}×`;
  return result.replace('-', '−');
}
