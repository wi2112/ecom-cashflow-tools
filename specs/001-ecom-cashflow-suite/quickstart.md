# Quickstart & Validation Guide: E-Commerce Unit Economics & Cashflow Calculator Suite

**Feature**: `001-ecom-cashflow-suite` | **Date**: 2026-12-30

## Prerequisites

- Python 3.10+ (for local static preview server and automated Python verification suite)
- Any modern desktop or mobile web browser (Chrome, Edge, Safari, Firefox)
- Zero npm install, zero backend servers, zero API keys required.

## 1. Run Automated Python Financial Oracle & Static Site Audit

From the repository root:

```powershell
python -m unittest discover -s tests -v
```

**Expected outcome**:
- All banker-grade `Decimal` reference scenarios across the 4 calculators pass.
- All 9 static HTML pages under `public/` pass SEO metadata uniqueness, broken internal link checks, compliance page verification, and zero-external-leak audits.

## 2. Run In-Browser Production JS Engine Unit Tests

Start a local static server from the repository root:

```powershell
python -m http.server 8765
```

Open `http://127.0.0.1:8765/tests/engine-test-runner.html` in a browser.

**Expected outcome**:
- Every production ES module (`public/assets/js/engine/*.js`) passes 100% of normal, thin-margin/warning, and boundary/edge-case tests within `±$0.01` and `±0.01%`, reporting `0 failed` and `0 NaN/Infinity` issues.

## 3. Preview & Manually Validate the Live Application

Serve the static `public/` directory directly (identical to Cloudflare Pages / Netlify / Vercel deployment):

```powershell
python -m http.server 8787 --directory public
```

Open `http://127.0.0.1:8787/` and validate these core end-to-end journeys:
1. **Import Landed Cost → Cross-Tool Handoff**: Open `/import-landed-cost/`, toggle Advanced Accounting (`FOB` ↔ `CIF`), toggle Manual Supplier Currency FX (`1 USD = 7.25 CNY`), verify itemized breakdown sums to 100%, then click **Use Landed Cost in Break-Even ROAS** and confirm the value carries over automatically without appearing in the URL.
2. **Break-Even ROAS & Net Margin**: Switch presets (`Shopify`, `Amazon FBA`, `Etsy`, `TikTok Shop US`), test an unprofitable negative-margin scenario (confirm clear warning and zero `NaN`), test Copy Summary and CSV download.
3. **Inventory Cashflow & CCC Simulator**: Enter a high-growth scenario (`20%` monthly growth, `30%` deposit, `45`-day lead time) to trigger a Cash Crunch alert and confirm the SVG cash chart + 12-month table identify the exact trough month and required Working Capital Buffer; then test a Net-60 supplier term with low DIO/DSO to verify a favorable negative CCC displays cleanly.
4. **Max Safe Discount / Promo Margin**: Test Percentage Off, Fixed Off, and Bundle modes; push discount above the safe ceiling to verify the Margin Danger Zone alert; test Print/PDF preview.
5. **Responsive Mobile Check (360px)**: Resize viewport to `360px` width across all 9 pages and verify zero horizontal clipping and readable breakdown cards.

## 4. Deploy for Free

Deploy the `public/` directory directly (build command: none, publish directory: `public`) on Cloudflare Pages, Netlify, or Vercel.
