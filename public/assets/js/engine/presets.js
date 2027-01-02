/**
 * Editable baseline channel fee presets for global e-commerce marketplaces.
 * All values are representative starting estimates that users can freely edit.
 */

export const CHANNEL_PRESETS = Object.freeze({
  shopify: Object.freeze({
    id: 'shopify',
    label: 'Shopify (Basic + Payments)',
    shortLabel: 'Shopify DTC',
    channelFeePct: 0,
    affiliateCommissionPct: 0,
    paymentFeePct: 2.9,
    paymentFixedFee: 0.30,
    defaultShippingCost: 6.50,
    notes: 'Estimate: 0% platform transaction fee with Shopify Payments (2.9% + $0.30) and $6.50 average 3PL/carrier shipping. Adjust to match your exact plan and weight tier.',
  }),
  amazon_fba: Object.freeze({
    id: 'amazon_fba',
    label: 'Amazon FBA (US Standard)',
    shortLabel: 'Amazon FBA',
    channelFeePct: 15.0,
    affiliateCommissionPct: 0,
    paymentFeePct: 0,
    paymentFixedFee: 0,
    defaultShippingCost: 5.80,
    notes: 'Estimate: 15% standard category referral fee and $5.80 FBA fulfillment pick-pack fee (payment processing included). Edit for your specific category and size tier.',
  }),
  etsy: Object.freeze({
    id: 'etsy',
    label: 'Etsy (US Payments)',
    shortLabel: 'Etsy US',
    channelFeePct: 6.5,
    affiliateCommissionPct: 0,
    paymentFeePct: 3.0,
    paymentFixedFee: 0.45,
    defaultShippingCost: 5.50,
    notes: 'Estimate: 6.5% transaction fee + 3.0% Etsy Payments + $0.45 fixed ($0.25 payment fixed + $0.20 listing fee). Exclude or add Offsite Ads % if applicable.',
  }),
  tiktok_shop: Object.freeze({
    id: 'tiktok_shop',
    label: 'TikTok Shop US (w/ Affiliate)',
    shortLabel: 'TikTok Shop US',
    channelFeePct: 6.0,
    affiliateCommissionPct: 15.0,
    paymentFeePct: 0,
    paymentFixedFee: 0,
    defaultShippingCost: 5.90,
    notes: 'Estimate: 6.0% US referral fee + 15.0% creator affiliate commission + $5.90 fulfillment. Set Creator Affiliate % to 0% if selling via paid ads/organic without affiliates, and add free sample costs into Other Variable Cost.',
  }),
  custom: Object.freeze({
    id: 'custom',
    label: 'Custom Channel',
    shortLabel: 'Custom',
    channelFeePct: 0,
    affiliateCommissionPct: 0,
    paymentFeePct: 2.9,
    paymentFixedFee: 0.30,
    defaultShippingCost: 6.00,
    notes: 'Enter your exact platform referral %, creator affiliate %, payment gateway fee, and fulfillment cost.',
  }),
});

export const COMPARABLE_CHANNEL_IDS = Object.freeze(['shopify', 'amazon_fba', 'etsy', 'tiktok_shop']);

export const CHANNEL_PRESET_LIST = Object.freeze(Object.values(CHANNEL_PRESETS));

export function getChannelPreset(id) {
  if (typeof id === 'string' && Object.prototype.hasOwnProperty.call(CHANNEL_PRESETS, id)) {
    return CHANNEL_PRESETS[id];
  }
  return CHANNEL_PRESETS.custom;
}
