/**
 * Non-intrusive, config-togglable monetization helper.
 *
 * Principle V compliance:
 * - AdSense slots default to DISABLED (`adsEnabled: false`) until publisher approval so zero broken/empty frames render.
 * - Contextual seller resource recommendations render ONLY below educational guides with explicit FTC disclosure.
 * - Never blocks calculators, never gates exports, and never transmits user financial inputs.
 */

export const MONETIZATION_CONFIG = Object.freeze({
  adsEnabled: false,
  adsenseClientId: '', // Add 'ca-pub-XXXXXXXXXXXXXXXX' only after Google AdSense approval
  affiliateResourcesEnabled: true,
});

const CONTEXTUAL_RESOURCES = Object.freeze({
  roas: [
    {
      category: 'Storefront & Checkout',
      title: 'Shopify — Global E-Commerce Platform',
      description: 'Compare plan payment rates and built-in multi-channel checkout to lower processing fees.',
      url: '#configure-affiliate-shopify',
      cta: 'Explore Platform',
    },
    {
      category: 'Analytics & Attribution',
      title: 'Profit & Ad Attribution Tracking',
      description: 'Sync ad spend, refunds, and landed COGS automatically once you scale past single-SKU spreadsheets.',
      url: '#configure-affiliate-analytics',
      cta: 'Compare Trackers',
    },
  ],
  landed: [
    {
      category: 'Cross-Border Payments',
      title: 'Multi-Currency Supplier FX Accounts',
      description: 'Reduce wire spread when paying overseas factories in CNY, EUR, or GBP compared to retail bank wires.',
      url: '#configure-affiliate-fx',
      cta: 'Compare FX Rates',
    },
    {
      category: 'Freight & 3PL',
      title: 'Freight Forwarding & 3PL Quotes',
      description: 'Benchmark ocean FCL/LCL vs. air freight and US 3PL receiving rates before locking your next PO.',
      url: '#configure-affiliate-freight',
      cta: 'Request Freight Quote',
    },
  ],
  cashflow: [
    {
      category: 'Working Capital',
      title: 'E-Commerce Inventory & PO Financing',
      description: 'Bridge 45–90 day supplier deposit gaps without diluting equity when growth outpaces payout speed.',
      url: '#configure-affiliate-capital',
      cta: 'Review Financing Options',
    },
    {
      category: 'Business Banking',
      title: 'High-Yield Operating Accounts for Sellers',
      description: 'Separate inventory reserve sub-accounts from daily ad-spend cards to prevent surprise cash crunches.',
      url: '#configure-affiliate-banking',
      cta: 'Compare Accounts',
    },
  ],
  promo: [
    {
      category: 'Retention & Bundles',
      title: 'Post-Purchase Upsell & Bundle Builders',
      description: 'Lift Average Order Value with tiered multi-pack bundles instead of margin-eroding site-wide discounts.',
      url: '#configure-affiliate-bundles',
      cta: 'Explore Bundle Tools',
    },
    {
      category: 'Email & SMS Marketing',
      title: 'Owned-Audience Campaign Automation',
      description: 'Drive promotional volume at near-zero incremental CPA through segmented email and SMS flows.',
      url: '#configure-affiliate-retention',
      cta: 'Compare Platforms',
    },
  ],
});

export function initMonetization(toolContext) {
  // 1. Keep AdSense containers collapsed/hidden unless explicitly enabled post-approval
  document.querySelectorAll('[data-ad-slot]').forEach((el) => {
    if (!MONETIZATION_CONFIG.adsEnabled || !MONETIZATION_CONFIG.adsenseClientId) {
      el.setAttribute('hidden', '');
    } else {
      el.removeAttribute('hidden');
    }
  });

  // 2. Render FTC-disclosed contextual seller resources below educational content
  const container = document.getElementById('contextual-resources');
  if (!container) return;
  if (!MONETIZATION_CONFIG.affiliateResourcesEnabled) {
    container.setAttribute('hidden', '');
    return;
  }

  const items = CONTEXTUAL_RESOURCES[toolContext] || CONTEXTUAL_RESOURCES.roas;
  container.innerHTML = `
    <div class="resources-header">
      <div>
        <span class="eyebrow">Optional Seller Resources</span>
        <h3>Tools That Help Improve These Numbers</h3>
      </div>
      <p class="ftc-note">
        <strong>FTC Disclosure:</strong> Some partner links below may become affiliate links that earn a small commission at no extra cost to you. Recommendations never affect calculator math or objectivity.
      </p>
    </div>
    <div class="resource-grid">
      ${items
        .map(
          (item) => `
        <article class="resource-card">
          <span class="resource-cat">${item.category}</span>
          <h4>${item.title}</h4>
          <p>${item.description}</p>
          <a class="resource-link" href="${item.url}" rel="nofollow sponsored noopener">${item.cta} &rarr;</a>
        </article>`
        )
        .join('')}
    </div>
  `;
}
