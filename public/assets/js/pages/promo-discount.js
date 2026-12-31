/**
 * Max Safe Discount & Promo Margin Calculator — DOM Controller (US4).
 * Delegates 100% of math to engine/promoDiscount.js.
 */

import {
  DEFAULT_PROMO_SCENARIO,
  calculatePromoDiscount,
  formatCurrency,
  formatPercent,
} from '../engine/index.js';
import {
  loadToolState,
  saveToolState,
  clearToolState,
  consumeLandedCostHandoff,
} from '../ui/storage.js';
import { copySummaryText, downloadCsv, triggerPrintPdf } from '../ui/export.js';
import {
  renderRadialGaugeHtml,
  renderComparisonBarsHtml,
  bindChartTooltips,
} from '../ui/charts.js';
import { initMonetization } from '../ui/monetization.js';
import {
  initSiteChrome,
  parseNumericInput,
  renderWarnings,
  highlightFieldErrors,
  showToast,
} from '../ui/chrome.js';

const TOOL_KEY = 'promo';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('promo-form');
  if (!form) return;

  let currencyCode = 'USD';
  let state = loadToolState(TOOL_KEY, DEFAULT_PROMO_SCENARIO);
  let lastResult = null;

  const chrome = initSiteChrome({
    onCurrencyChange: (newCode) => {
      currencyCode = newCode;
      recalculate();
    },
  });
  currencyCode = chrome.getCurrency();
  initMonetization('promo');

  const handoff = consumeLandedCostHandoff('promo');
  if (handoff) {
    state.landedUnitCost = handoff.landedUnitCost;
    chrome.setCurrency(handoff.reportingCurrency);
    currencyCode = handoff.reportingCurrency;
    saveToolState(TOOL_KEY, state);
    const banner = document.getElementById('handoff-banner');
    if (banner) {
      banner.removeAttribute('hidden');
      banner.querySelector('[data-handoff-text]').textContent =
        `Imported True Landed Cost (${formatCurrency(handoff.landedUnitCost, currencyCode)}/unit) from Import Landed Cost Calculator.`;
    }
  }

  function syncFormFromState() {
    const numFields = [
      'regularPrice',
      'landedUnitCost',
      'shippingFulfillmentCost',
      'variableFeePct',
      'fixedTransactionFee',
      'adCpaPerOrder',
      'minProfitFloorValue',
      'proposedDiscountPct',
      'proposedFixedOff',
      'bundleBuyQty',
      'bundleOfferPrice',
      'bundleExtraShippingPerUnit',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = state[f] ?? '';
    }
    const floorSel = form.querySelector('[name="minProfitFloorMode"]');
    if (floorSel) floorSel.value = state.minProfitFloorMode || 'margin_pct';

    updatePromoTypeUI();
    updateFloorUnitUI();
  }

  function updatePromoTypeUI() {
    const type = state.promoType || 'percent_off';
    document.querySelectorAll('[data-promo-type]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.promoType === type);
      btn.setAttribute('aria-pressed', String(btn.dataset.promoType === type));
    });
    const pctWrap = document.getElementById('promo-percent-wrap');
    const fixedWrap = document.getElementById('promo-fixed-wrap');
    const bundleWrap = document.getElementById('promo-bundle-wrap');
    if (pctWrap) pctWrap.hidden = type !== 'percent_off';
    if (fixedWrap) fixedWrap.hidden = type !== 'fixed_off';
    if (bundleWrap) bundleWrap.hidden = type !== 'bundle';
  }

  function updateFloorUnitUI() {
    const addon = document.getElementById('floor-unit-addon');
    if (!addon) return;
    if (state.minProfitFloorMode === 'fixed_amount') {
      addon.setAttribute('data-currency-symbol', '');
      chrome.setCurrency(currencyCode);
    } else {
      addon.removeAttribute('data-currency-symbol');
      addon.textContent = '%';
    }
  }

  function readStateFromForm() {
    const numFields = [
      'regularPrice',
      'landedUnitCost',
      'shippingFulfillmentCost',
      'variableFeePct',
      'fixedTransactionFee',
      'adCpaPerOrder',
      'minProfitFloorValue',
      'proposedDiscountPct',
      'proposedFixedOff',
      'bundleBuyQty',
      'bundleOfferPrice',
      'bundleExtraShippingPerUnit',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) state[f] = parseNumericInput(el);
    }
    const floorSel = form.querySelector('[name="minProfitFloorMode"]');
    if (floorSel) state.minProfitFloorMode = floorSel.value;
    updateFloorUnitUI();
  }

  function recalculate() {
    const res = calculatePromoDiscount({ ...state, reportingCurrency: currencyCode });
    lastResult = res;

    renderWarnings(document.getElementById('promo-alerts'), res.warnings);
    highlightFieldErrors(form, res.warnings);

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    const promoCard = document.getElementById('kpi-promo-card');
    const liftCard = document.getElementById('kpi-lift-card');

    if (!res.valid) {
      [
        'kpi-max-disc',
        'kpi-max-sub',
        'kpi-promo-margin',
        'kpi-promo-sub',
        'kpi-vol-lift',
        'kpi-lift-sub',
        'kpi-min-price',
        'kpi-min-sub',
      ].forEach((id) => setText(id, '—'));
      document.getElementById('promo-chart').innerHTML = '';
      document.getElementById('promo-compare-body').innerHTML = '';
      return;
    }

    setText('kpi-max-disc', formatPercent(res.maxSafe.maxSafeDiscountPct, 2));
    setText(
      'kpi-max-sub',
      res.maxSafe.alreadyBelowFloor
        ? 'No discount headroom left'
        : `Up to ${formatCurrency(res.maxSafe.maxSafeDiscountAmount, currencyCode)} off single unit`
    );

    setText(
      'kpi-min-price',
      res.maxSafe.minSafePrice !== null ? formatCurrency(res.maxSafe.minSafePrice, currencyCode) : 'N/A'
    );
    setText(
      'kpi-min-sub',
      state.minProfitFloorMode === 'margin_pct'
        ? `Minimum price for ${formatPercent(state.minProfitFloorValue, 1)} margin floor`
        : `Minimum price for ${formatCurrency(state.minProfitFloorValue, currencyCode)} profit floor`
    );

    setText('kpi-promo-margin', formatCurrency(res.promo.contributionPerOrder, currencyCode, { showPlus: true }));
    setText(
      'kpi-promo-sub',
      `${formatPercent(res.promo.marginPct, 2)} margin · ${formatCurrency(res.promo.contributionPerUnit, currencyCode)}/unit (${res.promo.units}u)`
    );
    if (promoCard) {
      promoCard.className = `kpi-card ${res.inDangerZone ? 'kpi-danger' : 'kpi-positive'}`;
    }

    if (res.requiredVolumeLiftPct === null) {
      setText('kpi-vol-lift', res.isLossPerSale ? 'Impossible' : 'N/A');
      setText(
        'kpi-lift-sub',
        res.isLossPerSale ? 'Losing money per sale — volume increases losses' : 'Baseline profit <= 0'
      );
      if (liftCard) liftCard.className = 'kpi-card kpi-danger';
    } else if (res.requiredVolumeLiftPct <= 0) {
      setText('kpi-vol-lift', formatPercent(res.requiredVolumeLiftPct, 1, { showPlus: true }));
      setText('kpi-lift-sub', 'Accretive offer — earns more profit per unit than baseline!');
      if (liftCard) liftCard.className = 'kpi-card kpi-positive';
    } else {
      setText('kpi-vol-lift', formatPercent(res.requiredVolumeLiftPct, 1, { showPlus: true }));
      setText('kpi-lift-sub', 'Extra unit volume needed to match full-price total profit');
      if (liftCard) liftCard.className = 'kpi-card';
    }

    // High-End Interactive Visuals: 1) Discount Safety Speedometer Gauge + 2) Regular vs Promo Bar Bridge
    const p = res.promo;
    const b = res.baseline;
    const chartEl = document.getElementById('promo-chart');

    const safeCeiling = Math.max(1, res.maxSafe.maxSafeDiscountPct);
    const effDisc = Math.max(0, p.effectiveDiscountPct);
    const gaugeMax = Math.min(100, Math.max(safeCeiling * 1.35, effDisc * 1.15, 25));
    const safeBoundary = Math.max(0.05, Math.min(0.88, safeCeiling / gaugeMax));
    const cautionStart = safeBoundary * 0.72;
    const needleRatio = Math.max(0, Math.min(1, effDisc / gaugeMax));
    const status = res.inDangerZone ? 'danger' : needleRatio >= cautionStart ? 'warn' : 'safe';
    const statusPillText =
      status === 'danger' ? 'Margin Danger Zone' : status === 'warn' ? 'Approaching Limit' : 'Safe Promo Zone';

    const gaugeHtml = renderRadialGaugeHtml({
      title: 'Promotional Discount Safety Meter',
      ratio: needleRatio,
      zones: [
        { from: 0, to: cautionStart, color: '#059669' },
        { from: cautionStart, to: safeBoundary, color: '#d97706' },
        { from: safeBoundary, to: 1.0, color: '#dc2626' },
      ],
      centerValue: formatPercent(effDisc, 1),
      centerSub: `Safe Max: ${formatPercent(res.maxSafe.maxSafeDiscountPct, 1)}`,
      minLabel: '0% Off',
      maxLabel: `${gaugeMax.toFixed(0)}% Off`,
      status,
      statusPillText,
      headline: res.isLossPerSale
        ? `Losing ${formatCurrency(Math.abs(p.contributionPerOrder), currencyCode)} on every promo order`
        : res.inDangerZone
          ? `Below your minimum profit floor (${formatPercent(p.marginPct, 1)} promo margin)`
          : `Earns ${formatCurrency(p.contributionPerOrder, currencyCode)} profit per promo order (${formatPercent(p.marginPct, 1)})`,
      description:
        res.requiredVolumeLiftPct === null
          ? 'No increase in sales volume can recover baseline profit while unit margin is zero or negative.'
          : res.requiredVolumeLiftPct <= 0
            ? `This bundle is margin-accretive: you earn ${formatCurrency(Math.abs(res.profitDeltaPerUnit), currencyCode)} more profit per unit than full price!`
            : `You must sell ${formatPercent(res.requiredVolumeLiftPct, 1, { showPlus: true })} more units during the sale just to match full-price total profit.`,
    });

    const compareHtml = renderComparisonBarsHtml({
      title: 'Regular Order vs. Proposed Promo Economics',
      leftLabel: 'Regular (1 unit)',
      rightLabel: p.units > 1 ? `Bundle (${p.units} units)` : 'Proposed Promo',
      currencyCode,
      items: [
        { label: 'Order Price', left: b.price, right: p.orderPrice, isProfit: false },
        { label: 'Variable Cost', left: b.totalCost, right: p.totalCost, isProfit: false },
        { label: 'Profit / Order', left: b.contributionMargin, right: p.contributionPerOrder, isProfit: true },
        { label: 'Profit / Unit', left: b.contributionMargin, right: p.contributionPerUnit, isProfit: true },
      ],
    });

    chartEl.innerHTML = `<div class="visual-grid">${gaugeHtml}${compareHtml}</div>`;
    bindChartTooltips(chartEl);

    // Side-by-side comparison table
    const compRows = [
      ['Order Price', formatCurrency(b.price, currencyCode), formatCurrency(p.orderPrice, currencyCode)],
      ['Units per Order', '1', String(p.units)],
      ['Effective Discount %', '0.00%', formatPercent(p.effectiveDiscountPct, 2)],
      ['Landed COGS', formatCurrency(state.landedUnitCost, currencyCode), formatCurrency(p.cogs, currencyCode)],
      ['Shipping & Fulfillment', formatCurrency(state.shippingFulfillmentCost, currencyCode), formatCurrency(p.shipping, currencyCode)],
      ['Variable Channel + Payment Fee', formatCurrency(b.variableFee, currencyCode), formatCurrency(p.variableFee, currencyCode)],
      ['Ad CPA per Order', formatCurrency(state.adCpaPerOrder, currencyCode), formatCurrency(p.adCpa, currencyCode)],
      ['Total Order Variable Cost', formatCurrency(b.totalCost, currencyCode), formatCurrency(p.totalCost, currencyCode)],
      ['Contribution Profit / Order', formatCurrency(b.contributionMargin, currencyCode, { showPlus: true }), formatCurrency(p.contributionPerOrder, currencyCode, { showPlus: true }), true],
      ['Contribution Profit / Unit', formatCurrency(b.contributionMargin, currencyCode, { showPlus: true }), formatCurrency(p.contributionPerUnit, currencyCode, { showPlus: true }), true],
      ['Contribution Margin %', formatPercent(b.marginPct, 2), formatPercent(p.marginPct, 2), true],
    ];

    document.getElementById('promo-compare-body').innerHTML = compRows
      .map(
        ([label, baseVal, promoVal, isTotal]) => `
      <tr class="${isTotal ? 'row-total' : ''}">
        <td>${label}</td>
        <td class="num">${baseVal}</td>
        <td class="num">${promoVal}</td>
      </tr>`
      )
      .join('');
  }

  form.addEventListener('input', () => {
    readStateFromForm();
    saveToolState(TOOL_KEY, state);
    recalculate();
  });

  form.addEventListener('change', () => {
    readStateFromForm();
    saveToolState(TOOL_KEY, state);
    recalculate();
  });

  document.querySelectorAll('[data-promo-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.promoType = btn.dataset.promoType;
      updatePromoTypeUI();
      saveToolState(TOOL_KEY, state);
      recalculate();
    });
  });

  document.getElementById('btn-reset')?.addEventListener('click', () => {
    clearToolState(TOOL_KEY);
    state = { ...DEFAULT_PROMO_SCENARIO };
    syncFormFromState();
    recalculate();
    document.getElementById('handoff-banner')?.setAttribute('hidden', '');
    showToast('Reset to default promo example and cleared locally saved inputs.');
  });

  document.getElementById('btn-copy')?.addEventListener('click', async () => {
    if (!lastResult || !lastResult.valid) return;
    const lines = [
      `Regular Price: ${formatCurrency(lastResult.baseline.price, currencyCode)} | Baseline Profit: ${formatCurrency(lastResult.baseline.contributionMargin, currencyCode)} (${formatPercent(lastResult.baseline.marginPct, 2)})`,
      `Max Safe Single-Unit Discount: ${formatPercent(lastResult.maxSafe.maxSafeDiscountPct, 2)} (${formatCurrency(lastResult.maxSafe.maxSafeDiscountAmount, currencyCode)} off · Min Safe Price ${formatCurrency(lastResult.maxSafe.minSafePrice, currencyCode)})`,
      `Proposed Promo (${state.promoType}): ${formatCurrency(lastResult.promo.orderPrice, currencyCode)} for ${lastResult.promo.units} unit(s) (${formatPercent(lastResult.promo.effectiveDiscountPct, 2)} off)`,
      `Promo Contribution Profit: ${formatCurrency(lastResult.promo.contributionPerOrder, currencyCode, { showPlus: true })}/order (${formatPercent(lastResult.promo.marginPct, 2)} margin)`,
      `Required Unit Volume Lift: ${lastResult.requiredVolumeLiftPct !== null ? formatPercent(lastResult.requiredVolumeLiftPct, 1, { showPlus: true }) : 'Impossible (loss per sale)'}`,
    ];
    const { ok } = await copySummaryText('Max Safe Discount & Promo Margin Summary', lines);
    showToast(ok ? 'Summary copied to clipboard!' : 'Could not copy automatically—use Print/CSV instead.');
  });

  document.getElementById('btn-csv')?.addEventListener('click', () => {
    if (!lastResult || !lastResult.valid) return;
    const b = lastResult.baseline;
    const p = lastResult.promo;
    const rows = [
      ['Order Price', b.price.toFixed(2), p.orderPrice.toFixed(2)],
      ['Units per Order', '1', String(p.units)],
      ['Effective Discount %', '0.00%', `${p.effectiveDiscountPct.toFixed(2)}%`],
      ['Landed COGS', state.landedUnitCost.toFixed(2), p.cogs.toFixed(2)],
      ['Shipping & Fulfillment', state.shippingFulfillmentCost.toFixed(2), p.shipping.toFixed(2)],
      ['Variable Channel + Payment Fee', b.variableFee.toFixed(2), p.variableFee.toFixed(2)],
      ['Ad CPA per Order', state.adCpaPerOrder.toFixed(2), p.adCpa.toFixed(2)],
      ['Total Variable Cost', b.totalCost.toFixed(2), p.totalCost.toFixed(2)],
      ['Contribution Profit per Order', b.contributionMargin.toFixed(2), p.contributionPerOrder.toFixed(2)],
      ['Contribution Profit per Unit', b.contributionMargin.toFixed(2), p.contributionPerUnit.toFixed(2)],
      ['Contribution Margin %', `${b.marginPct.toFixed(2)}%`, `${p.marginPct.toFixed(2)}%`],
      ['Max Safe Single-Unit Discount %', '', `${lastResult.maxSafe.maxSafeDiscountPct.toFixed(2)}%`],
      ['Required Volume Lift %', '', lastResult.requiredVolumeLiftPct !== null ? `${lastResult.requiredVolumeLiftPct.toFixed(2)}%` : 'Impossible'],
    ];
    downloadCsv(
      'max-safe-discount-comparison.csv',
      ['Metric', `Baseline (${currencyCode})`, `Proposed Promo (${currencyCode})`],
      rows
    );
    showToast('Comparison CSV downloaded.');
  });

  document.getElementById('btn-print')?.addEventListener('click', () => triggerPrintPdf());

  syncFormFromState();
  recalculate();
});
