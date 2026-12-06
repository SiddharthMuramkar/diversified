import assert from 'node:assert/strict';
import test from 'node:test';
import { kiranBakes, kiranBakesEvents } from '../lib/kiran-bakes';

test('Kiran Bakes balances what it owns against what it owes and the owners’ share on both dates', () => {
  const { opening, closing } = kiranBakes.balance;
  assert.equal(opening.totalAssets, 410_000);
  assert.equal(closing.totalAssets, 500_000);

  for (const balance of [opening, closing]) {
    assert.equal(balance.currentAssets, balance.cash + balance.receivables + balance.inventory);
    assert.equal(balance.totalAssets, balance.currentAssets + balance.ovens + balance.shopFittings +
      balance.land + balance.deliveryVan + balance.shopRightOfUse);
    assert.equal(balance.currentLiabilities, balance.payables + balance.wagesDue + balance.taxDue +
      balance.currentBankLoan + balance.currentLeaseDebt);
    const longTermLoan = balance.bankLoan - balance.currentBankLoan;
    const longTermLease = balance.leaseDebt - balance.currentLeaseDebt;
    assert.equal(balance.totalLiabilities, balance.currentLiabilities + longTermLoan + longTermLease);
    assert.equal(balance.equity, balance.contributedCapital + balance.retainedProfit);
    assert.equal(balance.totalAssets, balance.totalLiabilities + balance.equity);
  }
});

test('annual sales reach a net profit of ₹80,000 after costs, the van sale, interest and tax', () => {
  const { income } = kiranBakes;
  assert.equal(income.sales, 600_000);
  assert.equal(income.costOfSales, income.flourUsed + income.productionWages);
  assert.equal(income.grossProfit, income.sales - income.costOfSales);
  assert.equal(income.otherOperatingCosts, income.shopWages + income.marketing + income.utilities +
    income.recipeDevelopment + income.ovenDepreciation + income.fittingsDepreciation + income.leaseDepreciation);
  assert.equal(income.operatingProfit, income.grossProfit - income.otherOperatingCosts);
  assert.equal(income.interest, income.bankInterest + income.leaseInterest);
  assert.equal(income.profitBeforeTax, income.operatingProfit + income.otherIncome - income.interest);
  assert.equal(income.netProfit, income.profitBeforeTax - income.tax);
  assert.equal(income.netProfit, 80_000);
});

test('operating, investing and financing cash flow move cash from ₹1,00,000 to ₹1,30,000', () => {
  const { income, balance: { opening, closing }, cashFlow, extras } = kiranBakes;
  assert.equal(cashFlow.openingCash, opening.cash);
  assert.equal(cashFlow.closingCash, closing.cash);
  assert.equal(cashFlow.closingCash, 130_000);

  assert.equal(cashFlow.customerReceipts, income.sales + opening.receivables - closing.receivables);
  const flourBought = income.flourUsed + closing.inventory - opening.inventory;
  assert.equal(cashFlow.paidSuppliers, flourBought + opening.payables - closing.payables);
  assert.equal(cashFlow.paidWages, income.productionWages + income.shopWages - extras.headBakerPay.shares +
    opening.wagesDue - closing.wagesDue);
  assert.equal(cashFlow.paidTax, income.tax + opening.taxDue - closing.taxDue);
  assert.equal(cashFlow.operating, cashFlow.customerReceipts - cashFlow.paidSuppliers - cashFlow.paidWages -
    cashFlow.paidMarketing - cashFlow.paidUtilities - cashFlow.paidRecipeDevelopment - cashFlow.paidTax);

  const operatingFromProfit = income.netProfit + extras.depreciation + extras.headBakerPay.shares -
    income.otherIncome + cashFlow.paidInterest + opening.receivables - closing.receivables +
    opening.inventory - closing.inventory + closing.payables - opening.payables +
    closing.wagesDue - opening.wagesDue + closing.taxDue - opening.taxDue;
  assert.equal(cashFlow.operating, operatingFromProfit);
  assert.equal(cashFlow.investing, cashFlow.vanProceeds - cashFlow.ovenPurchase);
  assert.equal(cashFlow.financing, cashFlow.newBankLoan - cashFlow.bankPrincipalPaid -
    cashFlow.leasePrincipalPaid - cashFlow.paidInterest - cashFlow.dividendsPaid);
  assert.equal(cashFlow.closingCash, cashFlow.openingCash + cashFlow.operating + cashFlow.investing + cashFlow.financing);
});

test('the dated events reconcile to the annual books and put the café delivery on 20 March', () => {
  const { timeline, ovenPurchase, cashSale, cafeSale, vanSale } = kiranBakesEvents;
  assert.deepEqual(timeline.map((row) => row.date), timeline.map((row) => row.date).sort());
  assert.equal(new Set(timeline.map((row) => row.date)).size, timeline.length);
  assert.equal(timeline[0].date, kiranBakes.opensOn);
  assert.equal(timeline.at(-1)?.date, kiranBakes.closesOn);
  assert.equal(timeline.reduce((sum, row) => sum + row.sales, 0), kiranBakes.income.sales);
  assert.equal(timeline.reduce<number>((cash, row) => cash + row.cash, kiranBakes.cashFlow.openingCash),
    kiranBakes.cashFlow.closingCash);

  assert.deepEqual(timeline.find((row) => row.date === cafeSale.date), {
    date: '2026-03-20', label: 'Deliver bread to a café', sales: 20_000, cash: 5_000,
  });
  const through19March = timeline.filter((row) => row.date <= '2026-03-19');
  assert.equal(through19March.reduce((sum, row) => sum + row.sales, 0), 570_000);
  assert.equal(through19March.reduce<number>((cash, row) => cash + row.cash, kiranBakes.cashFlow.openingCash), 125_000);
  assert.equal(cafeSale.sales - cafeSale.cashReceived, 15_000);
  assert.equal(cafeSale.sales - cafeSale.cost, 12_000);

  assert.equal(timeline.find((row) => row.date === cashSale.date)?.cash, cashSale.sales);
  assert.equal(cashSale.sales - cashSale.cost, 6_000);
  assert.equal(timeline.find((row) => row.date === ovenPurchase.loanDate)?.cash, kiranBakes.cashFlow.newBankLoan);
  assert.equal(timeline.find((row) => row.date === ovenPurchase.date)?.cash, -kiranBakes.cashFlow.ovenPurchase);
  assert.equal(ovenPurchase.cost - ovenPurchase.loan, 40_000);
  assert.equal(timeline.find((row) => row.date === vanSale.date)?.cash, kiranBakes.cashFlow.vanProceeds);
  assert.equal(vanSale.proceeds - vanSale.bookValue, kiranBakes.income.otherIncome);
});

test('stock, equipment, debts and equity roll forward using the amounts in the books', () => {
  const { balance: { opening, closing }, cashFlow, income, extras } = kiranBakes;
  const { ovenPurchase, flourPurchase, cafeSale } = kiranBakesEvents;
  assert.equal(extras.flourPurchased, 130_000);
  assert.equal(closing.inventory, opening.inventory + extras.flourPurchased - income.flourUsed);
  assert.equal(flourPurchase.usedInMarch, cafeSale.cost);
  assert.equal(flourPurchase.cost - flourPurchase.usedInMarch, 4_000);

  assert.equal(closing.ovens, opening.ovens + cashFlow.ovenPurchase - income.ovenDepreciation);
  assert.equal(closing.shopFittings, opening.shopFittings - income.fittingsDepreciation);
  assert.equal(closing.shopRightOfUse, opening.shopRightOfUse - income.leaseDepreciation);
  assert.equal(closing.deliveryVan, opening.deliveryVan - kiranBakesEvents.vanSale.bookValue);
  assert.equal(extras.depreciation, income.ovenDepreciation + income.fittingsDepreciation + income.leaseDepreciation);
  assert.equal(ovenPurchase.cost / ovenPurchase.usefulLifeYears, 20_000);
  assert.equal(ovenPurchase.depreciationThisYear, 15_000);

  assert.equal(closing.bankLoan, opening.bankLoan + cashFlow.newBankLoan - cashFlow.bankPrincipalPaid);
  assert.equal(closing.leaseDebt, opening.leaseDebt - cashFlow.leasePrincipalPaid);
  assert.equal(cashFlow.paidInterest, income.interest);
  assert.equal(extras.debtPrincipalDue[0].bankLoan, closing.currentBankLoan);
  assert.equal(extras.debtPrincipalDue[0].leaseDebt, closing.currentLeaseDebt);
  assert.equal(extras.debtPrincipalDue.reduce((sum, year) => sum + year.bankLoan, 0),
    closing.bankLoan);
  assert.equal(extras.debtPrincipalDue.reduce((sum, year) => sum + year.leaseDebt, 0),
    closing.leaseDebt);
  const laterPayments = extras.debtPrincipalDue.slice(1);
  assert.equal(laterPayments.reduce((sum, year) => sum + year.bankLoan, 0),
    closing.bankLoan - closing.currentBankLoan);
  assert.equal(laterPayments.reduce((sum, year) => sum + year.leaseDebt, 0),
    closing.leaseDebt - closing.currentLeaseDebt);

  assert.equal(extras.headBakerPay.cash + extras.headBakerPay.shares, 50_000);
  assert.equal(closing.contributedCapital, opening.contributedCapital + extras.headBakerPay.shares);
  assert.equal(closing.retainedProfit, opening.retainedProfit + income.netProfit - cashFlow.dividendsPaid);
  assert.equal(extras.recipeDevelopmentHistory.at(-1)?.spending, income.recipeDevelopment);
  assert.equal(cashFlow.paidRecipeDevelopment, income.recipeDevelopment);
});
