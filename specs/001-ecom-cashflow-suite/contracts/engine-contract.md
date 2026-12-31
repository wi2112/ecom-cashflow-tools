# Interface Contracts: Calculation Engine, UI Export & Cross-Tool Handoff

**Feature**: `001-ecom-cashflow-suite` | **Date**: 2026-12-30

## 1. Pure Calculation Engine Module Contract (`public/assets/js/engine/`)

Every exported calculation function MUST:
1. Be 100% pure (zero DOM access, zero `window`/`localStorage` access, zero network calls, zero input mutation).
2. Accept a plain scenario input object matching `data-model.md`.
3. Validate bounds before computing; when invalid, return `{ valid: false, warnings: [...] }` with nullified dependent metrics rather than throwing unhandled exceptions or producing `NaN`/`Infinity`.
4. Keep full floating-point precision internally (no mid-formula rounding); formatting/rounding occurs exclusively in `currency.js` / UI display functions.

### Exported Function Signatures

- `calculateRoasMargin(input: RoasMarginScenario): RoasMarginResult` (`engine/roasMargin.js`)
- `calculateLandedCost(input: LandedCostScenario): LandedCostResult` (`engine/landedCost.js`)
- `simulateCashflowCcc(input: CashflowCccScenario): CashflowCccResult` (`engine/cashflowCcc.js`)
- `calculatePromoDiscount(input: PromoDiscountScenario): PromoDiscountResult` (`engine/promoDiscount.js`)
- `CHANNEL_PRESETS` & `getChannelPreset(id)` (`engine/presets.js`)
- `CURRENCIES`, `formatCurrency(value, code)`, `formatPercent(value, decimals)`, `formatNumber(value, decimals)` (`engine/currency.js`)

## 2. Export & Sharing Contract (`public/assets/js/ui/export.js`)

Every calculator page exposes three 100% free, client-side actions:
- `copySummaryText(title, rows)`: Writes a clean Markdown/plain-text executive summary to clipboard (using `navigator.clipboard.writeText` with textarea fallback) and returns `{ ok: boolean }`.
- `downloadCsv(filename, headers, rows)`: Generates an RFC-4180-escaped UTF-8 CSV file with BOM (`\uFEFF`) via client-side `Blob` URL and triggers browser download.
- `triggerPrintPdf()`: Invokes `window.print()` styled by `@media print` rules that hide navigation, ad zones, and action buttons so the output reads cleanly as a one-page financial report.

## 3. Cross-Tool Landed Cost Handoff Contract (`public/assets/js/ui/storage.js`)

- `sendLandedCostHandoff(targetTool, landedUnitCost, reportingCurrency)`: Stores a one-time handoff payload in `localStorage` under `ecom_cashflow_v1_handoff` and navigates to the destination calculator page (`../break-even-roas/`, `../max-safe-discount/`, or `../inventory-cashflow-ccc/`).
- `consumeLandedCostHandoff(currentTool)`: On page load, reads and immediately deletes `ecom_cashflow_v1_handoff` if `target === currentTool`, applying `landedUnitCost` (rounded to 2 decimal places for input clarity) and `reportingCurrency`, and returning a confirmation banner message.

## 4. Static Route & SEO Contract (`public/`)

| Route | HTML File | Purpose |
|-------|-----------|---------|
| `/` | `public/index.html` | Suite Hub landing page with 4 calculator cards & workflow guide |
| `/break-even-roas/` | `public/break-even-roas/index.html` | Break-Even ROAS & Net Margin Calculator + Formula Guide + FAQs |
| `/import-landed-cost/` | `public/import-landed-cost/index.html` | Import Landed Cost Calculator + Formula Guide + FAQs |
| `/inventory-cashflow-ccc/` | `public/inventory-cashflow-ccc/index.html` | Inventory Cashflow & CCC Simulator + Formula Guide + FAQs |
| `/max-safe-discount/` | `public/max-safe-discount/index.html` | Max Safe Discount & Promo Margin Calculator + Formula Guide + FAQs |
| `/disclaimer/` | `public/disclaimer/index.html` | Financial, Tax & Customs Educational Estimate Disclaimer |
| `/privacy/` | `public/privacy/index.html` | 100% Client-Side Privacy Policy & Cookie/Ad Disclosure |
| `/terms/` | `public/terms/index.html` | Terms of Use |
| `/about/` | `public/about/index.html` | About the Toolkit, Methodology & Contact |

Every page MUST define: `<meta name="viewport" content="width=device-width, initial-scale=1">`, unique `<title>`, unique `<meta name="description">`, `<link rel="canonical">`, semantic `<header>`/`<main>`/`<footer>`, and consistent navigation links. Every calculator page MUST additionally include JSON-LD `WebApplication` and `FAQPage` structured data plus an inline educational-estimate disclaimer.
