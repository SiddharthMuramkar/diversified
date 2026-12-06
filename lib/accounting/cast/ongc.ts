import { nseYearEndPrice } from './sources';
import type { CastCompany } from "./types";

export const ongc = {
  "id": "ongc",
  "name": "Oil and Natural Gas Corporation",
  "role": "commodity-producer",
  "kind": "company",
  "financialYear": "2025–26",
  "report": {
    "url": "https://ongcindia.com/documents/77751/2660534/ONGC-AnnualReport_07082026.pdf",
    "fetchedOn": "2026-12-04"
  },
  "roleEvidence": [
    {
      "page": 9,
      "detail": "ONGC drilled 501 wells, including 100 exploratory wells, and discusses work to develop domestic crude oil and gas reserves."
    },
    {
      "page": 434,
      "detail": "Consolidated profit for the year rose from ₹383,286.10 million to ₹497,931.04 million."
    },
    {
      "page": 439,
      "detail": "Exploratory and development drilling used ₹127,089.07 million of cash."
    }
  ],
  "income": {
    "sales": {
      "crore": 662247,
      "page": 434
    },
    "costOfSales": {
      "crore": 402335,
      "page": 434,
      "additionalPages": [
        567
      ],
      "calculation": "Estimated direct costs in ₹ million: purchase of stock-in-trade 2,063,459.37 − inventory change 32,348.21 + Note 41 consumption of raw materials, stores and spares 1,992,234.69. Shared operating expenses stay in other operating costs."
    },
    "grossProfit": {
      "crore": 259913,
      "page": 434,
      "additionalPages": [
        567
      ],
      "calculation": "Estimated gross profit in ₹ million: revenue from operations 6,622,473.17 − estimated cost of sales 4,023,345.85."
    },
    "otherOperatingCosts": {
      "crore": 194184,
      "page": 434,
      "additionalPages": [
        567
      ],
      "calculation": "Total expenses ₹6,095,470.78 million − finance costs ₹130,288.53 million − estimated cost of sales ₹4,023,345.85 million."
    },
    "operatingProfit": {
      "crore": 65729,
      "page": 434,
      "calculation": "Revenue from operations ₹6,622,473.17 million − total expenses ₹6,095,470.78 million + finance costs ₹130,288.53 million. Excludes other income, exceptional items and shares of profit of associates and joint ventures."
    },
    "otherIncome": {
      "crore": 12357,
      "page": 434
    },
    "interest": {
      "crore": 13029,
      "page": 434,
      "calculation": "Reported finance costs."
    },
    "tax": {
      "crore": 17830,
      "page": 434
    },
    "netProfit": {
      "crore": 49793,
      "page": 434,
      "calculation": "Reported profit for the year, including non-controlling interests."
    },
    "otherProfitAdjustments": {
      "crore": 2566,
      "page": 434,
      "calculation": "Exceptional items expense ₹4,357.23 million, offset by shares of profit of associates ₹16,079.19 million and joint ventures ₹13,939.87 million."
    }
  },
  "balance": {
    "opening": {
      "cash": {
        "crore": 4564,
        "page": 432
      },
      "receivables": {
        "crore": 23622,
        "page": 432,
        "calculation": "Non-current trade receivables ₹23,792.29 million + current trade receivables ₹212,426.49 million."
      },
      "inventory": {
        "crore": 58956,
        "page": 432
      },
      "propertyPlantEquipment": {
        "crore": 291473,
        "page": 432,
        "calculation": "Tangible oil and gas assets ₹1,574,054.28 million + other property, plant and equipment ₹1,340,677.39 million."
      },
      "goodwill": {
        "crore": 12762,
        "page": 432
      },
      "otherAssets": {
        "crore": 367352,
        "page": 432,
        "calculation": "Total assets ₹7,587,288.76 million minus cash and cash equivalents, trade receivables, inventories, tangible property, plant and equipment excluding separately reported right-of-use assets, and goodwill."
      },
      "totalAssets": {
        "crore": 758729,
        "page": 432
      },
      "payables": {
        "crore": 38981,
        "page": 433,
        "calculation": "Trade payables to micro and small enterprises ₹13,803.96 million + to other entities ₹376,010.58 million."
      },
      "otherLiabilities": {
        "crore": 157695,
        "page": 433,
        "calculation": "Total liabilities ₹3,844,937.59 million minus trade payables, borrowings and lease liabilities. Includes other current and non-current liabilities."
      },
      "borrowings": {
        "crore": 153556,
        "page": 433,
        "calculation": "Non-current borrowings ₹984,741.25 million + current borrowings ₹550,817.79 million."
      },
      "leaseDebt": {
        "crore": 34261,
        "page": 433,
        "calculation": "Non-current lease liabilities ₹243,844.63 million + current lease liabilities ₹98,769.35 million."
      },
      "equity": {
        "crore": 374235,
        "page": 433,
        "calculation": "Total equity includes non-controlling interests."
      },
      "totalLiabilitiesAndEquity": {
        "crore": 758729,
        "page": 433
      },
      "currentAssets": {
        "crore": 134691,
        "page": 432
      },
      otherCurrentLiabilities: { crore: 62_904, page: 433, calculation: 'Total current liabilities less current borrowings, lease liabilities and trade payables, in ₹million: 1,668,446.18 − 550,817.79 − 98,769.35 − 389,814.54.' },
      "currentLiabilities": {
        "crore": 166845,
        "page": 433
      }
    },
    "closing": {
      "cash": {
        "crore": 1554,
        "page": 432
      },
      "receivables": {
        "crore": 24559,
        "page": 432,
        "calculation": "Non-current trade receivables ₹25,449.48 million + current trade receivables ₹220,144.68 million."
      },
      "inventory": {
        "crore": 64918,
        "page": 432
      },
      "propertyPlantEquipment": {
        "crore": 299277,
        "page": 432,
        "calculation": "Tangible oil and gas assets ₹1,530,047.40 million + other property, plant and equipment ₹1,462,721.12 million."
      },
      "goodwill": {
        "crore": 13822,
        "page": 432
      },
      "otherAssets": {
        "crore": 387774,
        "page": 432,
        "calculation": "Total assets ₹7,919,051.80 million minus cash and cash equivalents, trade receivables, inventories, tangible property, plant and equipment excluding separately reported right-of-use assets, and goodwill."
      },
      "totalAssets": {
        "crore": 791905,
        "page": 432
      },
      "payables": {
        "crore": 46933,
        "page": 433,
        "calculation": "Trade payables to micro and small enterprises ₹16,157.98 million + to other entities ₹453,172.83 million."
      },
      "otherLiabilities": {
        "crore": 160962,
        "page": 433,
        "calculation": "Total liabilities ₹3,822,119.10 million minus trade payables, borrowings and lease liabilities. Includes other current and non-current liabilities."
      },
      "borrowings": {
        "crore": 142055,
        "page": 433,
        "calculation": "Non-current borrowings ₹938,229.24 million + current borrowings ₹482,321.82 million."
      },
      "leaseDebt": {
        "crore": 32261,
        "page": 433,
        "calculation": "Non-current lease liabilities ₹225,813.06 million + current lease liabilities ₹96,800.79 million."
      },
      "equity": {
        "crore": 409693,
        "page": 433,
        "calculation": "Total equity includes non-controlling interests."
      },
      "totalLiabilitiesAndEquity": {
        "crore": 791905,
        "page": 433
      },
      "currentAssets": {
        "crore": 141732,
        "page": 432
      },
      otherCurrentLiabilities: { crore: 63_950, page: 433, calculation: 'Total current liabilities less current borrowings, lease liabilities and trade payables, in ₹million: 1,687,953.08 − 482,321.82 − 96,800.79 − 469,330.81.' },
      "currentLiabilities": {
        "crore": 168795,
        "page": 433
      }
    }
  },
  "cashFlow": {
    "operating": {
      "crore": 112719,
      "page": 439
    },
    "investing": {
      "crore": -57676,
      "page": 440
    },
    "financing": {
      "crore": -56331,
      "page": 440
    },
    "openingCash": {
      "crore": -2288,
      "page": 440,
      "calculation": "Cash and cash equivalents ₹45,635.06 million less overdrafts and cash credit ₹68,519.19 million."
    },
    "closingCash": {
      "crore": -3319,
      "page": 440,
      "calculation": "Cash and cash equivalents ₹15,543.91 million less overdrafts and cash credit ₹48,735.18 million."
    },
    "otherMovements": {
      "crore": 257,
      "page": 440,
      "calculation": "Effect of exchange rate changes on foreign-currency cash and cash equivalents."
    }
  },
  "extras": {
    effectiveTax: {
      profitBeforeTax: { crore: 67_623, exactCrore: 67_622.948, page: 434, additionalPages: [571], calculation: 'Line IX, reported PBT ₹676,229.48 million divided by 10.' },
      taxExpense: { crore: 17_830, exactCrore: 17_829.844, page: 434, additionalPages: [571], calculation: 'Line X, reported total tax ₹178,298.44 million divided by 10.' },
      scope: 'Reported consolidated profit and total tax expense.',
    },
    "depreciation": {
      "crore": 18088,
      "page": 570,
      "calculation": "Note 43 total depreciation after allocations to exploratory drilling, development drilling and other uses. Depletion, amortisation and impairment are separately reported."
    },
    operatingDepreciationAndAmortisation: {
      crore: 37263,
      exactCrore: 37262.544,
      page: 570,
      calculation: "Note 43 total expense in ₹ million: depreciation 180,878.42 + depletion 189,378.73 + amortisation 2,368.29; divide by 10 for crore. Excludes impairment.",
    },
    "researchSpending": {
      "crore": 1087,
      "page": 137
    },
    "dividendsPaid": {
      "crore": 16980,
      "page": 440
    },
    "capitalExpenditure": {
      "crore": 53990,
      "page": 439,
      "calculation": "Cash payments for property, plant and equipment ₹412,815.75 million + exploratory and development drilling ₹127,089.07 million."
    },
    "interestPaid": {
      "figure": {
        "crore": 10574,
        "page": 440,
        "calculation": "Interest paid ₹85,447.85 million + interest expense on lease liabilities paid ₹20,294.27 million."
      },
      "activity": "financing"
    },
    adjustedProfit: { figure: { crore: 115_476, page: 58 }, label: 'Consolidated EBITDA' },
    marketValue: {
      crore: 358_098,
      page: 528,
      supportingSource: { ...nseYearEndPrice, locator: 'ONGC EQ row, ClsPric' },
      calculation: '12,580,279,206 fully paid equity shares × ₹284.65 NSE closing price ÷ 10,000,000 to convert to crore.',
    },
  },
} satisfies CastCompany;
