import { ongc } from './ongc';
import { sunPharma } from './sun-pharma';
import { tataSteel } from './tata-steel';
import type { CastSource, FinancialYear } from './types';

type TaxBenchmarkSource = CastSource & {
  readonly page: number;
  readonly note: string;
};

/** Historical comparison, not a universal statutory liability for each company. */
export const indianCorporateTaxBenchmark = {
  financialYear: '2025–26',
  rate: 0.25168,
  label: 'FY 2025–26 Indian concessional corporate-tax benchmark (eligible domestic companies)',
  sources: [
    {
      ...tataSteel.report,
      page: 464,
      note: 'Tata Steel Note 12: Section 115BAA gives electing eligible domestic companies a 25.168% rate (22% plus surcharge and cess); rates vary by jurisdiction.',
    },
    {
      ...ongc.report,
      page: 571,
      note: 'ONGC Note 46.1: 25.168% reconciliation benchmark in both FY 2025–26 and FY 2024–25.',
    },
  ],
  corroboratingSources: [
    {
      ...sunPharma.report,
      page: 310,
      note: 'Sun Pharma Note 63 confirms the 25.168% regime rate, but the parent and one domestic subsidiary chose the regime starting FY 2026–27, not FY 2025–26.',
    },
  ],
} as const satisfies {
  readonly financialYear: FinancialYear;
  readonly rate: number;
  readonly label: string;
  readonly sources: readonly TaxBenchmarkSource[];
  readonly corroboratingSources: readonly TaxBenchmarkSource[];
};
