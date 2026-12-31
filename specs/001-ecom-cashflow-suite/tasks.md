---

description: "Actionable dependency-ordered task list for E-Commerce Unit Economics & Cashflow Calculator Suite"
---

# Tasks: E-Commerce Unit Economics & Cashflow Calculator Suite

**Input**: Design documents from `/specs/001-ecom-cashflow-suite/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `contracts/engine-contract.md`, `quickstart.md`

**Tests**: Required by Constitution Principle II (Pure Calculation Engine & Test-First Verification — NON-NEGOTIABLE). Benchmark fixtures and unit verification tests are written before/alongside pure engine modules.

**Organization**: Tasks are grouped by user story so each calculator and suite layer can be implemented and validated independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story label (`US1`, `US2`, `US3`, `US4`, `US5`)
- Every task includes exact repository file paths and cites constrained fields in `data-model.md`.

---

## Phase 1: Setup (Shared Project Structure)

**Purpose**: Establish static web root, test directory, and clean repository ignore/deploy scaffolding.

- [X] T001 Verify `.gitignore` covers OS/editor/temp/Python cache patterns and initialize static directories `public/` (`assets/css`, `assets/js/engine`, `assets/js/ui`, `assets/js/pages`, tool & compliance folders) and `tests/fixtures/`
- [X] T002 [P] Create search crawler and static route manifest files `public/robots.txt`, `public/sitemap.xml`, and `public/404.html`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared design system, formatting/currency primitives, browser persistence/handoff, free exports, SVG chart renderer, monetization config, and shared benchmark fixtures required by all four calculators.

- [X] T003 [P] Implement reporting currency metadata (`USD`, `EUR`, `GBP`, `CAD`, `AUD`) and display formatters (`formatCurrency`, `formatPercent`, `formatNumber`) respecting `data-model.md` (`CurrencyCode`) in `public/assets/js/engine/currency.js`
- [X] T004 [P] Implement editable marketplace fee presets (`shopify`, `amazon_fba`, `etsy`, `tiktok_shop`, `custom`) respecting `data-model.md` (`ChannelFeePreset.id`, `ChannelFeePreset.channelFeePct`, `ChannelFeePreset.paymentFeePct`, `ChannelFeePreset.paymentFixedFee`, `ChannelFeePreset.defaultShippingCost`, `ChannelFeePreset.notes`) in `public/assets/js/engine/presets.js`
- [X] T005 [P] Implement client-side local persistence, clear/reset helpers, and ephemeral Landed Cost cross-tool handoff (`ecom_cashflow_v1_*` keys) respecting `data-model.md` (`Browser Local Persistence Schema`) in `public/assets/js/ui/storage.js`
- [X] T006 [P] Implement 100% free client-side export utilities (`copySummaryText`, RFC-4180 `downloadCsv`, `triggerPrintPdf`) per `contracts/engine-contract.md` in `public/assets/js/ui/export.js`
- [X] T007 [P] Implement pure accessible responsive SVG chart renderers (stacked unit-cost breakdown bar and 12-month Cashflow & Cash Trough chart) in `public/assets/js/ui/charts.js`
- [X] T008 [P] Implement config-togglable AdSense placement manager (`adsEnabled: false` default) and FTC-disclosed contextual seller resources helper in `public/assets/js/ui/monetization.js`
- [X] T009 [P] Implement shared site navigation drawer, reporting currency switcher sync, toast notifications, and disclaimer injection helper in `public/assets/js/ui/chrome.js`
- [X] T010 [P] Author banker-grade design system stylesheet with mobile-first 360px+ responsive layout, light financial aesthetic, accessible focus states, SVG styles, and clean `@media print` report rules in `public/assets/css/styles.css`
- [X] T011 Author shared hand-verified benchmark fixtures (normal profitable, thin-margin/warning, and extreme boundary scenarios for all 4 calculators) in `tests/fixtures/benchmarks.json`
- [X] T012 Author browser ES-module unit test runner executing `public/assets/js/engine/*.js` against `tests/fixtures/benchmarks.json` (asserting `±$0.01`, `±0.01%`, and zero `NaN`/`Infinity`) in `tests/engine-test-runner.html`
- [X] T013 Author independent Python `Decimal` financial oracle and static SEO/link/privacy audit test suite in `tests/test_site_and_oracle.py`

**Checkpoint**: Shared infrastructure, design system, and test harnesses are ready; all four calculator stories can proceed cleanly.

---

## Phase 3: User Story 1 - Break-Even ROAS & Net Margin Calculator (Priority: P1) 🎯 MVP

**Goal**: Enable sellers on Shopify, Amazon FBA, Etsy, and TikTok Shop US to compute exact return-adjusted Contribution Margin, Break-Even ROAS, Break-Even CPA, Net Profit, itemized breakdown, and ROAS sensitivity matrix with optional Advanced Accounting.

**Independent Test**: Load `/break-even-roas/`, switch marketplace presets, toggle Advanced Accounting return overrides, verify negative-margin warning state, and verify `calculateRoasMargin` matches all US1 benchmark fixtures within `±$0.01` / `±0.01%`.

- [X] T014 [P] [US1] Implement pure stateless `calculateRoasMargin` calculation engine enforcing all input bounds from `data-model.md` (`RoasMarginScenario.presetId`, `RoasMarginScenario.sellingPrice`, `RoasMarginScenario.landedUnitCost`, `RoasMarginScenario.shippingFulfillmentCost`, `RoasMarginScenario.channelFeePct`, `RoasMarginScenario.paymentFeePct`, `RoasMarginScenario.paymentFixedFee`, `RoasMarginScenario.otherVariableCost`, `RoasMarginScenario.returnRatePct`, `RoasMarginScenario.advancedEnabled`, `RoasMarginScenario.restockableReturnPct`, `RoasMarginScenario.returnShippingCost`, `RoasMarginScenario.paymentFeeNonRefundable`, `RoasMarginScenario.adInputMode`, `RoasMarginScenario.currentRoas`, `RoasMarginScenario.currentCpa`) in `public/assets/js/engine/roasMargin.js`
- [X] T015 [P] [US1] Build pre-rendered SEO-ready Break-Even ROAS & Net Margin page with pre-filled sample inputs, preset selector, expandable Advanced Accounting controls, results dashboard, breakdown/sensitivity containers, plain-English formula guide, worked example, 5 FAQs, JSON-LD (`WebApplication` + `FAQPage`), and financial disclaimer in `public/break-even-roas/index.html`
- [X] T016 [US1] Implement Break-Even ROAS DOM controller wiring live recalculation, preset switching, local session save/reset, Landed Cost handoff consumption, SVG breakdown bar, Copy/CSV/Print exports, and inline validation in `public/assets/js/pages/roas.js`

**Checkpoint**: User Story 1 is independently functional, verified, and exportable.

---

## Phase 4: User Story 2 - Import Landed Cost Calculator (Priority: P1)

**Goal**: Enable importers to compute exact Total Shipment Cost, True Landed Cost per Sellable Unit, Landed Cost Multiplier, defect impact, FOB vs. CIF customs duty, optional manual supplier-currency FX conversion, itemized cost shares, and one-click handoff to downstream tools.

**Independent Test**: Load `/import-landed-cost/`, test FOB vs. CIF toggle in Advanced Accounting, test manual CNY→USD FX conversion, verify 7-line itemized breakdown sums to 100%, test "Use Landed Cost in Break-Even ROAS / Max Safe Discount / Inventory Cashflow" handoff, and confirm all US2 benchmark fixtures pass.

- [X] T017 [P] [US2] Implement pure stateless `calculateLandedCost` calculation engine enforcing all input bounds from `data-model.md` (`LandedCostScenario.reportingCurrency`, `LandedCostScenario.useSupplierFx`, `LandedCostScenario.supplierCurrency`, `LandedCostScenario.exchangeRate`, `LandedCostScenario.orderQuantity`, `LandedCostScenario.factoryUnitCost`, `LandedCostScenario.originInspectionFees`, `LandedCostScenario.freightMode`, `LandedCostScenario.internationalFreight`, `LandedCostScenario.cargoInsurance`, `LandedCostScenario.advancedEnabled`, `LandedCostScenario.dutyBase`, `LandedCostScenario.customsDutyRatePct`, `LandedCostScenario.customsBrokeragePortFees`, `LandedCostScenario.domestic3plReceivingFees`, `LandedCostScenario.defectShrinkagePct`, `LandedCostScenario.targetSellingPrice`) in `public/assets/js/engine/landedCost.js`
- [X] T018 [P] [US2] Build pre-rendered SEO-ready Import Landed Cost page with manual supplier FX panel, Ocean/Air mode selector, expandable Advanced Accounting FOB/CIF toggle, one-click cross-tool handoff buttons, formula guide, worked example, 5 FAQs, JSON-LD (`WebApplication` + `FAQPage`), and financial disclaimer in `public/import-landed-cost/index.html`
- [X] T019 [US2] Implement Import Landed Cost DOM controller wiring live FX conversion preview, FOB/CIF switching, SVG cost-share chart, itemized breakdown table, one-click handoff actions, local save/reset, and Copy/CSV/Print exports in `public/assets/js/pages/landed-cost.js`

**Checkpoint**: User Story 2 is independently functional and seamlessly chains into US1, US3, and US4.

---

## Phase 5: User Story 3 - Inventory Cashflow & Cash Conversion Cycle (CCC) Simulator (Priority: P2)

**Goal**: Enable scaling sellers to compute CCC (`DIO + DSO - DPO`), Reorder Point, Safety Stock, 12-month cashflow projection chart and table, Peak Cash Requirement, Working Capital Buffer, and Cash Crunch alerts.

**Independent Test**: Load `/inventory-cashflow-ccc/`, simulate a scaling deposit-terms cash crunch and a favorable negative-CCC Net-Terms scenario, verify SVG timeline and 12-month table reconcile, and confirm all US3 benchmark fixtures pass.

- [X] T020 [P] [US3] Implement pure stateless `simulateCashflowCcc` calculation engine enforcing all input bounds from `data-model.md` (`CashflowCccScenario.monthlyUnitSales`, `CashflowCccScenario.monthlyGrowthRatePct`, `CashflowCccScenario.landedUnitCost`, `CashflowCccScenario.sellingPrice`, `CashflowCccScenario.variableSellingCostPerUnit`, `CashflowCccScenario.supplierDepositPct`, `CashflowCccScenario.supplierBalanceTiming`, `CashflowCccScenario.supplierCreditDays`, `CashflowCccScenario.leadTimeDays`, `CashflowCccScenario.inventoryHoldingDays`, `CashflowCccScenario.payoutDelayDays`, `CashflowCccScenario.safetyStockDays`, `CashflowCccScenario.monthlyFixedOverhead`, `CashflowCccScenario.startingCash`) in `public/assets/js/engine/cashflowCcc.js`
- [X] T021 [P] [US3] Build pre-rendered SEO-ready Inventory Cashflow & CCC Simulator page with supplier payment terms controls, CCC decomposition cards, SVG 12-month cash trajectory container, cash-crunch banner, 12-month schedule table, formula guide, worked example, 5 FAQs, JSON-LD, and disclaimer in `public/inventory-cashflow-ccc/index.html`
- [X] T022 [US3] Implement Inventory Cashflow & CCC DOM controller wiring live simulation, Landed Cost handoff consumption, SVG cash chart, 12-month table rendering, local save/reset, and Copy/CSV/Print exports in `public/assets/js/pages/cashflow-ccc.js`

**Checkpoint**: User Story 3 is independently functional with full 12-month cash trough visualization.

---

## Phase 6: User Story 4 - Max Safe Discount & Promo Margin Calculator (Priority: P2)

**Goal**: Enable sellers to compute Maximum Safe Discount (% and currency off), Minimum Safe Price, Promo Contribution Margin across `% Off`, `$ Off`, and `Bundle` offers, Required Volume Lift %, Baseline vs. Promo side-by-side table, and Margin Danger Zone alerts.

**Independent Test**: Load `/max-safe-discount/`, test `% Off`, `$ Off`, and `Bundle` offers, verify Margin Danger Zone alert when exceeding max safe discount, and confirm all US4 benchmark fixtures pass.

- [X] T023 [P] [US4] Implement pure stateless `calculatePromoDiscount` calculation engine enforcing all input bounds from `data-model.md` (`PromoDiscountScenario.regularPrice`, `PromoDiscountScenario.landedUnitCost`, `PromoDiscountScenario.shippingFulfillmentCost`, `PromoDiscountScenario.variableFeePct`, `PromoDiscountScenario.fixedTransactionFee`, `PromoDiscountScenario.adCpaPerOrder`, `PromoDiscountScenario.minProfitFloorMode`, `PromoDiscountScenario.minProfitFloorValue`, `PromoDiscountScenario.promoType`, `PromoDiscountScenario.proposedDiscountPct`, `PromoDiscountScenario.proposedFixedOff`, `PromoDiscountScenario.bundleBuyQty`, `PromoDiscountScenario.bundleOfferPrice`, `PromoDiscountScenario.bundleExtraShippingPerUnit`) in `public/assets/js/engine/promoDiscount.js`
- [X] T024 [P] [US4] Build pre-rendered SEO-ready Max Safe Discount / Promo Margin page with promo mode tabs (`% Off`, `$ Off`, `Bundle`), profit floor selector, Margin Danger Zone banner, side-by-side comparison table, formula guide, worked example, 5 FAQs, JSON-LD, and disclaimer in `public/max-safe-discount/index.html`
- [X] T025 [US4] Implement Max Safe Discount DOM controller wiring promo mode switching, Landed Cost handoff consumption, visual margin comparison bar, local save/reset, and Copy/CSV/Print exports in `public/assets/js/pages/promo-discount.js`

**Checkpoint**: All four core calculators are independently functional.

---

## Phase 7: User Story 5 - Suite Hub, Engine Barrel & Compliance Pages (Priority: P3)

**Goal**: Deliver a clean suite homepage guiding sellers across the 4-step unit-economics workflow plus all four publisher/AdSense-ready legal and trust pages.

**Independent Test**: Navigate from `/` to all 4 calculators and all 4 legal pages on desktop and 360px mobile viewports with zero broken links and verified disclosures.

- [X] T026 [P] [US5] Export unified pure calculation engine barrel module aggregating all four calculators, presets, and currency helpers in `public/assets/js/engine/index.js`
- [X] T027 [P] [US5] Build Suite Hub landing page showcasing all four calculator cards, recommended 4-step seller workflow, banker-grade methodology overview, privacy badge, and JSON-LD `WebSite` metadata in `public/index.html`
- [X] T028 [P] [US5] Build Financial, Tax & Customs Educational Estimate Disclaimer page in `public/disclaimer/index.html`
- [X] T029 [P] [US5] Build 100% Client-Side Privacy Policy & Advertising/Affiliate Disclosure page in `public/privacy/index.html`
- [X] T030 [P] [US5] Build Terms of Use page in `public/terms/index.html`
- [X] T031 [P] [US5] Build About, Methodology & Contact page in `public/about/index.html`

**Checkpoint**: Complete 9-page static suite is assembled with full navigation, SEO, and compliance coverage.

---

## Phase 8: Polish, Automated Verification & End-to-End Browser Audit

**Purpose**: Run independent Python `Decimal` oracle & static SEO audit, execute live browser ES-module unit tests, inspect all pages interactively on desktop and 360px mobile via browser verification, fix any issues, and update `README.md`.

- [X] T032 Run Python financial oracle and static site SEO/link/privacy test suite (`python -m unittest discover -s tests -v`) and resolve any discrepancies
- [X] T033 Run in-browser production ES-module test suite (`tests/engine-test-runner.html`) against local HTTP server and confirm 100% passing assertions across all 4 engines with zero console errors
- [X] T034 Verify live rendered UI across all 4 calculators, Suite Hub, Landed Cost cross-tool handoff, Advanced Accounting toggles, exports, and 360px mobile layout in real browser and fix any visual or behavioral issues
- [X] T035 Update `README.md` with quickstart run commands, verification commands, and static deployment instructions (Cloudflare Pages / Netlify / Vercel)

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phases 3–7 (User Stories 1–5)** → **Phase 8 (Verification & Polish)**
- Within Phases 3–6, pure engine modules (`engine/*.js`) and static HTML pages (`*/index.html`) can be authored in parallel before wiring each page's DOM controller (`pages/*.js`).
- **MVP Scope**: Phase 1 + Phase 2 + Phase 3 (User Story 1: Break-Even ROAS & Net Margin Calculator). Full v1 delivery executes Phases 1–8 cleanly.
