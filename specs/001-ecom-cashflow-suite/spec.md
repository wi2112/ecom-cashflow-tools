# Feature Specification: E-Commerce Unit Economics & Cashflow Calculator Suite

**Feature Branch**: `001-ecom-cashflow-suite`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Core 4-tool client-side e-commerce unit economics and cashflow calculator suite (Import Landed Cost, Break-Even ROAS & Net Margin, Inventory Cashflow & CCC Simulator, Max Safe Discount / Promo Margin) for global English e-commerce sellers."

## Clarifications

### Session 2026-12-30

- Q: Which default accounting depth should apply to customs duty base (Import Landed Cost) and return/refund impact (Break-Even ROAS)? → A: Two-tier mode: streamlined US-standard defaults (FOB duty base, basic return impact) with an expandable "Advanced Accounting" section exposing FOB vs. CIF customs base, restockable return %, return shipping cost, and non-refundable payment processing fees.
- Q: What level of currency display and FX conversion support is required in v1? → A: Suite-wide selectable reporting currency (USD, EUR, GBP, CAD, AUD; default USD) plus optional manual supplier-currency FX conversion (e.g., CNY/EUR to reporting currency via user-entered exchange rate) in the Import Landed Cost Calculator.
- Q: How should the four tools link data across calculators and persist user inputs locally? → A: One-click "Send Landed Cost" handoff from Import Landed Cost to Break-Even ROAS, Max Safe Discount, and Inventory Cashflow & CCC Simulator, plus automatic browser-local persistence of the latest entered values per calculator with an explicit "Clear Saved Data / Reset to Example" control (Option B, accepted per user instruction to proceed with recommended flow).
- Q: What is the free vs. Pro boundary for exporting and sharing calculation results in v1? → A: All v1 export actions—Copy Summary, CSV Breakdown download, and clean Print/Save-to-PDF layout—are 100% free and un-gated across all four calculators; any future paid Pro white-label/batch export tier is deferred out of v1 with zero paywalls or nag dialogs (recommended option accepted).
- Q: Should v1 ship with AdSense and affiliate monetization surfaces wired immediately or deferred? → A: Ship full compliance pages (Financial Disclaimer, Privacy Policy, Terms of Use, About/Contact) plus clean, non-intrusive, config-togglable AdSense placement slots (off by default until approval) and an FTC-disclosed contextual "Recommended Seller Resources" section below the educational guide with easy-to-configure links (recommended option accepted).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Break-Even ROAS & Net Margin Calculator (Priority: P1)

An e-commerce seller running paid advertising on Shopify, Amazon FBA, Etsy, or TikTok Shop US enters their product price, landed unit cost, shipping and fulfillment costs, marketplace and payment processing fees, and expected return rate to immediately see their exact contribution margin, break-even ROAS, maximum allowable CPA, and projected net profit at their current or target ad efficiency.

**Why this priority**: Paid acquisition efficiency is the highest-frequency daily decision for online sellers and captures the highest high-intent search demand. Delivering exact, return-adjusted break-even ROAS and net margin first gives immediate standalone value.

**Independent Test**: Can be fully tested by opening the Break-Even ROAS & Net Margin Calculator, selecting a channel preset (e.g., Shopify or Amazon FBA), entering a product's price, landed cost, fees, and return rate, and confirming that contribution margin, break-even ROAS, break-even CPA, cost breakdown, and sensitivity table reconcile mathematically with hand-verified reference cases.

**Acceptance Scenarios**:

1. **Given** a seller opens the Break-Even ROAS & Net Margin Calculator, **When** the page loads, **Then** a realistic pre-filled sample product scenario is displayed with immediate calculated outputs so the seller understands every metric without typing first.
2. **Given** a seller selects a marketplace preset (Shopify, Amazon FBA, Etsy, or TikTok Shop US), **When** the preset is applied, **Then** the typical platform referral fee and payment/fulfillment fee fields populate automatically while remaining fully editable for custom seller tiers.
3. **Given** a seller enters selling price, landed cost, shipping/fulfillment cost, channel fee %, payment fee (% + fixed), return/refund rate %, and an optional current ROAS or CPA, **When** any input changes, **Then** the calculator instantaneously updates Return-Adjusted Net Revenue, Total Variable Cost per Order, Contribution Margin (currency and %), Break-Even ROAS, Break-Even CPA, Net Profit per Order at current ROAS, an itemized per-order dollar breakdown, and a ROAS sensitivity table.
4. **Given** a seller enters costs and fees that equal or exceed net revenue per order (zero or negative contribution margin), **When** the calculation runs, **Then** the calculator displays a clear profitability warning stating that the product cannot break even at any ad spend and avoids displaying invalid numeric symbols.

---

### User Story 2 - Import Landed Cost Calculator (Priority: P1)

An e-commerce seller sourcing inventory from overseas or domestic manufacturers enters their purchase order quantity, unit factory price, origin/inspection fees, international ocean or air freight, cargo insurance, customs duty/tariff rate, brokerage/port fees, domestic delivery, and 3PL receiving costs to discover the true landed cost per sellable unit before setting retail pricing or running ads.

**Why this priority**: Every downstream profitability calculation (ROAS, net margin, promo safety, and inventory cashflow) is distorted if the seller uses factory price instead of true landed cost per sellable unit.

**Independent Test**: Can be fully tested by opening the Import Landed Cost Calculator, entering a complete shipment order (units, factory cost, freight, insurance, tariff %, customs/3PL fees, and defect/shrinkage %), and verifying total shipment outlay, landed cost per sellable unit, landed-cost multiplier, and itemized cost share percentages match hand-verified reference calculations.

**Acceptance Scenarios**:

1. **Given** a seller enters order quantity, factory unit cost, freight (ocean or air), insurance, customs duty/tariff rate, customs/brokerage charges, and 3PL receiving fees, **When** inputs are updated, **Then** the calculator displays Total Shipment Cost, True Landed Cost per Unit, Landed Cost Multiplier (landed cost divided by factory unit cost), and a per-unit plus percentage breakdown across every cost category.
2. **Given** a seller specifies a non-zero defect or shrinkage percentage (e.g., 2% unsellable units), **When** the calculation runs, **Then** total shipment cost is spread across only the sellable unit count so the seller sees the true cost per sellable unit alongside the cost impact of defects.
3. **Given** a seller optionally enters a target retail price, **When** the calculation updates, **Then** the calculator shows the resulting Gross Margin (currency and %) before marketing and platform fees.

---

### User Story 3 - Inventory Cashflow & Cash Conversion Cycle (CCC) Simulator (Priority: P2)

A scaling e-commerce seller enters their monthly unit demand, growth rate, landed unit cost, net contribution per unit, supplier payment terms (deposit %, balance timing, or net credit days), production and transit lead time, target inventory holding days, channel payout delay, fixed monthly overhead, and starting cash balance to visualize their Cash Conversion Cycle, reorder point, projected cash trajectory, and exact working capital buffer required to avoid running out of cash while growing.

**Why this priority**: Growing e-commerce stores frequently suffer fatal cash crunches despite positive unit margins because cash leaves for supplier deposits weeks before inventory arrives and sells. Providing an intuitive visual simulator differentiates this suite with banker-grade depth.

**Independent Test**: Can be fully tested by opening the Inventory Cashflow & CCC Simulator, inputting a scaling scenario (e.g., 30% deposit, 70% before shipment, 45-day lead time, 60-day inventory coverage, 14-day payout delay, 15% monthly growth), and confirming CCC (in days), reorder point, month-by-month projected cash balance, peak cash trough, working capital buffer, and cash-crunch warnings match reference financial model outputs.

**Acceptance Scenarios**:

1. **Given** a seller enters inventory holding days (DIO), payout delay days (DSO), and supplier payment timing (DPO / deposit-balance terms), **When** the simulation calculates, **Then** it displays the exact Cash Conversion Cycle in days along with a plain-English breakdown of each component (DIO, DSO, DPO).
2. **Given** a seller enters unit demand, lead time, and desired safety buffer, **When** the simulation runs, **Then** it calculates the recommended Reorder Point (units) and Safety Stock quantity.
3. **Given** a seller configures starting cash, unit economics, monthly growth rate, supplier payment splits, and monthly fixed overhead, **When** the multi-month simulation executes, **Then** it displays a timeline chart and table of projected cash inflows, inventory outflows, ending cash balance, Peak Cash Requirement (lowest cash trough and the period it occurs), and the additional Working Capital Buffer needed to keep cash positive.
4. **Given** projected cash drops below zero in any simulated period, **When** results render, **Then** the interface prominently flags the exact cash-crunch period and quantifies the minimum cash shortfall so the seller can test levers (lower deposit, shorter lead time, higher margin, or slower growth).

---

### User Story 4 - Max Safe Discount & Promo Margin Calculator (Priority: P2)

An e-commerce seller planning a seasonal promotion (such as Black Friday, flash sale, influencer code, or bundle offer) enters their regular price, landed unit cost, variable shipping/fulfillment and platform/payment fees, optional ad cost per order, and desired minimum profit floor to calculate the maximum safe discount percentage and evaluate how much additional sales volume a proposed promotion must generate just to match baseline total profit.

**Why this priority**: Promotional campaigns are one of the fastest ways sellers accidentally destroy contribution margin; this focused tool solves an urgent commercial question in seconds and complements Break-Even ROAS.

**Independent Test**: Can be fully tested by opening the Max Safe Discount Calculator, entering unit economics and a proposed discount or bundle offer, and confirming the maximum break-even discount %, promo contribution margin, required volume lift %, and side-by-side comparison reconcile with hand-verified reference formulas.

**Acceptance Scenarios**:

1. **Given** a seller enters regular selling price, landed cost, variable shipping/fulfillment cost, percentage and fixed channel/payment fees, optional CPA, and a minimum target profit margin (defaulting to 0% break-even), **When** the calculation runs, **Then** the calculator displays the Maximum Safe Discount (% off and currency off) and minimum safe promo price.
2. **Given** a seller enters a proposed promotional offer (percentage off, fixed dollar off, or multi-unit bundle offer), **When** the calculation runs, **Then** the calculator compares Baseline vs. Promotional unit economics side by side—showing new price, variable fees recalculated on the discounted price, promo contribution margin (currency and %), and the exact percentage sales volume lift required to generate the same total contribution profit.
3. **Given** a proposed discount exceeds the maximum safe discount threshold, **When** results display, **Then** the calculator highlights a Margin Danger Zone alert stating the exact loss per promotional order and indicating that no amount of extra volume can recover baseline profit.

---

### User Story 5 - Suite Hub, Educational Transparency & Compliance Pages (Priority: P3)

A first-time visitor arriving from search or a returning seller bookmarking the toolkit lands on a clean hub or directly on any calculator page, sees clear navigation across all four tools, can review transparent mathematical formulas, worked examples, and FAQs on every tool page, and can inspect site-wide legal and disclosure pages (Financial Disclaimer, Privacy Policy, Terms of Use, About).

**Why this priority**: Search visibility, user trust, and publisher compliance depend on clear educational documentation, intuitive mobile navigation, and complete legal pages alongside the calculators.

**Independent Test**: Can be fully tested by navigating from the suite homepage to each of the four calculators and each compliance page on both mobile (360px wide) and desktop viewports, verifying zero broken links, readable formula guides, worked examples, FAQs, and visible disclaimers.

**Acceptance Scenarios**:

1. **Given** a visitor lands on the suite homepage, **When** they review the four calculator cards, **Then** each card clearly states what decision the tool solves and navigates directly to that calculator in one click/tap.
2. **Given** a visitor opens any calculator page, **When** they scroll below the interactive tool, **Then** they find an organized educational guide containing exact formulas in plain English, a step-by-step worked example, practical FAQs, and an educational-estimate financial disclaimer.
3. **Given** a visitor accesses site navigation or footer links on mobile or desktop, **When** they visit Privacy Policy, Financial Disclaimer, Terms of Use, or About pages, **Then** each page loads cleanly with accurate disclosures reflecting 100% client-side computation and non-advice educational scope.

---

### Edge Cases

- **Zero or missing price / quantity**: When selling price or order quantity is empty or `0`, dependent ratios (margins, per-unit landed cost, ROAS) MUST display a clean neutral state and inline guidance rather than dividing by zero or displaying `NaN`/`Infinity`.
- **Negative or zero contribution margin**: When variable costs and return-adjusted fees equal or exceed net revenue, Break-Even ROAS and Max Safe Discount MUST show explicit unprofitable warnings ("Cannot break even at any ad spend" / "Already below profit floor before discounting").
- **100% return rate or 100% defect rate**: System MUST reject or guard against 100% unsellable/returned rates with a clear validation message explaining that zero retained revenue or zero sellable units prevents per-unit recovery.
- **Negative numeric or malformed inputs**: Inputs representing costs, quantities, manual exchange rates, or non-negative rates MUST prevent invalid characters and surface clear inline validation messages if out-of-range values are entered (e.g., percentage fees >= 100%, discount >= 100%, exchange rate <= 0).
- **Negative Cash Conversion Cycle**: When supplier credit days (DPO) exceed inventory holding plus payout delay (`DIO + DSO < DPO`), the CCC Simulator MUST accurately display a negative CCC (e.g., `-12 days`) and explain it as a favorable cash-generating cycle rather than flagging it as an error.
- **Extreme value formatting**: Very large order quantities (e.g., 1,000,000 units) or high-ticket items (e.g., $50,000 unit price) MUST format cleanly with thousand separators without breaking card layouts or overflowing mobile viewports (360px wide).
- **Reset to default sample**: Users who edit inputs into broken or confusing states MUST always have a one-click way to restore the clean pre-filled sample scenario.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The suite MUST provide four dedicated, independently accessible calculator pages plus a unified hub landing page: (1) Break-Even ROAS & Net Margin Calculator, (2) Import Landed Cost Calculator, (3) Inventory Cashflow & CCC Simulator, and (4) Max Safe Discount / Promo Margin Calculator.
- **FR-002**: All calculator computations MUST execute entirely within the user's browser with zero backend calls, zero mandatory user accounts, and instantaneous output updates as inputs change.
- **FR-003**: Every calculator MUST load with a realistic, domain-accurate pre-filled sample scenario and include a one-click "Reset to Example" control so users see live results immediately and can return to a clean baseline anytime.
- **FR-004**: Every calculator MUST validate numeric inputs in real time, enforce sensible domain bounds (preventing negative costs/quantities and invalid percentages), and never render `NaN`, `Infinity`, or unhandled error states.
- **FR-005**: The Break-Even ROAS & Net Margin Calculator MUST accept selling price, landed unit cost, shipping/fulfillment cost, platform referral fee (%), payment processing fee (% and fixed amount), other variable order cost, expected return/refund rate (%), and optional actual/target ROAS or CPA. By default, returns MUST use streamlined accounting (deducting refunded revenue and unrecovered outbound shipping while assuming returned inventory is restockable); an expandable "Advanced Accounting" section MUST allow users to customize restockable return percentage (0–100%), return shipping/handling cost per returned order, and whether payment processing fees remain non-refundable on refunded orders. The calculator MUST compute Return-Adjusted Net Revenue, Total Variable Cost, Contribution Margin (currency and %), Break-Even ROAS, Break-Even CPA, Net Profit per Order, Net Margin %, an itemized cost breakdown, and a ROAS sensitivity matrix.
- **FR-006**: The Break-Even ROAS & Net Margin Calculator MUST include selectable, transparently editable channel fee presets for Shopify, Amazon FBA, Etsy, and TikTok Shop US, clearly labeled as editable estimates rather than live marketplace feeds.
- **FR-007**: The Import Landed Cost Calculator MUST accept order quantity, factory unit cost, origin/inspection/tooling fees, international freight cost (supporting Ocean or Air mode label), cargo insurance, customs duty/tariff rate (%), customs brokerage/port fees, domestic freight/3PL receiving fees, defect/shrinkage rate (%), and optional target selling price. It MUST also support an optional manual FX conversion mode allowing factory and origin costs to be entered in a supplier currency (e.g., CNY, EUR, GBP, or custom currency code) with a user-supplied exchange rate converted into the active reporting currency (displaying both supplier-currency and converted totals). By default, customs duty MUST calculate on an FOB basis (factory/product value, standard for US imports); an expandable "Advanced Accounting" section MUST allow switching the customs duty base between FOB (Product Value) and CIF (Product Value + Freight + Insurance) for EU/UK/international imports. The calculator MUST compute Total Shipment Cost, Sellable Units, True Landed Cost per Sellable Unit, Landed Cost Multiplier, itemized cost-per-unit and percentage shares, and optional Gross Margin preview.
- **FR-008**: The Inventory Cashflow & CCC Simulator MUST accept monthly unit sales, optional monthly sales growth rate (%), landed unit cost, selling price, variable fulfillment/channel cost per unit, supplier payment terms (deposit %, balance timing, or supplier credit days), production + transit lead time (days), inventory holding target (days), channel payout delay (days), monthly fixed overhead, and starting cash balance.
- **FR-009**: The Inventory Cashflow & CCC Simulator MUST compute Cash Conversion Cycle (`DIO + DSO - DPO` in days), Reorder Point (units), Safety Stock (units), a 12-month projected cashflow timeline (visual chart and period table), Peak Cash Requirement (lowest cash trough and timing), Working Capital Buffer needed to avoid negative cash, and explicit Cash Crunch warnings whenever projected cash turns negative.
- **FR-010**: The Max Safe Discount / Promo Margin Calculator MUST accept regular selling price, landed unit cost, variable shipping/fulfillment cost, percentage and fixed channel/payment fees, optional ad CPA per order, minimum target profit floor (currency or % margin), and a proposed promo scenario (percentage off, fixed amount off, or bundle offer).
- **FR-011**: The Max Safe Discount / Promo Margin Calculator MUST compute Maximum Safe Discount (% and currency off), Minimum Safe Selling Price, Promo Contribution Margin (currency and %), Required Sales Volume Lift (%) to match baseline total profit, a Baseline vs. Promo side-by-side comparison, and a Margin Danger Zone alert whenever the proposed discount breaches the safe limit.
- **FR-012**: Every calculator MUST maintain full intermediate arithmetic precision during calculations and apply rounding only when formatting values for display, ensuring displayed breakdowns reconcile cleanly with headline outputs.
- **FR-013**: Every calculator page MUST include a structured educational section beneath the interactive tool containing: plain-English formula definitions, a complete worked example with numbers, practical e-commerce FAQs, and contextual links to the other calculators in the suite.
- **FR-014**: The suite MUST include accessible compliance and trust pages—Financial & Tax Disclaimer, Privacy Policy, Terms of Use, and About/Contact—linked consistently in the site footer, plus a concise non-advice disclaimer visible on every calculator page.
- **FR-015**: The suite MUST keep all user-entered financial values strictly private within the user's browser; user inputs MUST NOT be sent to external analytics, ad networks, or remote servers. The suite MUST automatically preserve the user's latest entered values per calculator locally in the browser across page reloads and MUST provide an explicit one-click "Reset to Example" (and clear locally saved data) control.
- **FR-016**: All pages MUST be responsive and fully usable across mobile (360px+ width), tablet, and desktop viewports with clear input labels, currency/percentage unit indicators, and keyboard accessibility.
- **FR-017**: Every calculator page MUST expose unique search-friendly page titles, meta descriptions, canonical links, and clear heading hierarchy to support organic search indexing.
- **FR-018**: Every calculator MUST provide free, un-gated client-side export controls in v1: (1) Copy formatted text summary to clipboard, (2) Download itemized breakdown as a CSV spreadsheet file, and (3) Print / Save as PDF via a clean print stylesheet. No paywalls, registration gates, or Pro upsell modals may block these actions in v1.
- **FR-019**: The suite MUST provide a reporting currency selector supporting USD (default), EUR, GBP, CAD, and AUD consistently across input prefixes and formatted currency outputs, executing 100% client-side with zero live exchange-rate API dependencies.
- **FR-020**: The Import Landed Cost Calculator MUST provide one-click handoff actions ("Use Landed Cost in Break-Even ROAS", "Use in Max Safe Discount", and "Use in Inventory Cashflow") that carry the computed True Landed Cost per Sellable Unit directly into the destination calculator's landed unit cost field using client-side state without exposing financial values in external requests.
- **FR-021**: The suite MUST support non-intrusive, configuration-togglable AdSense placement zones (disabled by default until publisher approval so zero broken or empty ad frames appear) and an optional contextual "Recommended Seller Resources" affiliate block placed strictly below the calculator and formula content with clear FTC disclosure.

### Key Entities *(include if feature involves data)*

- **LandedCostScenario**: Captures a shipment purchase order's reporting currency, optional supplier currency and manual exchange rate, unit quantity, factory cost, freight mode and cost, insurance, duty/tariff rate, customs duty base selection (`FOB` default or `CIF` via Advanced Accounting), origin/brokerage/3PL fees, defect rate, and optional retail price, producing itemized landed cost per sellable unit and cost shares.
- **RoasMarginScenario**: Captures a product's unit selling price, landed cost, fulfillment cost, channel and payment fees, return rate, optional Advanced Accounting return overrides (restockable return %, return shipping/handling cost, non-refundable payment fee toggle), and optional current/target ad efficiency, producing contribution margin, break-even ROAS, break-even CPA, net profit, and sensitivity rows.
- **CashflowCccScenario**: Captures a store's monthly unit volume, growth rate, unit economics, supplier payment split/credit terms, lead time, inventory days, payout delay, fixed overhead, and starting cash, producing CCC days, reorder point, period-by-period cashflow projections, cash trough, and working capital buffer.
- **PromoDiscountScenario**: Captures a product's baseline pricing/costs, desired profit floor, and proposed discount or bundle parameters, producing maximum safe discount, promo margin, required volume lift, and side-by-side comparison metrics.
- **ChannelFeePreset**: Represents an editable reference template for an e-commerce channel (Shopify, Amazon FBA, Etsy, TikTok Shop US) containing default referral %, payment processing %, fixed transaction fee, and explanatory notes.
- **CalculationResult**: Standardized output structure shared across calculators containing headline metrics, itemized line-by-line breakdowns, chart/table series (where applicable), and structured domain warnings (e.g., negative margin, cash crunch, margin danger zone).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: First-time users can calculate an actionable result on any of the four calculators in under 60 seconds using either the pre-filled sample or their own product figures.
- **SC-002**: 100% of automated financial verification benchmarks across all four calculators (covering normal, thin-margin/warning, and extreme boundary cases) match independently hand-verified spreadsheet values within `±$0.01` for currency figures and `±0.01%` for percentages.
- **SC-003**: Recalculations and visual updates occur instantaneously upon input change (perceived response under 100ms) with zero page reloads and zero network requests required for calculation.
- **SC-004**: Zero invalid mathematical displays (`NaN`, `Infinity`, `-Infinity`, or unhandled crashes) occur across all boundary and invalid-input test scenarios.
- **SC-005**: All five primary pages (suite hub + 4 calculators) and all four compliance pages render cleanly on mobile viewports down to 360px wide with zero horizontal clipping of inputs or primary output cards.
- **SC-006**: 100% of calculator pages include complete search-indexable educational content (formula breakdown, worked example, at least 4 relevant FAQs, and visible financial disclaimer) and unique page metadata.
- **SC-007**: Zero user-entered financial values appear in any outbound network request during full calculator sessions across all four tools.
- **SC-008**: Every calculator enables a user to complete a full decision workflow—from viewing pre-filled defaults, testing custom inputs, interpreting warnings/breakdowns, to exporting or resetting—without requiring login or external documentation.

## Assumptions

- **Default Currency & Locale**: Interface copy uses Global English; users can switch reporting currency display among USD (default), EUR, GBP, CAD, and AUD, with optional manual supplier-currency FX conversion in the Import Landed Cost Calculator (no live FX API calls).
- **Single-SKU Scope**: Import Landed Cost, Break-Even ROAS, and Max Safe Discount operate on one product/SKU scenario at a time in v1 (multi-SKU container allocation or full store ERP modeling is out of scope for v1).
- **Default Accounting Conventions**: Customs duty defaults to FOB (US standard) with an Advanced Accounting toggle to CIF; Break-Even ROAS defaults to streamlined return accounting (lost revenue and outbound shipping, restockable COGS) with Advanced Accounting overrides for restockable %, return shipping cost, and non-refundable payment processing fees; the 12-month Cashflow & CCC simulation uses monthly time buckets.
- **Editable Static Fee Presets**: Marketplace fee presets (Shopify, Amazon FBA, Etsy, TikTok Shop US) reflect representative baseline rates as static editable defaults rather than live API-synced rates.
- **Zero-Backend Static Deployment**: All calculations, educational content, and legal pages are delivered as static web pages with zero server runtime dependencies.
- **Monetization Rollout**: Core calculators and v1 exports (Copy Summary, CSV download, Print/Save PDF) remain 100% free and un-gated; AdSense slots are config-togglable (disabled by default until approval) and affiliate resource cards include explicit FTC disclosures with configurable placeholder links; paid Pro tier features (white-label PDF / multi-SKU batch) are deferred beyond v1.
