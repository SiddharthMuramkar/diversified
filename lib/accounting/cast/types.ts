export type FinancialYear = `${number}–${number}`;

export interface CastSource {
  readonly url: string;
  readonly fetchedOn: string;
}

export interface CastFigure {
  readonly crore: number;
  /** Report precision retained where a calculation needs more than whole crore. */
  readonly exactCrore?: number;
  /** One-based PDF page. The company report is the default source. */
  readonly page: number;
  readonly additionalPages?: readonly number[];
  readonly source?: CastSource;
  readonly supportingSource?: CastSource & { readonly locator: string };
  readonly calculation?: string;
}

interface CompanyIncome {
  readonly sales: CastFigure;
  readonly costOfSales: CastFigure;
  readonly grossProfit: CastFigure;
  readonly otherOperatingCosts: CastFigure;
  readonly operatingProfit: CastFigure;
  readonly otherIncome: CastFigure;
  readonly interest: CastFigure;
  /** Signed movement from separately reported profit or loss items. */
  readonly otherProfitAdjustments?: CastFigure;
  readonly tax: CastFigure;
  readonly netProfit: CastFigure;
}

interface BankIncome {
  readonly interestEarned: CastFigure;
  readonly interestPaid: CastFigure;
  readonly netInterestIncome: CastFigure;
  readonly otherIncome: CastFigure;
  readonly operatingExpenses: CastFigure;
  readonly provisions: CastFigure;
  readonly tax: CastFigure;
  readonly netProfit: CastFigure;
  readonly minorityInterest: CastFigure;
  readonly profitAttributableToGroup: CastFigure;
}

interface BalanceTotals {
  readonly cash: CastFigure;
  readonly otherAssets: CastFigure;
  readonly totalAssets: CastFigure;
  readonly borrowings: CastFigure;
  readonly otherLiabilities: CastFigure;
  readonly equity: CastFigure;
  readonly totalLiabilitiesAndEquity: CastFigure;
}

interface CompanyBalance extends BalanceTotals {
  readonly receivables: CastFigure;
  readonly inventory: CastFigure;
  readonly propertyPlantEquipment: CastFigure;
  readonly goodwill: CastFigure;
  readonly currentAssets: CastFigure;
  readonly payables: CastFigure;
  readonly leaseDebt: CastFigure;
  /** The current portion of other liabilities, included in otherLiabilities. */
  readonly otherCurrentLiabilities: CastFigure;
  readonly currentLiabilities: CastFigure;
}

interface BankBalance extends BalanceTotals {
  readonly investments: CastFigure;
  readonly loans: CastFigure;
  readonly fixedAssets: CastFigure;
  readonly deposits: CastFigure;
  readonly policyholdersFunds: CastFigure;
}

interface CashFlow {
  readonly operating: CastFigure;
  readonly investing: CastFigure;
  readonly financing: CastFigure;
  /** Reported FX or other cash changes outside the three activity totals. */
  readonly otherMovements?: CastFigure;
  readonly openingCash: CastFigure;
  readonly closingCash: CastFigure;
}

interface CastExtras {
  /** Report-matched tax expense and accounting profit on the same consolidated scope. */
  readonly effectiveTax: {
    readonly profitBeforeTax: CastFigure;
    readonly taxExpense: CastFigure;
    readonly scope: string;
  };
  /** Signed lines as grouped in the consolidated cash flow statement. */
  readonly workingCapitalAdjustments?: {
    readonly inventory: CastFigure;
    readonly receivablesAndOtherCurrentAssets: CastFigure;
    readonly payablesAndOtherCurrentLiabilities: CastFigure;
  };
  /** Services earned over time and year-end obligations for advances received. */
  readonly serviceRevenueTiming?: {
    readonly recognisedOverTime: CastFigure;
    readonly contractLiabilities: CastFigure;
  };
  /** Cost model disclosures for the same asset category at year-end. */
  readonly assetBookValues?: {
    readonly label: string;
    readonly grossCost: CastFigure;
    readonly accumulatedCharge: CastFigure;
    readonly chargeLabel: string;
    readonly carryingAmount: CastFigure;
    readonly fairValue?: CastFigure;
  };
  readonly depreciation?: CastFigure;
  /** Operating-profit scope when the general depreciation figure differs. May include depletion. */
  readonly operatingDepreciationAndAmortisation?: CastFigure;
  readonly shareBasedPay?: CastFigure;
  readonly equityRaised?: CastFigure;
  readonly researchSpending?: CastFigure;
  readonly dividendsPaid?: CastFigure;
  readonly buybacks?: CastFigure;
  readonly capitalExpenditure?: CastFigure;
  readonly longTermBorrowingProceeds?: CastFigure;
  readonly longTermBorrowingRepayments?: CastFigure;
  /** Signed net cash from short-term borrowings. */
  readonly shortTermBorrowingNetCash?: CastFigure;
  readonly leasePrincipalPaid?: CastFigure;
  readonly interestPaid?: {
    readonly figure: CastFigure;
    readonly activity: 'operating' | 'investing' | 'financing';
  };
  /** Net profit on the same continuing scope as sales where operations were discontinued. */
  readonly continuingNetProfit?: CastFigure;
  readonly adjustedProfit?: {
    readonly figure: CastFigure;
    readonly label: string;
  };
  readonly marketValue?: CastFigure;
  /** Borrowings excluding lease liabilities and future interest. */
  readonly borrowingMaturities?: {
    readonly periods: readonly { readonly label: string; readonly principal: CastFigure }[];
    readonly capitalisedTransactionCosts: CastFigure;
  };
  /** Only revenue R&D excluding depreciation; excludes amounts already invested as assets. */
  readonly expensedResearchHistory?: readonly {
    readonly financialYear: FinancialYear;
    readonly figure: CastFigure;
  }[];
  readonly researchHistory?: readonly {
    readonly financialYear: FinancialYear;
    readonly figure: CastFigure;
  }[];
}

interface CastCompanyBase {
  readonly id: string;
  readonly name: string;
  readonly financialYear: FinancialYear;
  readonly report: CastSource;
  readonly roleEvidence: readonly {
    readonly page: number;
    readonly detail: string;
  }[];
  readonly cashFlow: CashFlow;
  readonly extras: CastExtras;
}

/** Consolidated statements, simplified to whole ₹ crore. Expenses are positive. */
export type CastCompany = CastCompanyBase & (
  | {
      readonly kind: 'company';
      readonly role: 'young' | 'growing' | 'mature' | 'ageing' | 'commodity-producer' | 'drug-maker';
      readonly income: CompanyIncome;
      readonly balance: { readonly opening: CompanyBalance; readonly closing: CompanyBalance };
    }
  | {
      readonly kind: 'bank';
      readonly role: 'bank';
      readonly income: BankIncome;
      readonly balance: { readonly opening: BankBalance; readonly closing: BankBalance };
    }
);
