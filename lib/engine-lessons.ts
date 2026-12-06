import { companyAssetsLesson } from './accounting/company-assets';
import { companyLiabilities } from './accounting/company-liabilities';
import { companyAccountsLesson } from './accounting/company-accounts';
import { carryingDebtLesson } from './accounting/carrying-debt';
import { marginsLesson } from './accounting/margins';
import { profitAndCashLesson } from './accounting/profit-and-cash';
import { returnOnCapitalLesson } from './accounting/return-on-capital';
import { readingProfitLesson } from './accounting/reading-profit';
import { whenASaleCountsLesson } from './accounting/when-a-sale-counts';
import { whereCashGoesLesson } from './accounting/where-cash-goes';
import { misleadingNumbersLesson } from './accounting/misleading-numbers';
import type { LessonDefinition } from './lesson-engine';

export const engineLessons: readonly LessonDefinition[] = [companyAccountsLesson, whenASaleCountsLesson, readingProfitLesson, companyAssetsLesson, companyLiabilities, profitAndCashLesson, whereCashGoesLesson, marginsLesson, returnOnCapitalLesson, carryingDebtLesson, misleadingNumbersLesson];

export function findEngineLesson(lessonId: string) {
  return engineLessons.find(({ id }) => id === lessonId);
}
