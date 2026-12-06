import { hdfcBank } from './hdfc-bank';
import { hindustanUnilever } from './hindustan-unilever';
import { ongc } from './ongc';
import { sunPharma } from './sun-pharma';
import { swiggy } from './swiggy';
import { tataSteel } from './tata-steel';
import { trent } from './trent';
import type { CastCompany } from './types';

export { indianCorporateTaxBenchmark } from './tax-benchmark';
export type { CastCompany, CastFigure, CastSource, FinancialYear } from './types';

export const cast: readonly CastCompany[] = [
  swiggy, trent, hindustanUnilever, tataSteel, hdfcBank, ongc, sunPharma,
];
