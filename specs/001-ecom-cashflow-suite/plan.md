# Implementation Plan: E-Commerce Unit Economics & Cashflow Calculator Suite

**Branch**: `001-ecom-cashflow-suite` | **Date**: 2026-12-30 | **Spec**: [spec.md](./spec.md)

**Note**: This plan was generated via `/speckit-plan` following completion of `/speckit-constitution`, `/speckit-specify`, and `/speckit-clarify`.

## Summary

Deliver a zero-backend, 100% client-side, SEO- and AdSense-ready web suite of four banker-grade financial calculators for global English e-commerce sellers (Break-Even ROAS & Net Margin, Import Landed Cost, Inventory Cashflow & CCC Simulator, and Max Safe Discount / Promo Margin), plus a unified Hub landing page and publisher compliance pages. All financial calculations live in pure, stateless ES modules verified against an independent high-precision Python `Decimal` reference oracle and in-browser ES-module test runner, paired with pre-rendered semantic HTML5 pages, responsive mobile-first CSS, lightweight pure SVG visualizations, free client-side exports (Copy Summary, CSV, Print/PDF), local browser session persistence, and one-click Landed Cost handoffs across tools.

## Technical Context

**Language/Version**: Semantic HTML5, Modern CSS3 (custom properties, grid/flexbox, `@media print`), Vanilla ES2022 Modules (JavaScript, zero transpilation); Python 3.12 (stdlib only) for independent `Decimal` formula oracle & static site integrity tests.

**Primary Dependencies**: Zero external runtime libraries or CDN scripts (100% self-contained static assets for maximum Core Web Vitals, privacy, and zero-cost hosting).

**Storage**: Client-side browser `localStorage` only (`ecom_cashflow_v1_*` keys for reporting currency, latest per-tool session inputs, and one-time cross-tool Landed Cost handoff), explicitly clearable by the user; zero server database.

**Testing**: Dual-layer automated verification: (1) Browser ES-Module unit test suite (`tests/engine-test-runner.html`) testing the exact production `public/assets/js/engine/*.js` modules against shared benchmark JSON fixtures (`tests/fixtures/benchmarks.json`), and (2) Python `unittest` suite (`tests/test_site_and_oracle.py`) verifying every benchmark formula independently with `decimal.Decimal` plus auditing static HTML SEO tags, internal links, legal disclosures, and privacy invariants.

**Target Platform**: Static edge web hosting (Cloudflare Pages, Netlify, Vercel; publish directory `public/`); modern desktop and mobile browsers from 360px viewport width upward.

**Project Type**: Static multi-page client-side web application (4 interactive calculator pages + 1 hub landing page + 4 compliance pages).

**Performance Goals**: Instantaneous client-side recalculation (<16ms compute, <100ms perceived update); zero layout shift; <50 KB total uncompressed JS across the suite; Core Web Vitals green on mobile.

**Constraints**: 100% client-side execution (zero backend/API cost), zero user financial inputs transmitted externally or placed in URLs, Global English content with USD/EUR/GBP/CAD/AUD selector and manual FX in Import Landed Cost, all v1 core features and exports 100% free.

**Scale/Scope**: 9 static HTML pages, 6 pure calculation engine modules, 4 shared UI/chart/storage/export modules, 4 calculator page controllers, 1 hub/chrome script, 1 unified responsive + print stylesheet, automated benchmark & SEO test suites.

## Constitution Check

*GATE: Evaluated before Phase 0 research and re-verified post-Phase 1 design.*

| Principle | Gate Requirement | Status | Verification Mechanism |
|-----------|------------------|--------|------------------------|
| **I. Banker-Grade Financial Rigor** | Explicit deterministic formulas, full precision until display, itemized reconciliation, zero `NaN`/`Infinity` | **PASS** | Pure engine formulas documented in `data-model.md`, double-verified against Python `Decimal` oracle within `±$0.01` / `±0.01%` |
| **II. Pure Calculation Engine & Test-First** | Math isolated from UI in pure modules; unit tests cover normal, warning, and boundary cases | **PASS** | All math strictly under `public/assets/js/engine/`; zero formulas in HTML/DOM handlers; automated fixtures written first |
| **III. 100% Client-Side Privacy & Zero-Backend** | Static bundle, zero APIs, no financial inputs sent externally or put in URLs, clearable local storage | **PASS** | Static `public/` directory; handoff via ephemeral `localStorage` key (never URL params); static audit checks zero external trackers/APIs |
| **IV. SEO, AdSense & Educational Content** | Pre-rendered English formula guides, worked examples, FAQs, Disclaimer/Privacy/Terms/About, mobile-first | **PASS** | Pre-rendered HTML5 pages with unique metadata, JSON-LD `WebApplication` & `FAQPage`, 4 compliance pages, 360px+ responsive CSS |
| **V. Non-Intrusive Monetization & Scope Discipline** | All 4 tools & v1 exports free/un-gated; config-togglable AdSense slots (off by default); FTC affiliate disclosures; YAGNI | **PASS** | Free Copy/CSV/Print exports; `monetization.js` keeps AdSense disabled until approval; zero accounts/backends/live APIs |

**Post-Design Re-Check**: All 5 principles pass with zero violations and zero complexity exceptions required.

## Project Structure

### Documentation (this feature)

```text
specs/001-ecom-cashflow-suite/
├── plan.md                        # This file (/speckit-plan output)
├── research.md                    # Phase 0 architectural & testing decisions
├── data-model.md                  # Phase 1 entities, field constraints & outputs
├── quickstart.md                  # Phase 1 runnable validation & deploy guide
├── contracts/
│   └── engine-contract.md         # Phase 1 pure engine, export, handoff & route contracts
├── checklists/
│   └── requirements.md            # Spec quality checklist (16/16 passing)
└── tasks.md                       # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
public/
├── index.html                     # Suite Hub landing page (US5)
├── 404.html                       # Clean static 404 page with navigation back to hub
├── robots.txt                     # Search crawler directives
├── sitemap.xml                    # Static sitemap for all 9 indexable routes
├── break-even-roas/
│   └── index.html                 # US1: Break-Even ROAS & Net Margin Calculator + Guide/FAQs
├── import-landed-cost/
│   └── index.html                 # US2: Import Landed Cost Calculator + Guide/FAQs
├── inventory-cashflow-ccc/
│   └── index.html                 # US3: Inventory Cashflow & CCC Simulator + Guide/FAQs
├── max-safe-discount/
│   └── index.html                 # US4: Max Safe Discount / Promo Margin Calculator + Guide/FAQs
├── disclaimer/
│   └── index.html                 # US5: Financial, Tax & Customs Disclaimer
├── privacy/
│   └── index.html                 # US5: 100% Client-Side Privacy Policy
├── terms/
│   └── index.html                 # US5: Terms of Use
├── about/
│   └── index.html                 # US5: About & Methodology
└── assets/
    ├── css/
    │   └── styles.css             # Design system, responsive layout (360px+), SVG & @media print
    └── js/
        ├── engine/
        │   ├── currency.js        # Reporting currencies & display formatters
        │   ├── presets.js         # Editable Shopify, Amazon FBA, Etsy, TikTok Shop US presets
        │   ├── roasMargin.js      # Pure Break-Even ROAS & Net Margin math (US1)
        │   ├── landedCost.js      # Pure Import Landed Cost math with FOB/CIF & manual FX (US2)
        │   ├── cashflowCcc.js     # Pure Inventory Cashflow & 12-month CCC simulator (US3)
        │   ├── promoDiscount.js   # Pure Max Safe Discount & Bundle math (US4)
        │   └── index.js           # Unified engine barrel exports
        ├── ui/
        │   ├── storage.js         # localStorage persistence, clear/reset, Landed Cost handoff
        │   ├── export.js          # Free Copy Summary, RFC-4180 CSV download, Print/PDF
        │   ├── charts.js          # Pure responsive SVG stacked bars & 12-month cashflow chart
        │   ├── monetization.js    # Config-togglable AdSense slots (default off) & FTC resources
        │   └── chrome.js          # Mobile nav drawer, currency switcher sync, toast feedback
        └── pages/
            ├── roas.js            # US1 DOM controller & bindings
            ├── landed-cost.js     # US2 DOM controller, FX toggle & cross-tool handoff buttons
            ├── cashflow-ccc.js    # US3 DOM controller, SVG timeline chart & 12-month table
            └── promo-discount.js  # US4 DOM controller & Regular vs. Promo comparison

tests/
├── fixtures/
│   └── benchmarks.json            # Shared hand-verified scenarios (normal, warning, boundary)
├── engine-test-runner.html        # In-browser ES module test suite executing production engine/*.js
└── test_site_and_oracle.py        # Python Decimal financial oracle + static SEO/link/privacy audit
```

**Structure Decision**: A single static-web repository layout with `public/` as the directly deployable web root and `tests/` outside `public/` so test harnesses never ship to production hosts. Pure calculation logic (`public/assets/js/engine/`) is strictly decoupled from DOM controllers (`public/assets/js/pages/`) and reusable UI/export helpers (`public/assets/js/ui/`).

## Complexity Tracking

> No Constitution violations; table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | N/A |
