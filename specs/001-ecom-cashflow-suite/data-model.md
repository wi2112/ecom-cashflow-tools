# Data Model: E-Commerce Unit Economics & Cashflow Calculator Suite

**Feature**: `001-ecom-cashflow-suite` | **Date**: 2026-12-30

All entities are pure, immutable-style client-side data structures exchanged between the UI controllers and the pure calculation engine (`public/assets/js/engine/`). No server database or external persistence is used.

## Shared Value Types

### `CurrencyCode`
- Allowed enum values: `'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD'`
- Default: `'USD'`
- Metadata per code: `symbol` (`$`, `€`, `£`, `C$`, `A$`), `locale` (`en-US`, `de-DE`/`en-IE`, `en-GB`, `en-CA`, `en-AU` formatted consistently in `en-US` number grouping with currency prefix for English readability), `decimals: 2`.

### `CalculationWarning`
- `code`: string enum (`INVALID_INPUT`, `UNPROFITABLE_BEFORE_ADS`, `LOW_MARGIN`, `CASH_CRUNCH`, `NEGATIVE_UNIT_ECONOMICS`, `FAVORABLE_NEGATIVE_CCC`, `ALREADY_BELOW_FLOOR`, `MARGIN_DANGER_ZONE`, `TARGET_PRICE_BELOW_COST`)
- `severity`: `'error' | 'warning' | 'info'`
- `message`: plain-English explanation actionable by a seller
- `field`: optional input field identifier for inline validation highlighting

---

## Entity 1: `ChannelFeePreset`

Editable static reference configuration for e-commerce channels.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| `id` | enum | `'shopify' \| 'amazon_fba' \| 'etsy' \| 'tiktok_shop' \| 'custom'` | Unique preset identifier |
| `label` | string | non-empty | Display name shown in preset selector |
| `channelFeePct` | number | `0 <= v < 100` | Default platform referral/transaction fee % |
| `paymentFeePct` | number | `0 <= v < 100` | Default payment gateway fee % |
| `paymentFixedFee` | number | `>= 0` | Default fixed per-order payment/listing fee |
| `defaultShippingCost` | number | `>= 0` | Representative shipping/fulfillment estimate |
| `notes` | string | non-empty | Plain-English explanation clarifying estimate status |

---

## Entity 2: `RoasMarginScenario` & `RoasMarginResult` (User Story 1)

### Inputs (`RoasMarginScenario`)

| Field | Type | Constraints | Default (Sample) |
|-------|------|-------------|------------------|
| `presetId` | `ChannelFeePreset.id` | enum | `'shopify'` |
| `sellingPrice` | number | `> 0` | `49.99` |
| `landedUnitCost` | number | `>= 0` | `12.75` |
| `shippingFulfillmentCost` | number | `>= 0` | `6.50` |
| `channelFeePct` | number | `0 <= v < 100` | `0` |
| `paymentFeePct` | number | `0 <= v < 100` | `2.9` |
| `paymentFixedFee` | number | `>= 0` | `0.30` |
| `otherVariableCost` | number | `>= 0` | `0.75` |
| `returnRatePct` | number | `0 <= v < 100` | `5` |
| `advancedEnabled` | boolean | boolean | `false` |
| `restockableReturnPct` | number | `0 <= v <= 100` (active when `advancedEnabled`) | `50` |
| `returnShippingCost` | number | `>= 0` (active when `advancedEnabled`) | `5.50` |
| `paymentFeeNonRefundable` | boolean | boolean (active when `advancedEnabled`) | `true` |
| `adInputMode` | enum | `'roas' \| 'cpa'` | `'roas'` |
| `currentRoas` | number | `> 0` (when `adInputMode === 'roas'`) | `3.0` |
| `currentCpa` | number | `>= 0` (when `adInputMode === 'cpa'`) | `16.66` |

### Outputs (`RoasMarginResult`)
- `valid`: boolean
- `grossRevenue`: number
- `refundDeduction`: number
- `netRevenue`: number (Return-adjusted retained revenue per gross order)
- `breakdown`: itemized costs (`effectiveCogs`, `outboundShipping`, `returnHandlingCost`, `channelFee`, `paymentFee`, `otherVariableCost`, `totalVariableCost`)
- `contributionMargin`: number (`netRevenue - totalVariableCost`)
- `contributionMarginPctOfGross`: number
- `contributionMarginPctOfNet`: number
- `isProfitableBeforeAds`: boolean
- `breakEvenCpa`: number | null
- `breakEvenRoas`: number | null
- `actualAdSpend`: number | null
- `effectiveRoas`: number | null
- `netProfitPerOrder`: number | null
- `netMarginPctOfGross`: number | null
- `netMarginPctOfNet`: number | null
- `sensitivityRows`: array of `{ roas, cpa, netProfitPerOrder, netMarginPctOfNet, status: 'loss' | 'breakeven' | 'profit' }`
- `warnings`: `CalculationWarning[]`

---

## Entity 3: `LandedCostScenario` & `LandedCostResult` (User Story 2)

### Inputs (`LandedCostScenario`)

| Field | Type | Constraints | Default (Sample) |
|-------|------|-------------|------------------|
| `reportingCurrency` | `CurrencyCode` | enum | `'USD'` |
| `useSupplierFx` | boolean | boolean | `false` |
| `supplierCurrency` | string | 3–5 uppercase chars | `'CNY'` |
| `exchangeRate` | number | `> 0` when `useSupplierFx` (`1 reporting = X supplier`) | `7.25` |
| `orderQuantity` | number | integer `>= 1` | `1000` |
| `factoryUnitCost` | number | `>= 0` (in supplier currency if `useSupplierFx`) | `8.50` |
| `originInspectionFees` | number | `>= 0` (in supplier currency if `useSupplierFx`) | `350` |
| `freightMode` | enum | `'ocean' \| 'air'` | `'ocean'` |
| `internationalFreight` | number | `>= 0` | `1850` |
| `cargoInsurance` | number | `>= 0` | `150` |
| `advancedEnabled` | boolean | boolean | `false` |
| `dutyBase` | enum | `'FOB' \| 'CIF'` (defaults to `'FOB'`, switchable in Advanced) | `'FOB'` |
| `customsDutyRatePct` | number | `0 <= v <= 100` | `12.5` |
| `customsBrokeragePortFees` | number | `>= 0` | `550` |
| `domestic3plReceivingFees` | number | `>= 0` | `600` |
| `defectShrinkagePct` | number | `0 <= v < 100` | `2` |
| `targetSellingPrice` | number | `>= 0` (`0` disables margin preview) | `49.99` |

### Outputs (`LandedCostResult`)
- `valid`: boolean
- `factorySubtotalSupplier`: number | null (non-null when `useSupplierFx`)
- `originFeesSupplier`: number | null (non-null when `useSupplierFx`)
- `fobValue`: number
- `cifValue`: number
- `effectiveDutyBase`: `'FOB' | 'CIF'`
- `customsValuationBase`: number
- `customsDutyTotal`: number
- `totalShipmentCost`: number
- `sellableUnits`: number
- `rawCostPerOrderedUnit`: number
- `landedCostPerSellableUnit`: number
- `defectCostImpactPerUnit`: number
- `factoryUnitCostReporting`: number
- `landedCostMultiplier`: number | null
- `lineItems`: array of 7 `{ key, label, total, perSellableUnit, sharePct }` summing exactly to `totalShipmentCost`, `landedCostPerSellableUnit`, and `100%`
- `grossProfitPreview`: number | null
- `grossMarginPreviewPct`: number | null
- `warnings`: `CalculationWarning[]`

---

## Entity 4: `CashflowCccScenario` & `CashflowCccResult` (User Story 3)

### Inputs (`CashflowCccScenario`)

| Field | Type | Constraints | Default (Sample) |
|-------|------|-------------|------------------|
| `monthlyUnitSales` | number | `>= 1` | `600` |
| `monthlyGrowthRatePct` | number | `-50 <= v <= 100` | `12` |
| `landedUnitCost` | number | `> 0` | `12.75` |
| `sellingPrice` | number | `> 0` | `49.99` |
| `variableSellingCostPerUnit` | number | `>= 0` (fulfillment + channel + payment + ad CPA) | `22.00` |
| `supplierDepositPct` | number | `0 <= v <= 100` | `30` |
| `supplierBalanceTiming` | enum | `'at_shipment' \| 'net_terms'` | `'at_shipment'` |
| `supplierCreditDays` | number | `0 <= v <= 180` (used when `net_terms`) | `30` |
| `leadTimeDays` | number | `0 <= v <= 180` | `45` |
| `inventoryHoldingDays` | number | `0 <= v <= 365` (DIO) | `60` |
| `payoutDelayDays` | number | `0 <= v <= 120` (DSO) | `14` |
| `safetyStockDays` | number | `0 <= v <= 180` | `14` |
| `monthlyFixedOverhead` | number | `>= 0` | `3500` |
| `startingCash` | number | `>= 0` | `20000` |

### Outputs (`CashflowCccResult`)
- `valid`: boolean
- `dioDays`: number
- `dsoDays`: number
- `effectiveDpoDays`: number
- `cccDays`: number (`dioDays + dsoDays - effectiveDpoDays`)
- `dailyDemandMonth1`: number
- `safetyStockUnits`: number
- `reorderPointUnits`: number
- `unitContributionBeforeFixed`: number
- `unitNetMarginBeforeFixed`: number (`sellingPrice - variableSellingCostPerUnit - landedUnitCost`)
- `months`: 12 rows of `{ month, unitsSold, grossRevenue, cashInflows, inventoryOutflows, fixedOverhead, netCashFlow, endingCash, endingInventoryUnits, unitsOrdered }`
- `lowestCashBalance`: number
- `lowestCashMonth`: number (`0` = starting, `1..12` = month index)
- `endingCashMonth12`: number
- `peakCashRequirement`: number (`max(0, startingCash - lowestCashBalance)`)
- `workingCapitalBufferNeeded`: number (`lowestCashBalance < 0 ? abs(lowestCashBalance) : 0`)
- `cashCrunchDetected`: boolean
- `warnings`: `CalculationWarning[]`

---

## Entity 5: `PromoDiscountScenario` & `PromoDiscountResult` (User Story 4)

### Inputs (`PromoDiscountScenario`)

| Field | Type | Constraints | Default (Sample) |
|-------|------|-------------|------------------|
| `regularPrice` | number | `> 0` | `59.99` |
| `landedUnitCost` | number | `>= 0` | `14.00` |
| `shippingFulfillmentCost` | number | `>= 0` | `6.50` |
| `variableFeePct` | number | `0 <= v < 100` | `2.9` |
| `fixedTransactionFee` | number | `>= 0` | `0.30` |
| `adCpaPerOrder` | number | `>= 0` | `12.00` |
| `minProfitFloorMode` | enum | `'margin_pct' \| 'fixed_amount'` | `'margin_pct'` |
| `minProfitFloorValue` | number | `>= 0` (`< 100` when `margin_pct`) | `0` |
| `promoType` | enum | `'percent_off' \| 'fixed_off' \| 'bundle'` | `'percent_off'` |
| `proposedDiscountPct` | number | `0 <= v < 100` (when `percent_off`) | `20` |
| `proposedFixedOff` | number | `>= 0` (when `fixed_off`) | `10.00` |
| `bundleBuyQty` | number | integer `>= 2` (when `bundle`) | `2` |
| `bundleOfferPrice` | number | `> 0` (when `bundle`) | `99.99` |
| `bundleExtraShippingPerUnit` | number | `>= 0` (when `bundle`) | `1.50` |

### Outputs (`PromoDiscountResult`)
- `valid`: boolean
- `baseline`: `{ price, variableFee, totalCost, contributionMargin, marginPct }`
- `maxSafe`: `{ minSafePrice, maxSafeDiscountAmount, maxSafeDiscountPct, floorReachable, alreadyBelowFloor }`
- `promo`: `{ units, orderPrice, effectiveDiscountPct, cogs, shipping, variableFee, adCpa, totalCost, contributionPerOrder, contributionPerUnit, marginPct }`
- `requiredVolumeLiftPct`: number | null (percentage increase in unit volume required to match baseline total contribution profit; `null` if baseline or promo profit per unit `<= 0`)
- `profitDeltaPerUnit`: number (`promo.contributionPerUnit - baseline.contributionMargin`)
- `inDangerZone`: boolean
- `isLossPerSale`: boolean
- `warnings`: `CalculationWarning[]`

---

## Entity 6: Browser Local Persistence Schema (`localStorage`)

- Keys:
  - `ecom_cashflow_v1_currency`: `CurrencyCode`
  - `ecom_cashflow_v1_state_roas`: JSON-serialized `RoasMarginScenario`
  - `ecom_cashflow_v1_state_landed`: JSON-serialized `LandedCostScenario`
  - `ecom_cashflow_v1_state_cashflow`: JSON-serialized `CashflowCccScenario`
  - `ecom_cashflow_v1_state_promo`: JSON-serialized `PromoDiscountScenario`
  - `ecom_cashflow_v1_handoff`: `{ target: 'roas' | 'cashflow' | 'promo', landedUnitCost: number, reportingCurrency: CurrencyCode, timestamp: number }` (deleted immediately after consumption)
- Privacy invariant: Zero keys are ever transmitted over HTTP or placed in URL query strings.
