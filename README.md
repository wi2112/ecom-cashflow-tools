# E-Commerce Unit Economics & Cashflow Web Tools

![E-Commerce Unit Economics & Cashflow Suite Preview](./public/assets/og-preview.jpg)

> **Try It Free Live (100% Client-Side):** https://wi2112.github.io/ecom-cashflow-tools/  
> **Share Feedback or Suggest Features:** https://github.com/wi2112/ecom-cashflow-tools/issues/new/choose

Global (English) suite of **100% client-side financial calculators** for e-commerce sellers (Shopify, Amazon FBA, Etsy, TikTok Shop US), built with banker-grade financial rigor, Stripe/Ramp editorial Light & Dark UI, interactive SVG gauges/waterfalls, zero backend cost, and full SEO/AdSense readiness.

## Core Tool Suite (`public/`)

1. **[Import Landed Cost Calculator](https://wi2112.github.io/ecom-cashflow-tools/import-landed-cost/)** — Factory/unit cost, optional manual supplier-currency FX (e.g., CNY/EUR → USD), ocean/air freight, insurance, US FOB vs. EU/UK CIF customs duties/tariffs, brokerage/3PL receiving, defect shrinkage buffer, interactive landed-cost buildup waterfall, and 1-click private handoff into downstream tools.
2. **[Break-Even ROAS & Net Margin Calculator](https://wi2112.github.io/ecom-cashflow-tools/break-even-roas/)** — Editable presets for Shopify, Amazon FBA, Etsy, and TikTok Shop US, return-adjusted net revenue, Advanced Accounting return leakage (restockable %, return shipping, non-refundable Stripe/Shopify fees), ROAS Health Radial Gauge, Per-Order Profit Waterfall Bridge, and ROAS sensitivity matrix.
3. **[Inventory Cashflow & Cash Conversion Cycle (CCC) Simulator](https://wi2112.github.io/ecom-cashflow-tools/inventory-cashflow-ccc/)** — Exact CCC (`DIO + DSO − Effective DPO`), Reorder Point & Safety Stock, interactive 12-month projected cash runway chart with hover month breakdowns, Cash Trough detection, Working Capital Buffer needed, and Cash Crunch alerts.
4. **[Max Safe Discount / Promo Margin Calculator](https://wi2112.github.io/ecom-cashflow-tools/max-safe-discount/)** — Promotional Discount Safety Meter, side-by-side comparison chart for `% Off`, `Fixed $ Off`, and `Multi-Unit Bundles`, required sales volume lift %, and Margin Danger Zone alerts.
5. **Privacy & Free Exports** — Zero signups, zero server transmission of financial inputs, Light/Dark executive theme switcher, and 100% free **Copy Summary**, **CSV Download**, and **Print / Save as PDF**.

## Community Feedback Welcome!

This public preview is open for e-commerce sellers, media buyers, and founders to test and critique:
- **[Submit Product Feedback / Feature Ideas](https://github.com/wi2112/ecom-cashflow-tools/issues/new?template=feedback.yml)** — Tell us what felt useful, what felt missing, or which presets/sliders/charts you want next.
- **[Report a Bug or Formula Edge Case](https://github.com/wi2112/ecom-cashflow-tools/issues/new?template=bug_report.yml)** — Share inputs and expected vs. actual numbers.

## Quick Local Preview

Zero build or `npm install` required—serve `public/` directly with Python:

```powershell
python -m http.server 8787 --directory public
```

Open `http://127.0.0.1:8787/` in any desktop or mobile browser.

## Automated Verification Suite

1. **Python `Decimal` Financial Oracle & Static SEO/Privacy Audit**:
   ```powershell
   python -m unittest discover -s tests -v
   ```
2. **In-Browser Production ES-Module Unit Tests**:
   ```powershell
   python -m http.server 8765
   ```
   Open `http://127.0.0.1:8765/tests/engine-test-runner.html` to verify all 17 assertions against the exact production `public/assets/js/engine/*.js` modules (`±$0.01` / `±0.01%`, zero `NaN`/`Infinity`).

## Deployment

- **GitHub Pages (Active):** Automatically tested & deployed from `public/` on every push to `main` via `.github/workflows/deploy-pages.yml`.
- **Cloudflare Pages / Netlify / Vercel:** Zero build command, publish directory `public`.

## License

Released under the [MIT License](./LICENSE).
