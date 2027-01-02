/**
 * Pure stateless Break-Even ROAS & Net Margin calculation engine.
 * Zero DOM / browser storage / network dependencies.
 */

import { formatCurrency, isFiniteNumber, normalizeCurrencyCode } from './currency.js';
import { CHANNEL_PRESETS, COMPARABLE_CHANNEL_IDS } from './presets.js';

export const DEFAULT_ROAS_SCENARIO = Object.freeze({
  reportingCurrency: 'USD',
  presetId: 'shopify',
  sellingPrice: 49.99,
  landedUnitCost: 12.75,
  shippingFulfillmentCost: 6.50,
  channelFeePct: 0,
  affiliateCommissionPct: 0,
  paymentFeePct: 2.9,
  paymentFixedFee: 0.30,
  otherVariableCost: 0.75,
  returnRatePct: 5,
  advancedEnabled: false,
  restockableReturnPct: 50,
  returnShippingCost: 5.50,
  paymentFeeNonRefundable: true,
  adInputMode: 'roas',
  currentRoas: 3.0,
  currentCpa: 16.66,
});

function validateInput(input) {
  const warnings = [];
  const checkNonNeg = (val, field, label) => {
    if (!isFiniteNumber(val) || val < 0) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field,
        message: `${label} must be 0 or greater.`,
      });
    }
  };

  if (!isFiniteNumber(input.sellingPrice) || input.sellingPrice <= 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'sellingPrice',
      message: 'Selling price must be greater than 0.',
    });
  }

  checkNonNeg(input.landedUnitCost, 'landedUnitCost', 'Landed unit cost');
  checkNonNeg(input.shippingFulfillmentCost, 'shippingFulfillmentCost', 'Shipping & fulfillment cost');
  checkNonNeg(input.paymentFixedFee, 'paymentFixedFee', 'Fixed payment fee');
  checkNonNeg(input.otherVariableCost, 'otherVariableCost', 'Other variable order cost');

  if (!isFiniteNumber(input.channelFeePct) || input.channelFeePct < 0 || input.channelFeePct >= 100) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'channelFeePct',
      message: 'Channel referral fee must be between 0% and 99.99%.',
    });
  }
  if (!isFiniteNumber(input.affiliateCommissionPct) || input.affiliateCommissionPct < 0 || input.affiliateCommissionPct >= 100) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'affiliateCommissionPct',
      message: 'Creator / Affiliate commission must be between 0% and 99.99%.',
    });
  }
  if (!isFiniteNumber(input.paymentFeePct) || input.paymentFeePct < 0 || input.paymentFeePct >= 100) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'paymentFeePct',
      message: 'Payment processing fee must be between 0% and 99.99%.',
    });
  }
  if (!isFiniteNumber(input.returnRatePct) || input.returnRatePct < 0 || input.returnRatePct >= 100) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'returnRatePct',
      message: 'Return/refund rate must be between 0% and 99.99% (100% returns leaves zero retained revenue).',
    });
  }

  if (input.advancedEnabled) {
    if (!isFiniteNumber(input.restockableReturnPct) || input.restockableReturnPct < 0 || input.restockableReturnPct > 100) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'restockableReturnPct',
        message: 'Restockable return % must be between 0% and 100%.',
      });
    }
    checkNonNeg(input.returnShippingCost, 'returnShippingCost', 'Return shipping & handling cost');
  }

  if (input.adInputMode === 'roas') {
    if (input.currentRoas !== null && input.currentRoas !== undefined && (!isFiniteNumber(input.currentRoas) || input.currentRoas <= 0)) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'currentRoas',
        message: 'Current/Target ROAS must be greater than 0.',
      });
    }
  } else if (input.adInputMode === 'cpa') {
    if (input.currentCpa !== null && input.currentCpa !== undefined && (!isFiniteNumber(input.currentCpa) || input.currentCpa < 0)) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'currentCpa',
        message: 'Current/Target CPA must be 0 or greater.',
      });
    }
  }

  return warnings;
}

export function calculateRoasMargin(rawInput) {
  const input = { ...DEFAULT_ROAS_SCENARIO, ...rawInput };
  const warnings = validateInput(input);

  if (warnings.some((w) => w.severity === 'error')) {
    return {
      valid: false,
      grossRevenue: null,
      refundDeduction: null,
      netRevenue: null,
      breakdown: null,
      contributionMargin: null,
      contributionMarginPctOfGross: null,
      contributionMarginPctOfNet: null,
      isProfitableBeforeAds: false,
      breakEvenCpa: null,
      breakEvenRoas: null,
      actualAdSpend: null,
      effectiveRoas: null,
      netProfitPerOrder: null,
      netMarginPctOfGross: null,
      netMarginPctOfNet: null,
      sensitivityRows: [],
      warnings,
    };
  }

  const price = input.sellingPrice;
  const r = input.returnRatePct / 100;
  const restockFrac = input.advancedEnabled ? input.restockableReturnPct / 100 : 1.0;
  const returnShipCost = input.advancedEnabled ? input.returnShippingCost : 0;
  const nonRefundablePayFee = input.advancedEnabled ? Boolean(input.paymentFeeNonRefundable) : false;

  const grossRevenue = price;
  const refundDeduction = price * r;
  const netRevenue = price * (1 - r);

  const effectiveCogs = input.landedUnitCost * (1 - r * restockFrac);
  const outboundShipping = input.shippingFulfillmentCost;
  const returnHandlingCost = r * returnShipCost;
  const channelFee = netRevenue * (input.channelFeePct / 100);
  const affiliateFee = netRevenue * (input.affiliateCommissionPct / 100);
  const grossPaymentFee = price * (input.paymentFeePct / 100) + input.paymentFixedFee;
  const paymentFee = nonRefundablePayFee ? grossPaymentFee : grossPaymentFee * (1 - r);
  const otherVariableCost = input.otherVariableCost;

  const totalVariableCost =
    effectiveCogs +
    outboundShipping +
    returnHandlingCost +
    channelFee +
    affiliateFee +
    paymentFee +
    otherVariableCost;

  const contributionMargin = netRevenue - totalVariableCost;
  const contributionMarginPctOfGross = (contributionMargin / price) * 100;
  const contributionMarginPctOfNet = netRevenue > 0 ? (contributionMargin / netRevenue) * 100 : 0;
  const isProfitableBeforeAds = contributionMargin > 1e-12;

  let breakEvenCpa = null;
  let breakEvenRoas = null;

  if (isProfitableBeforeAds) {
    breakEvenCpa = contributionMargin;
    breakEvenRoas = price / contributionMargin;
  } else {
    warnings.push({
      code: 'UNPROFITABLE_BEFORE_ADS',
      severity: 'warning',
      message: 'Contribution margin is zero or negative. This product cannot break even at any ad spend—reduce costs, lower returns, or raise price first.',
    });
  }

  let actualAdSpend = null;
  let effectiveRoas = null;
  if (input.adInputMode === 'cpa' && isFiniteNumber(input.currentCpa)) {
    actualAdSpend = input.currentCpa;
    effectiveRoas = input.currentCpa > 0 ? price / input.currentCpa : null;
  } else if (isFiniteNumber(input.currentRoas) && input.currentRoas > 0) {
    effectiveRoas = input.currentRoas;
    actualAdSpend = price / input.currentRoas;
  }

  const netProfitPerOrder = actualAdSpend !== null ? contributionMargin - actualAdSpend : null;
  const netMarginPctOfGross = netProfitPerOrder !== null ? (netProfitPerOrder / price) * 100 : null;
  const netMarginPctOfNet =
    netProfitPerOrder !== null && netRevenue > 0 ? (netProfitPerOrder / netRevenue) * 100 : null;

  if (isProfitableBeforeAds && netProfitPerOrder !== null && netProfitPerOrder < 0) {
    const currency = normalizeCurrencyCode(input.reportingCurrency);
    warnings.push({
      code: 'LOW_MARGIN',
      severity: 'warning',
      message: `Current ad efficiency is below break-even. You need at least ${breakEvenRoas.toFixed(2)}x ROAS (or CPA under ${formatCurrency(breakEvenCpa, currency)}) to stop losing money per order.`,
    });
  }

  // Build ROAS sensitivity matrix including exact break-even row
  const baseLevels = [1.5, 2.0, 2.5, 3.0, 4.0, 5.0];
  const roasCandidates = [...baseLevels];
  if (breakEvenRoas !== null && breakEvenRoas <= 25) {
    roasCandidates.push(breakEvenRoas);
  }
  if (effectiveRoas !== null && effectiveRoas <= 25) {
    roasCandidates.push(effectiveRoas);
  }

  roasCandidates.sort((a, b) => a - b);
  const uniqueLevels = [];
  for (const lvl of roasCandidates) {
    if (uniqueLevels.length === 0 || Math.abs(lvl - uniqueLevels[uniqueLevels.length - 1]) > 0.015) {
      uniqueLevels.push(lvl);
    }
  }

  const sensitivityRows = uniqueLevels.map((roas) => {
    const cpa = price / roas;
    const profit = contributionMargin - cpa;
    const marginNet = netRevenue > 0 ? (profit / netRevenue) * 100 : 0;
    const isBreakEven = breakEvenRoas !== null && Math.abs(roas - breakEvenRoas) <= 0.015;
    let status = 'profit';
    if (isBreakEven || Math.abs(profit) < 0.005) {
      status = 'breakeven';
    } else if (profit < 0) {
      status = 'loss';
    }
    return {
      roas,
      cpa,
      netProfitPerOrder: profit,
      netMarginPctOfNet: marginNet,
      isBreakEven,
      isCurrent: effectiveRoas !== null && Math.abs(roas - effectiveRoas) <= 0.015,
      status,
    };
  });

  const breakdown = {
    effectiveCogs,
    outboundShipping,
    returnHandlingCost,
    channelFee,
    affiliateFee,
    paymentFee,
    otherVariableCost,
    totalVariableCost,
  };

  return {
    valid: true,
    grossRevenue,
    refundDeduction,
    netRevenue,
    breakdown,
    contributionMargin,
    contributionMarginPctOfGross,
    contributionMarginPctOfNet,
    isProfitableBeforeAds,
    breakEvenCpa,
    breakEvenRoas,
    actualAdSpend,
    effectiveRoas,
    netProfitPerOrder,
    netMarginPctOfGross,
    netMarginPctOfNet,
    sensitivityRows,
    warnings,
  };
}

/**
 * Compare the exact same SKU side-by-side across Shopify, Amazon FBA, Etsy, and TikTok Shop US.
 * Keeps the user's edited channel/affiliate/shipping inputs for the currently selected preset so
 * the active row reconciles identically with the primary dashboard.
 */
export function compareChannelsForSku(rawInput) {
  const base = { ...DEFAULT_ROAS_SCENARIO, ...rawInput };
  const rows = COMPARABLE_CHANNEL_IDS.map((id) => {
    const preset = CHANNEL_PRESETS[id];
    const isActive = base.presetId === id;
    const channelInput = isActive
      ? { ...base, presetId: id }
      : {
          ...base,
          presetId: id,
          channelFeePct: preset.channelFeePct,
          affiliateCommissionPct: preset.affiliateCommissionPct,
          paymentFeePct: preset.paymentFeePct,
          paymentFixedFee: preset.paymentFixedFee,
          shippingFulfillmentCost: preset.defaultShippingCost,
        };
    const res = calculateRoasMargin(channelInput);
    const totalFeePct = channelInput.channelFeePct + channelInput.affiliateCommissionPct + channelInput.paymentFeePct;
    return {
      id,
      label: preset.shortLabel || preset.label,
      fullLabel: preset.label,
      isActive,
      channelFeePct: channelInput.channelFeePct,
      affiliateCommissionPct: channelInput.affiliateCommissionPct,
      paymentFeePct: channelInput.paymentFeePct,
      shippingFulfillmentCost: channelInput.shippingFulfillmentCost,
      totalFeePct,
      valid: res.valid,
      contributionMargin: res.contributionMargin,
      breakEvenRoas: res.breakEvenRoas,
      breakEvenCpa: res.breakEvenCpa,
      netProfitPerOrder: res.netProfitPerOrder,
      netMarginPctOfNet: res.netMarginPctOfNet,
      isProfitableBeforeAds: res.isProfitableBeforeAds,
      isBest: false,
    };
  });

  const validRows = rows.filter((r) => r.valid);
  if (validRows.length > 0) {
    const score = (r) => (r.netProfitPerOrder !== null ? r.netProfitPerOrder : r.contributionMargin);
    let maxScore = -Infinity;
    for (const r of validRows) {
      const s = score(r);
      if (s !== null && s > maxScore) maxScore = s;
    }
    if (maxScore > 0) {
      for (const r of validRows) {
        if (Math.abs(score(r) - maxScore) < 0.005) {
          r.isBest = true;
        }
      }
    }
  }

  return rows;
}
