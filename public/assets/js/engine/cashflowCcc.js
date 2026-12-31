/**
 * Pure stateless Inventory Cashflow & Cash Conversion Cycle (CCC) Simulator.
 * Deterministic 12-month working-capital engine using half-up integer rounding.
 */

import { formatCurrency, isFiniteNumber, normalizeCurrencyCode } from './currency.js';

export const DEFAULT_CASHFLOW_SCENARIO = Object.freeze({
  reportingCurrency: 'USD',
  monthlyUnitSales: 600,
  monthlyGrowthRatePct: 12,
  landedUnitCost: 12.75,
  sellingPrice: 49.99,
  variableSellingCostPerUnit: 22.00,
  supplierDepositPct: 30,
  supplierBalanceTiming: 'at_shipment',
  supplierCreditDays: 30,
  leadTimeDays: 45,
  inventoryHoldingDays: 60,
  payoutDelayDays: 14,
  safetyStockDays: 14,
  monthlyFixedOverhead: 3500,
  startingCash: 20000,
});

function roundHalfUp(value) {
  return Math.floor(value + 0.5 + 1e-12);
}

function validateInput(input) {
  const warnings = [];
  const checkRange = (val, min, max, field, label) => {
    if (!isFiniteNumber(val) || val < min || val > max) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field,
        message: `${label} must be between ${min} and ${max}.`,
      });
    }
  };

  if (!isFiniteNumber(input.monthlyUnitSales) || input.monthlyUnitSales < 1) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'monthlyUnitSales',
      message: 'Monthly unit sales must be at least 1.',
    });
  }
  checkRange(input.monthlyGrowthRatePct, -50, 100, 'monthlyGrowthRatePct', 'Monthly growth rate (%)');

  if (!isFiniteNumber(input.landedUnitCost) || input.landedUnitCost <= 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'landedUnitCost',
      message: 'Landed unit cost must be greater than 0.',
    });
  }
  if (!isFiniteNumber(input.sellingPrice) || input.sellingPrice <= 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'sellingPrice',
      message: 'Selling price must be greater than 0.',
    });
  }
  if (!isFiniteNumber(input.variableSellingCostPerUnit) || input.variableSellingCostPerUnit < 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'variableSellingCostPerUnit',
      message: 'Variable selling cost per unit must be 0 or greater.',
    });
  }

  checkRange(input.supplierDepositPct, 0, 100, 'supplierDepositPct', 'Supplier deposit (%)');
  checkRange(input.supplierCreditDays, 0, 180, 'supplierCreditDays', 'Supplier credit days');
  checkRange(input.leadTimeDays, 0, 180, 'leadTimeDays', 'Lead time (days)');
  checkRange(input.inventoryHoldingDays, 0, 365, 'inventoryHoldingDays', 'Inventory holding days (DIO)');
  checkRange(input.payoutDelayDays, 0, 120, 'payoutDelayDays', 'Payout delay (DSO days)');
  checkRange(input.safetyStockDays, 0, 180, 'safetyStockDays', 'Safety stock days');

  if (!isFiniteNumber(input.monthlyFixedOverhead) || input.monthlyFixedOverhead < 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'monthlyFixedOverhead',
      message: 'Monthly fixed overhead must be 0 or greater.',
    });
  }
  if (!isFiniteNumber(input.startingCash) || input.startingCash < 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'startingCash',
      message: 'Starting cash balance must be 0 or greater.',
    });
  }

  return warnings;
}

export function simulateCashflowCcc(rawInput) {
  const input = { ...DEFAULT_CASHFLOW_SCENARIO, ...rawInput };
  const warnings = validateInput(input);

  if (warnings.some((w) => w.severity === 'error')) {
    return {
      valid: false,
      dioDays: null,
      dsoDays: null,
      effectiveDpoDays: null,
      cccDays: null,
      dailyDemandMonth1: null,
      safetyStockUnits: null,
      reorderPointUnits: null,
      unitContributionBeforeFixed: null,
      unitNetMarginBeforeFixed: null,
      months: [],
      lowestCashBalance: null,
      lowestCashMonth: null,
      endingCashMonth12: null,
      peakCashRequirement: null,
      workingCapitalBufferNeeded: null,
      cashCrunchDetected: false,
      warnings,
    };
  }

  const d = input.supplierDepositPct / 100;
  const dioDays = input.inventoryHoldingDays;
  const dsoDays = input.payoutDelayDays;
  const effectiveDpoDays =
    input.supplierBalanceTiming === 'net_terms'
      ? (1 - d) * input.supplierCreditDays - d * input.leadTimeDays
      : -d * input.leadTimeDays;
  const cccDays = dioDays + dsoDays - effectiveDpoDays;

  if (cccDays < 0) {
    warnings.push({
      code: 'FAVORABLE_NEGATIVE_CCC',
      severity: 'info',
      message: `Favorable negative Cash Conversion Cycle (${cccDays.toFixed(1)} days): customer payouts arrive faster than supplier payments are due, generating working capital as you sell.`,
    });
  }

  const dailyDemandMonth1 = input.monthlyUnitSales / 30;
  const safetyStockUnits = Math.ceil(dailyDemandMonth1 * input.safetyStockDays);
  const reorderPointUnits = Math.ceil(dailyDemandMonth1 * input.leadTimeDays) + safetyStockUnits;

  const unitContributionBeforeFixed = input.sellingPrice - input.variableSellingCostPerUnit;
  const unitNetMarginBeforeFixed = unitContributionBeforeFixed - input.landedUnitCost;

  if (unitNetMarginBeforeFixed <= 0) {
    warnings.push({
      code: 'NEGATIVE_UNIT_ECONOMICS',
      severity: 'warning',
      message: 'Selling price minus variable selling costs and landed unit cost is zero or negative. Growth will accelerate cash burn.',
    });
  }

  const leadMonths = roundHalfUp(input.leadTimeDays / 30);
  const creditMonths =
    input.supplierBalanceTiming === 'net_terms' ? roundHalfUp(input.supplierCreditDays / 30) : 0;
  const horizon = 12 + leadMonths + 2;

  // Projected unit sales for months 1..horizon
  const unitsSold = new Array(horizon + 1).fill(0);
  unitsSold[0] = input.monthlyUnitSales;
  const growthFactor = 1 + input.monthlyGrowthRatePct / 100;
  for (let k = 1; k <= horizon; k += 1) {
    unitsSold[k] = Math.max(0, roundHalfUp(input.monthlyUnitSales * Math.pow(growthFactor, k - 1)));
  }

  // Replenishment arrivals to maintain target DIO inventory coverage
  const startingInventory = roundHalfUp((input.monthlyUnitSales / 30) * input.inventoryHoldingDays);
  const arrivals = new Array(horizon + 1).fill(0);
  const endingInv = new Array(horizon + 1).fill(0);
  let inv = startingInventory;
  for (let k = 1; k <= horizon; k += 1) {
    const targetEndInv = roundHalfUp((unitsSold[k] / 30) * input.inventoryHoldingDays);
    const neededArrival = Math.max(0, unitsSold[k] + targetEndInv - inv);
    arrivals[k] = neededArrival;
    inv = inv + neededArrival - unitsSold[k];
    endingInv[k] = inv;
  }

  // Map PO deposits and balances onto months 1..12
  const inventoryOutflows = new Array(13).fill(0);
  const unitsOrdered = new Array(13).fill(0);
  for (let arrivalMonth = 1; arrivalMonth <= 12 + leadMonths; arrivalMonth += 1) {
    const qty = arrivals[arrivalMonth];
    if (qty <= 0) continue;
    const poCost = qty * input.landedUnitCost;
    const poMonth = arrivalMonth - leadMonths;
    const balanceMonth = arrivalMonth + creditMonths;

    if (poMonth >= 1 && poMonth <= 12) {
      inventoryOutflows[poMonth] += poCost * d;
      unitsOrdered[poMonth] += qty;
    }
    if (balanceMonth >= 1 && balanceMonth <= 12) {
      inventoryOutflows[balanceMonth] += poCost * (1 - d);
    }
  }

  // Map cash inflows onto months 1..12 accounting for DSO payout delay
  const dsoLagMonths = Math.floor(input.payoutDelayDays / 30);
  const dsoFrac = (input.payoutDelayDays % 30) / 30;
  const cashInflows = new Array(13).fill(0);
  for (let saleMonth = -dsoLagMonths; saleMonth <= 12; saleMonth += 1) {
    const soldQty = saleMonth <= 0 ? input.monthlyUnitSales : unitsSold[saleMonth];
    const proceeds = soldQty * unitContributionBeforeFixed;
    const m1 = saleMonth + dsoLagMonths;
    const m2 = m1 + 1;
    if (m1 >= 1 && m1 <= 12) {
      cashInflows[m1] += proceeds * (1 - dsoFrac);
    }
    if (m2 >= 1 && m2 <= 12) {
      cashInflows[m2] += proceeds * dsoFrac;
    }
  }

  // Roll forward monthly ending cash
  const months = [];
  let cash = input.startingCash;
  let lowestCashBalance = input.startingCash;
  let lowestCashMonth = 0;

  for (let m = 1; m <= 12; m += 1) {
    const grossRevenue = unitsSold[m] * input.sellingPrice;
    const inflow = cashInflows[m];
    const invOutflow = inventoryOutflows[m];
    const overhead = input.monthlyFixedOverhead;
    const netCashFlow = inflow - invOutflow - overhead;
    cash += netCashFlow;

    if (cash < lowestCashBalance) {
      lowestCashBalance = cash;
      lowestCashMonth = m;
    }

    months.push({
      month: m,
      unitsSold: unitsSold[m],
      grossRevenue,
      cashInflows: inflow,
      inventoryOutflows: invOutflow,
      fixedOverhead: overhead,
      netCashFlow,
      endingCash: cash,
      endingInventoryUnits: endingInv[m],
      unitsOrdered: unitsOrdered[m],
    });
  }

  const endingCashMonth12 = months[11].endingCash;
  const cashCrunchDetected = lowestCashBalance < -1e-9;
  const workingCapitalBufferNeeded = cashCrunchDetected ? Math.abs(lowestCashBalance) : 0;
  const peakCashRequirement = Math.max(0, input.startingCash - lowestCashBalance);

  if (cashCrunchDetected) {
    const currency = normalizeCurrencyCode(input.reportingCurrency);
    warnings.push({
      code: 'CASH_CRUNCH',
      severity: 'warning',
      message: `Cash Crunch Alert in Month ${lowestCashMonth}: projected cash drops to ${formatCurrency(lowestCashBalance, currency)}. You need at least ${formatCurrency(workingCapitalBufferNeeded, currency)} in additional working capital buffer (or negotiate lower deposits / faster turnover / slower growth).`,
    });
  }

  return {
    valid: true,
    dioDays,
    dsoDays,
    effectiveDpoDays,
    cccDays,
    dailyDemandMonth1,
    safetyStockUnits,
    reorderPointUnits,
    unitContributionBeforeFixed,
    unitNetMarginBeforeFixed,
    months,
    lowestCashBalance,
    lowestCashMonth,
    endingCashMonth12,
    peakCashRequirement,
    workingCapitalBufferNeeded,
    cashCrunchDetected,
    warnings,
  };
}
