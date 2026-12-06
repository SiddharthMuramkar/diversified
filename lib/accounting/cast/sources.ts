import type { CastSource } from './types';

// The exchange was closed on 31 March, so 30 March is the FY-end close.
export const nseYearEndPrice = {
  url: 'https://archives.nseindia.com/content/cm/BhavCopy_NSE_CM_0_0_0_20260330_F_0000.csv.zip',
  fetchedOn: '2026-12-04',
} satisfies CastSource;
