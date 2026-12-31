/**
 * Pure stateless Max Safe Discount & Promo Margin calculation engine.
 * Supports % Off, Fixed Amount Off, and Multi-Unit Bundle promotional structures.
 */

import { formatCurrency, isFiniteNumber, normalizeCurrencyCode } from './currency.js';

export const DEFAULT_PROMO_SCENARIO = Object.freeze({
  reportingCurrency: 'USD',
  regularPrice: 59.99,
  landedUnitCost: 14.00,
  shippingFulfillmentCost: 6.50,
  variableFeePct: 2.9,
  fixedTransactionFee: 0.30,
  adCpaPerOrder: 12.00,
  minProfitFloorMode: 'margin_pct',
  minProfitFloorValue: 0,
  promoType: 'percent_off',
  proposedDiscountPct: 20,
  proposedFixedOff: 10.00,
  bundleBuyQty: 2,
  bundleOfferPrice: 99.99,
  bundleExtraShippingPerUnit: 1.50,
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

  if (!isFiniteNumber(input.regularPrice) || input.regularPrice <= 0) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'regularPrice',
      message: 'Regular selling price must be greater than 0.',
    });
  }

  checkNonNeg(input.landedUnitCost, 'landedUnitCost', 'Landed unit cost');
  checkNonNeg(input.shippingFulfillmentCost, 'shippingFulfillmentCost', 'Shipping & fulfillment cost');
  checkNonNeg(input.fixedTransactionFee, 'fixedTransactionFee', 'Fixed transaction fee');
  checkNonNeg(input.adCpaPerOrder, 'adCpaPerOrder', 'Ad cost (CPA) per order');

  if (!isFiniteNumber(input.variableFeePct) || input.variableFeePct < 0 || input.variableFeePct >= 100) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'variableFeePct',
      message: 'Channel + payment fee % must be between 0% and 99.99%.',
    });
  }

  if (input.minProfitFloorMode === 'margin_pct') {
    if (!isFiniteNumber(input.minProfitFloorValue) || input.minProfitFloorValue < 0 || input.minProfitFloorValue >= 100) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'minProfitFloorValue',
        message: 'Minimum profit margin floor must be between 0% and 99.99%.',
      });
    }
  } else {
    checkNonNeg(input.minProfitFloorValue, 'minProfitFloorValue', 'Minimum profit floor amount');
  }

  if (input.promoType === 'percent_off') {
    if (!isFiniteNumber(input.proposedDiscountPct) || input.proposedDiscountPct < 0 || input.proposedDiscountPct >= 100) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'proposedDiscountPct',
        message: 'Proposed discount % must be between 0% and 99.99%.',
      });
    }
  } else if (input.promoType === 'fixed_off') {
    if (!isFiniteNumber(input.proposedFixedOff) || input.proposedFixedOff < 0 || input.proposedFixedOff >= input.regularPrice) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'proposedFixedOff',
        message: 'Fixed discount amount must be at least 0 and less than the regular price.',
      });
    }
  } else if (input.promoType === 'bundle') {
    if (!isFiniteNumber(input.bundleBuyQty) || input.bundleBuyQty < 2 || !Number.isInteger(input.bundleBuyQty)) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'bundleBuyQty',
        message: 'Bundle quantity must be a whole number of at least 2 units.',
      });
    }
    if (!isFiniteNumber(input.bundleOfferPrice) || input.bundleOfferPrice <= 0) {
      warnings.push({
        code: 'INVALID_INPUT',
        severity: 'error',
        field: 'bundleOfferPrice',
        message: 'Bundle offer price must be greater than 0.',
      });
    }
    checkNonNeg(input.bundleExtraShippingPerUnit, 'bundleExtraShippingPerUnit', 'Extra shipping per additional unit');
  }

  return warnings;
}

export function calculatePromoDiscount(rawInput) {
  const input = { ...DEFAULT_PROMO_SCENARIO, ...rawInput };
  const warnings = validateInput(input);

  if (warnings.some((w) => w.severity === 'error')) {
    return {
      valid: false,
      baseline: null,
      maxSafe: null,
      promo: null,
      requiredVolumeLiftPct: null,
      profitDeltaPerUnit: null,
      inDangerZone: false,
      isLossPerSale: false,
      warnings,
    };
  }

  const f = input.variableFeePct / 100;
  const fixedOrderCosts =
    input.landedUnitCost +
    input.shippingFulfillmentCost +
    input.fixedTransactionFee +
    input.adCpaPerOrder;

  // Baseline (regular single-unit order)
  const baselineFee = input.regularPrice * f + input.fixedTransactionFee;
  const baselineTotalCost =
    input.landedUnitCost + input.shippingFulfillmentCost + baselineFee + input.adCpaPerOrder;
  const baselineContributionMargin = input.regularPrice - baselineTotalCost;
  const baselineMarginPct = (baselineContributionMargin / input.regularPrice) * 100;

  // Max safe single-unit discount before hitting profit floor
  let minSafePrice = null;
  let maxSafeDiscountAmount = 0;
  let maxSafeDiscountPct = 0;
  let floorReachable = true;
  let alreadyBelowFloor = false;

  if (input.minProfitFloorMode === 'margin_pct') {
    const m = input.minProfitFloorValue / 100;
    const denom = 1 - f - m;
    if (denom <= 1e-12) {
      floorReachable = false;
      alreadyBelowFloor = true;
      warnings.push({
        code: 'ALREADY_BELOW_FLOOR',
        severity: 'warning',
        message: 'Target profit margin floor plus variable fee % equals or exceeds 100%, making this floor mathematically unreachable.',
      });
    } else {
      minSafePrice = fixedOrderCosts / denom;
    }
  } else {
    const denom = 1 - f;
    if (denom <= 1e-12) {
      floorReachable = false;
      alreadyBelowFloor = true;
    } else {
      minSafePrice = (fixedOrderCosts + input.minProfitFloorValue) / denom;
    }
  }

  if (floorReachable && minSafePrice !== null) {
    const rawMaxDiscountAmt = input.regularPrice - minSafePrice;
    if (rawMaxDiscountAmt <= 1e-9) {
      alreadyBelowFloor = true;
      maxSafeDiscountAmount = 0;
      maxSafeDiscountPct = 0;
      warnings.push({
        code: 'ALREADY_BELOW_FLOOR',
        severity: 'warning',
        message: 'Regular full-price margin is already at or below your minimum profit floor. Zero safe discount headroom remains.',
      });
    } else {
      maxSafeDiscountAmount = rawMaxDiscountAmt;
      maxSafeDiscountPct = (rawMaxDiscountAmt / input.regularPrice) * 100;
    }
  }

  // Evaluate proposed promo offer
  let promoUnits = 1;
  let promoOrderPrice = input.regularPrice;
  let effectiveDiscountPct = 0;
  let promoCogs = input.landedUnitCost;
  let promoShipping = input.shippingFulfillmentCost;

  if (input.promoType === 'percent_off') {
    promoUnits = 1;
    promoOrderPrice = input.regularPrice * (1 - input.proposedDiscountPct / 100);
    effectiveDiscountPct = input.proposedDiscountPct;
  } else if (input.promoType === 'fixed_off') {
    promoUnits = 1;
    promoOrderPrice = Math.max(0, input.regularPrice - input.proposedFixedOff);
    effectiveDiscountPct = ((input.regularPrice - promoOrderPrice) / input.regularPrice) * 100;
  } else {
    promoUnits = input.bundleBuyQty;
    const regularBundleTotal = input.regularPrice * promoUnits;
    promoOrderPrice = input.bundleOfferPrice;
    effectiveDiscountPct = ((regularBundleTotal - promoOrderPrice) / regularBundleTotal) * 100;
    promoCogs = input.landedUnitCost * promoUnits;
    promoShipping =
      input.shippingFulfillmentCost + (promoUnits - 1) * input.bundleExtraShippingPerUnit;
  }

  const promoFee = promoOrderPrice * f + input.fixedTransactionFee;
  const promoTotalCost = promoCogs + promoShipping + promoFee + input.adCpaPerOrder;
  const promoContributionPerOrder = promoOrderPrice - promoTotalCost;
  const promoContributionPerUnit = promoContributionPerOrder / promoUnits;
  const promoMarginPct = promoOrderPrice > 0 ? (promoContributionPerOrder / promoOrderPrice) * 100 : 0;

  const isLossPerSale = promoContributionPerOrder <= 1e-12;
  const breachesFloor =
    input.minProfitFloorMode === 'margin_pct'
      ? promoMarginPct < input.minProfitFloorValue - 1e-6
      : promoContributionPerUnit < input.minProfitFloorValue - 1e-6;
  const inDangerZone = isLossPerSale || breachesFloor;

  let requiredVolumeLiftPct = null;
  if (baselineContributionMargin > 1e-12 && promoContributionPerUnit > 1e-12) {
    requiredVolumeLiftPct = (baselineContributionMargin / promoContributionPerUnit - 1) * 100;
  }

  if (isLossPerSale) {
    const currency = normalizeCurrencyCode(input.reportingCurrency);
    warnings.push({
      code: 'MARGIN_DANGER_ZONE',
      severity: 'warning',
      message: `Margin Danger Zone: This promotion loses ${formatCurrency(Math.abs(promoContributionPerOrder), currency)} per promotional order. No amount of extra sales volume can recover baseline profit.`,
    });
  } else if (breachesFloor) {
    warnings.push({
      code: 'MARGIN_DANGER_ZONE',
      severity: 'warning',
      message: 'Margin Danger Zone: This promotional offer drops contribution margin below your minimum profit floor.',
    });
  }

  return {
    valid: true,
    baseline: {
      price: input.regularPrice,
      variableFee: baselineFee,
      totalCost: baselineTotalCost,
      contributionMargin: baselineContributionMargin,
      marginPct: baselineMarginPct,
    },
    maxSafe: {
      minSafePrice,
      maxSafeDiscountAmount,
      maxSafeDiscountPct,
      floorReachable,
      alreadyBelowFloor,
    },
    promo: {
      units: promoUnits,
      orderPrice: promoOrderPrice,
      effectiveDiscountPct,
      cogs: promoCogs,
      shipping: promoShipping,
      variableFee: promoFee,
      adCpa: input.adCpaPerOrder,
      totalCost: promoTotalCost,
      contributionPerOrder: promoContributionPerOrder,
      contributionPerUnit: promoContributionPerUnit,
      marginPct: promoMarginPct,
    },
    requiredVolumeLiftPct,
    profitDeltaPerUnit: promoContributionPerUnit - baselineContributionMargin,
    inDangerZone,
    isLossPerSale,
    warnings,
  };
}
