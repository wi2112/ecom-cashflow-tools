<!--
Sync Impact Report
- Version change: template (unratified) -> 1.0.0
- Modified principles: Initial ratification establishing Principles I–V
- Added sections: Core Principles (I–V), Operational & Compliance Constraints, Quality Gates & Delivery Workflow, Governance
- Removed sections: None
- Follow-up TODOs: None
-->

# E-Commerce Unit Economics & Cashflow Web Tools Constitution

## Core Principles

### I. Banker-Grade Financial Rigor (NON-NEGOTIABLE)
Every calculator MUST implement explicit, deterministic, auditable financial formulas grounded in standard e-commerce unit economics, landed-cost accounting, and working-capital management. All intermediate line items (customs/duty base, platform and payment fee bases, return-adjusted net revenue, contribution margin, and period-by-period cash trough) MUST be surfaced transparently and reconcile cleanly with headline metrics; rounding MUST occur only at presentation boundaries and never cascade mid-formula. Boundary conditions—including zero or negative contribution margin, 100% return or defect rates, zero quantity/price, negative Cash Conversion Cycle, and division-by-zero states—MUST return explicit, domain-accurate statuses and warnings rather than silent errors, `NaN`, or `Infinity`.

**Rationale**: E-commerce operators allocate real inventory capital, ad budgets, and promotional discounts from these numbers; opaque shortcuts or unstable edge-case math erode credibility and risk direct financial loss.

### II. Pure Calculation Engine & Test-First Verification (NON-NEGOTIABLE)
All financial calculations MUST reside in pure, stateless, UI-independent modules with strictly defined inputs, outputs, and warning states. No formula math may be embedded inline inside view templates or interface event handlers. Automated unit tests covering every calculator formula, worked benchmark scenario, and boundary condition MUST be authored and verified against hand-checked reference values before UI integration is considered complete.

**Rationale**: Isolating pure math from presentation guarantees deterministic auditability, prevents UI refactors from introducing silent rounding regressions, and allows the same calculation core to drive interactive views, charts, and exports.

### III. 100% Client-Side Privacy & Zero-Backend Architecture
All calculator computations, scenario analyses, and free-tier outputs MUST execute 100% client-side in the user's browser with zero required backend servers, databases, or paid runtime APIs. User-entered business financials (unit costs, margins, ad spend, supplier terms, cash balances) MUST never be transmitted to any first-party backend or injected into third-party analytics or advertising payloads; any optional local persistence MUST remain strictly within the user's browser and be explicitly clearable by the user. The entire application MUST build as static assets deployable at zero hosting cost on modern static edge platforms (Cloudflare Pages, Netlify, Vercel).

**Rationale**: Client-side execution achieves zero ongoing server cost, instant calculation feedback, and strict commercial privacy for sensitive seller unit economics.

### IV. SEO, AdSense & Educational Content Readiness
Every calculator page MUST function as a complete, search-indexable English resource combining the interactive tool with transparent formula explanations, realistic pre-filled worked examples, practical seller FAQs, and clear decision guidance. Before monetization is activated, the site MUST publish clear, accessible compliance pages: Financial & Tax Disclaimer (clarifying educational estimates rather than financial, accounting, or customs brokerage advice), Privacy Policy, Terms of Use, and About/Contact. All pages MUST follow mobile-first responsive design, accessible semantic markup, and fast load performance meeting Core Web Vitals standards on mobile devices.

**Rationale**: Sustainable organic search traffic and Google AdSense approval require original high-utility educational content, transparent publisher disclosures, and fast mobile usability rather than bare thin-content widgets.

### V. Non-Intrusive Monetization & Scope Discipline
All four core calculators MUST remain free, un-gated, and immediately operable without account signup, email capture walls, or paywalls. Monetization surfaces—Google AdSense placements, contextual e-commerce/fintech affiliate recommendations, and optional Pro PDF/CSV export—MUST never obstruct calculator inputs or results, trigger deceptive layout shifts, or alter calculation objectivity. Scope MUST adhere to YAGNI discipline: live carrier/tariff APIs, user accounts, cloud sync, or multi-user team workspaces are out of scope unless ratified by a formal constitution amendment.

**Rationale**: Frictionless free utility builds repeat bookmarks and word-of-mouth referrals, which compound long-term organic search and affiliate revenue without bloating maintenance complexity.

## Operational & Compliance Constraints

- **Language & Market Focus**: Primary interface, formulas, examples, and SEO content MUST be authored in clear global English tailored to cross-border and US-focused e-commerce sellers.
- **Editable Channel Presets**: Platform presets (Shopify, Amazon FBA, Etsy, TikTok Shop US) MUST expose their underlying fee rates and fixed charges as editable fields so sellers can adjust immediately when marketplace fee schedules change.
- **Affiliate & Financial Disclosures**: Every affiliate recommendation MUST carry a clear, prominent disclosure consistent with FTC guidelines, and every calculator MUST display a visible educational-estimate disclaimer near its outputs.
- **Viewport & Accessibility Baseline**: Every calculator and result breakdown MUST remain usable on viewports from 360px wide upward with zero horizontal clipping of primary controls, explicit form labels, and keyboard-accessible inputs.

## Quality Gates & Delivery Workflow

- **Spec-Driven Delivery**: Every new tool, formula revision, or monetization feature MUST complete specification (`/speckit-specify`), ambiguity resolution (`/speckit-clarify`), technical planning (`/speckit-plan`), and task breakdown (`/speckit-tasks`) prior to implementation.
- **Formula Verification Gate**: Each calculator MUST pass automated unit tests across at least three independently hand-verified scenarios—(1) standard profitable operation, (2) thin-margin/cash-crunch warning case, and (3) extreme boundary/invalid-input case—matching reference calculations within `±$0.01` for currency values and `±0.01%` for percentage metrics.
- **Static Build & Discoverability Gate**: Every release MUST generate a clean static build with zero runtime console errors, unique page titles and meta descriptions, canonical URLs, valid structured metadata where applicable, and verified internal navigation links.
- **Privacy Leak Gate**: Releases MUST verify that user financial inputs are never sent in outbound network requests and never appended to browser URLs unless explicitly triggered by a user-initiated share action with clear notice.

## Governance

- **Supremacy**: This constitution governs all specifications, architecture plans, task lists, and code reviews in this repository and supersedes ad-hoc shortcuts or conflicting conventions.
- **Amendment Procedure**: Modifying or adding principles, introducing backend services or authentication, or expanding beyond static client-side execution requires updating `.specify/memory/constitution.md` with documented rationale, recording a Sync Impact Report, and aligning any impacted specs or plans before implementation.
- **Versioning Policy**: Semantic versioning (`MAJOR.MINOR.PATCH`) applies to this constitution: `MAJOR` for backward-incompatible principle removals or architectural reversals; `MINOR` for new principles or materially expanded governance mandates; `PATCH` for wording refinements, clarifications, and typo fixes.
- **Compliance Review**: Every `/speckit-plan` Constitution Check and pre-release review MUST explicitly verify adherence to Principles I–V; any narrowly scoped exception MUST be justified in the plan's Complexity Tracking section before work proceeds.

**Version**: 1.0.0 | **Ratified**: 2026-12-30 | **Last Amended**: 2026-12-30
