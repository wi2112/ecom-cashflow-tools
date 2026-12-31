# Technical Research: E-Commerce Unit Economics & Cashflow Calculator Suite

**Feature**: `001-ecom-cashflow-suite` | **Date**: 2026-12-30

## Decision 1: Zero-Build Static Multi-Page Architecture (HTML5 + Native ES Modules + Modern CSS)

- **Decision**: Build the application as a static multi-page site under `public/` using semantic HTML5 pages, native browser ES Modules (`public/assets/js/`), modular design-token CSS (`public/assets/css/styles.css`), and crisp inline SVG data visualizations—with zero runtime npm dependencies and zero mandatory bundler step.
- **Rationale**:
  - Satisfies Constitution Principle III (100% client-side, zero backend, static deployment to Cloudflare Pages, Netlify, or Vercel with zero build failures) and Principle IV (every calculator and compliance page is pre-rendered static HTML immediately readable by search engine crawlers and Google AdSense reviewers without client-side hydration).
  - Delivers near-instant First Contentful Paint and zero Total Blocking Time on mobile devices (360px+ viewports), keeping total JavaScript under ~35 KB uncompressed.
  - Matches the local workspace toolchain (Python 3.12 + modern Chromium/Edge browser, no Node.js runtime dependency required).
- **Alternatives considered**:
  - *Next.js / Astro / Vite SPA*: Rejected because Node.js is not installed in the target environment and adding a bundler/framework adds unnecessary build complexity, dependency churn, and hydration overhead for four deterministic client-side calculators (YAGNI, Principle V).
  - *Single-Page Hash App (`index.html#/roas`)*: Rejected because hash routing harms organic SEO indexing and prevents unique server-readable `<title>`, `<meta description>`, `<link rel="canonical">`, and `FAQPage` structured data per calculator page.

## Decision 2: Pure Calculation Engine Separation & Double-Verification Testing Strategy

- **Decision**: Isolate 100% of financial calculations into pure, stateless, zero-DOM ES modules under `public/assets/js/engine/` (`currency.js`, `presets.js`, `landedCost.js`, `roasMargin.js`, `cashflowCcc.js`, `promoDiscount.js`, `index.js`). Verify accuracy via two complementary test layers:
  1. **Browser ES-Module Test Suite (`tests/engine-test-runner.html`)**: Executes the actual production JS modules in a real Chromium browser engine against hand-verified benchmark scenarios (normal profitable, thin-margin/warning, and extreme boundary cases) asserting `±$0.01` / `±0.01%` precision and zero `NaN`/`Infinity` leaks.
  2. **Python `Decimal` Financial Oracle & Static Site Audit (`tests/test_site_and_oracle.py`)**: Independently computes every reference benchmark using Python `decimal.Decimal` (eliminating IEEE-754 ambiguity), verifies shared JSON benchmark expectations, audits all 9 HTML pages for unique titles/descriptions/canonicals, internal links, mobile viewport meta tags, legal disclosures, and zero external data leaks.
- **Rationale**: Directly enforces Constitution Principles I and II (banker-grade deterministic precision and pure math test-first verification) without needing Node/Jest while still testing the exact production JavaScript code in a real JS engine.
- **Alternatives considered**:
  - *Manual spot-checking only*: Rejected—violates Principle II (NON-NEGOTIABLE automated unit tests).
  - *Installing Node/Vitest solely for tests*: Rejected to keep the repository self-contained and immediately runnable with zero external installs on the user's machine.

## Decision 3: Visualization & Print/PDF Strategy Without External Libraries

- **Decision**: Render visual cost breakdowns (stacked horizontal allocation bars and itemized tables) and the 12-month Cashflow & CCC trajectory chart using lightweight, responsive, accessible pure SVG generators (`public/assets/js/ui/charts.js`). Deliver free Print/Save-as-PDF via a dedicated `@media print` stylesheet, CSV downloads via client-side `Blob` + RFC-4180 escaping, and Copy Summary via `navigator.clipboard` with safe fallback.
- **Rationale**: Avoids shipping 200+ KB charting or PDF libraries (Chart.js, jsPDF), ensures crisp vector visuals on retina displays and printed PDFs, prevents layout shift, and keeps 100% client-side privacy.
- **Alternatives considered**:
  - *CDN-loaded Chart.js / Tailwind CDN*: Rejected because external CDN runtime dependencies add latency, risk offline/privacy leakage, and hurt Core Web Vitals.

## Decision 4: Client-Side State Persistence & Cross-Tool Handoff

- **Decision**: Store the latest user-entered inputs per calculator and suite-wide reporting currency in `window.localStorage` under a versioned namespace (`ecom_cashflow_v1_*`), paired with an explicit one-click "Reset to Example & Clear Saved" control. Implement one-click "Use Landed Cost in..." handoffs from Import Landed Cost by writing a short-lived `localStorage` handoff payload (`ecom_cashflow_v1_handoff`) consumed once on arrival by the target calculator—never placing sensitive financial values in URL query strings.
- **Rationale**: Honors Constitution Principle III & Privacy Leak Gate (no financial data in URLs or outbound requests) while fulfilling FR-015 and FR-020 cleanly.
- **Alternatives considered**:
  - *URL query string transfer (`?landedCost=12.75`)*: Rejected because URLs leak into browser history, referrer headers, and analytics pings, violating the Privacy Leak Gate unless explicitly user-triggered as a share action.

## Decision 5: Publisher-Ready SEO & Non-Intrusive Monetization Architecture

- **Decision**: Include dedicated static pages for all four compliance requirements (`/disclaimer/`, `/privacy/`, `/terms/`, `/about/`), site-wide `robots.txt` and `sitemap.xml`, JSON-LD `WebApplication` and `FAQPage` markup per calculator, and a centralized configuration module (`public/assets/js/ui/monetization.js`) controlling AdSense slots (`adsEnabled: false` by default so zero empty ad frames render prior to AdSense approval) and an FTC-disclosed contextual "Recommended Seller Resources" section positioned strictly beneath educational guides.
- **Rationale**: Maximizes Google AdSense approval readiness and organic search visibility while honoring Principle V (zero clutter above the fold, zero paywalls).
