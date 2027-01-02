/**
 * Pure stateless Import Landed Cost calculation engine.
 * Supports FOB (default US CBP) vs CIF (EU/UK) customs valuation and manual supplier FX conversion.
 */

import { formatCurrency, formatPercent, isFiniteNumber, normalizeCurrencyCode } from './currency.js';

export const SOURCING_PRESETS = Object.freeze({
  china_standard: Object.freeze({
    id: 'china_standard',
    label: 'China Standard (25% Duty)',
    orderQuantity: 1000,
    factoryUnitCost: 8.50,
    originInspectionFees: 350,
    freightMode: 'ocean',
    internationalFreight: 1850,
    cargoInsurance: 150,
    customsDutyRatePct: 25,
    customsBrokeragePortFees: 550,
    domestic3plReceivingFees: 600,
    defectShrinkagePct: 2,
    targetSellingPrice: 49.99,
  }),
  china_tariff_shock: Object.freeze({
    id: 'china_tariff_shock',
    label: 'China Tariff Shock (145%)',
    orderQuantity: 1000,
    factoryUnitCost: 8.50,
    originInspectionFees: 350,
    freightMode: 'ocean',
    internationalFreight: 1850,
    cargoInsurance: 150,
    customsDutyRatePct: 145,
    customsBrokeragePortFees: 550,
    domestic3plReceivingFees: 600,
    defectShrinkagePct: 2,
    targetSellingPrice: 49.99,
  }),
  vietnam_shift: Object.freeze({
    id: 'vietnam_shift',
    label: 'Vietnam / SEA Shift (10%)',
    orderQuantity: 1000,
    factoryUnitCost: 10.20,
    originInspectionFees: 400,
    freightMode: 'ocean',
    internationalFreight: 1950,
    cargoInsurance: 150,
    customsDutyRatePct: 10,
    customsBrokeragePortFees: 550,
    domestic3plReceivingFees: 600,
    defectShrinkagePct: 2,
    targetSellingPrice: 49.99,
  }),
});

export const DEFAULT_LANDED_COST_SCENARIO = Object.freeze({
  reportingCurrency: 'USD',
  useSupplierFx: false,
  supplierCurrency: 'CNY',
  exchangeRate: 7.25,
  orderQuantity: 1000,
  factoryUnitCost: 8.50,
  originInspectionFees: 350,
  freightMode: 'ocean',
  internationalFreight: 1850,
  cargoInsurance: 150,
  advancedEnabled: false,
  dutyBase: 'FOB',
  customsDutyRatePct: 12.5,
  customsBrokeragePortFees: 550,
  domestic3plReceivingFees: 600,
  defectShrinkagePct: 2,
  targetSellingPrice: 49.99,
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

  if (!isFiniteNumber(input.orderQuantity) || input.orderQuantity < 1 || !Number.isInteger(input.orderQuantity)) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'orderQuantity',
      message: 'Order quantity must be a whole number of at least 1 unit.',
    });
  }

  checkNonNeg(input.factoryUnitCost, 'factoryUnitCost', 'Factory unit cost');
  checkNonNeg(input.originInspectionFees, 'originInspectionFees', 'Origin/inspection fees');
  checkNonNeg(input.internationalFreight, 'internationalFreight', 'International freight');
  checkNonNeg(input.cargoInsurance, 'cargoInsurance', 'Cargo insurance');
  checkNonNeg(input.customsBrokeragePortFees, 'customsBrokeragePortFees', 'Brokerage & port fees');
  checkNonNeg(input.domestic3plReceivingFees, 'domestic3plReceivingFees', 'Domestic delivery & 3PL receiving');
  checkNonNeg(input.targetSellingPrice, 'targetSellingPrice', 'Target selling price');

  if (!isFiniteNumber(input.customsDutyRatePct) || input.customsDutyRatePct < 0 || input.customsDutyRatePct > 300) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'customsDutyRatePct',
      message: 'Customs duty/tariff rate must be between 0% and 300% (supports stacked Section 301 & reciprocal tariffs).',
    });
  }

  if (!isFiniteNumber(input.defectShrinkagePct) || input.defectShrinkagePct < 0 || input.defectShrinkagePct >= 100) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'defectShrinkagePct',
      message: 'Defect/shrinkage rate must be between 0% and 99.99% (100% defects leaves zero sellable units).',
    });
  }

  if (input.useSupplierFx && (!isFiniteNumber(input.exchangeRate) || input.exchangeRate <= 0)) {
    warnings.push({
      code: 'INVALID_INPUT',
      severity: 'error',
      field: 'exchangeRate',
      message: 'Manual exchange rate must be greater than 0.',
    });
  }

  return warnings;
}

export function calculateLandedCost(rawInput) {
  const input = {
    ...DEFAULT_LANDED_COST_SCENARIO,
    ...rawInput,
    reportingCurrency: normalizeCurrencyCode(rawInput?.reportingCurrency ?? DEFAULT_LANDED_COST_SCENARIO.reportingCurrency),
  };
  const warnings = validateInput(input);

  if (warnings.some((w) => w.severity === 'error')) {
    return {
      valid: false,
      factorySubtotalSupplier: null,
      originFeesSupplier: null,
      fobValue: null,
      cifValue: null,
      effectiveDutyBase: 'FOB',
      customsValuationBase: null,
      customsDutyTotal: null,
      totalShipmentCost: null,
      sellableUnits: null,
      rawCostPerOrderedUnit: null,
      landedCostPerSellableUnit: null,
      defectCostImpactPerUnit: null,
      factoryUnitCostReporting: null,
      landedCostMultiplier: null,
      lineItems: [],
      tariffStressRows: [],
      grossProfitPreview: null,
      grossMarginPreviewPct: null,
      warnings,
    };
  }

  const fxDivisor = input.useSupplierFx ? input.exchangeRate : 1;
  const factorySubtotalSupplier = input.useSupplierFx ? input.orderQuantity * input.factoryUnitCost : null;
  const originFeesSupplier = input.useSupplierFx ? input.originInspectionFees : null;

  const factoryUnitCostReporting = input.factoryUnitCost / fxDivisor;
  const factorySubtotal = (input.orderQuantity * input.factoryUnitCost) / fxDivisor;
  const originFees = input.originInspectionFees / fxDivisor;

  const fobValue = factorySubtotal + originFees;
  const cifValue = fobValue + input.internationalFreight + input.cargoInsurance;

  const effectiveDutyBase = input.advancedEnabled && input.dutyBase === 'CIF' ? 'CIF' : 'FOB';
  const customsValuationBase = effectiveDutyBase === 'CIF' ? cifValue : fobValue;
  const customsDutyTotal = customsValuationBase * (input.customsDutyRatePct / 100);

  const totalExDuty =
    factorySubtotal +
    originFees +
    input.internationalFreight +
    input.cargoInsurance +
    input.customsBrokeragePortFees +
    input.domestic3plReceivingFees;

  const totalShipmentCost = totalExDuty + customsDutyTotal;

  const sellableUnits = input.orderQuantity * (1 - input.defectShrinkagePct / 100);
  const rawCostPerOrderedUnit = totalShipmentCost / input.orderQuantity;
  const landedCostPerSellableUnit = totalShipmentCost / sellableUnits;
  const defectCostImpactPerUnit = landedCostPerSellableUnit - rawCostPerOrderedUnit;
  const landedCostMultiplier =
    factoryUnitCostReporting > 0 ? landedCostPerSellableUnit / factoryUnitCostReporting : null;

  const rawLines = [
    { key: 'factory', label: 'Factory Product Cost', total: factorySubtotal },
    { key: 'origin', label: 'Origin, Inspection & Tooling', total: originFees },
    {
      key: 'freight',
      label: input.freightMode === 'air' ? 'International Air Freight' : 'International Ocean Freight',
      total: input.internationalFreight,
    },
    { key: 'insurance', label: 'Cargo Insurance', total: input.cargoInsurance },
    { key: 'duties', label: `Customs Duties & Tariffs (${effectiveDutyBase})`, total: customsDutyTotal },
    { key: 'brokerage', label: 'Brokerage, Port & Drayage Fees', total: input.customsBrokeragePortFees },
    { key: 'receiving', label: 'Domestic Delivery & 3PL Receiving', total: input.domestic3plReceivingFees },
  ];

  const lineItems = rawLines.map((item) => ({
    ...item,
    perSellableUnit: item.total / sellableUnits,
    sharePct: totalShipmentCost > 0 ? (item.total / totalShipmentCost) * 100 : 0,
  }));

  let grossProfitPreview = null;
  let grossMarginPreviewPct = null;
  if (input.targetSellingPrice > 0) {
    grossProfitPreview = input.targetSellingPrice - landedCostPerSellableUnit;
    grossMarginPreviewPct = (grossProfitPreview / input.targetSellingPrice) * 100;
    if (grossProfitPreview <= 0) {
      warnings.push({
        code: 'TARGET_PRICE_BELOW_COST',
        severity: 'warning',
        message: 'True landed cost meets or exceeds your target retail price before channel, shipping, and ad costs.',
      });
    }
  }

  if (input.customsDutyRatePct >= 50) {
    const dutyPerUnit = customsDutyTotal / sellableUnits;
    const dutyShare = totalShipmentCost > 0 ? (customsDutyTotal / totalShipmentCost) * 100 : 0;
    warnings.push({
      code: 'HIGH_TARIFF_EXPOSURE',
      severity: 'warning',
      message: `High stacked tariff (${input.customsDutyRatePct}%): customs duties add ${formatCurrency(dutyPerUnit, input.reportingCurrency)}/unit (${formatPercent(dutyShare, 1)} of total landed cost). Check the Tariff Stress-Test below for retail price recovery.`,
    });
  }

  // Tariff Shock Stress-Test Matrix (0% to 145%+ stacked rates + current active rate)
  const presetRates = [0, 10, 25, 54, 100, 145];
  const mergedRates = [input.customsDutyRatePct];
  for (const r of presetRates) {
    if (Math.abs(r - input.customsDutyRatePct) > 0.05) {
      mergedRates.push(r);
    }
  }
  mergedRates.sort((a, b) => a - b);

  const tariffStressRows = mergedRates.map((tariffRatePct) => {
    const dutyTotal = customsValuationBase * (tariffRatePct / 100);
    const shipmentTotal = totalExDuty + dutyTotal;
    const landedPerUnit = shipmentTotal / sellableUnits;
    const dutyPerUnit = dutyTotal / sellableUnits;
    const deltaVsCurrentPerUnit = landedPerUnit - landedCostPerSellableUnit;
    const grossMarginPct =
      input.targetSellingPrice > 0
        ? ((input.targetSellingPrice - landedPerUnit) / input.targetSellingPrice) * 100
        : null;
    const priceToKeepDollarProfit =
      input.targetSellingPrice > 0 && grossProfitPreview !== null && grossProfitPreview > 0
        ? landedPerUnit + grossProfitPreview
        : null;
    const isCurrent = Math.abs(tariffRatePct - input.customsDutyRatePct) <= 0.05;
    let status = 'neutral';
    if (grossMarginPct !== null) {
      if (grossMarginPct <= 0) status = 'loss';
      else if (grossMarginPct < 40) status = 'danger';
      else if (grossMarginPct < 65) status = 'warn';
      else status = 'safe';
    }
    return {
      tariffRatePct,
      dutyTotal,
      dutyPerUnit,
      shipmentTotal,
      landedPerUnit,
      deltaVsCurrentPerUnit,
      grossMarginPct,
      priceToKeepDollarProfit,
      isCurrent,
      status,
    };
  });

  return {
    valid: true,
    factorySubtotalSupplier,
    originFeesSupplier,
    fobValue,
    cifValue,
    effectiveDutyBase,
    customsValuationBase,
    customsDutyTotal,
    totalShipmentCost,
    sellableUnits,
    rawCostPerOrderedUnit,
    landedCostPerSellableUnit,
    defectCostImpactPerUnit,
    factoryUnitCostReporting,
    landedCostMultiplier,
    lineItems,
    tariffStressRows,
    grossProfitPreview,
    grossMarginPreviewPct,
    warnings,
  };
}
