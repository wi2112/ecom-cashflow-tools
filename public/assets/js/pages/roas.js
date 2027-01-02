/**
 * Break-Even ROAS & Net Margin Calculator — DOM Controller (US1).
 * Delegates 100% of math to engine/roasMargin.js.
 */

import {
  DEFAULT_ROAS_SCENARIO,
  calculateRoasMargin,
  compareChannelsForSku,
  CHANNEL_PRESET_LIST,
  getChannelPreset,
  formatCurrency,
  formatPercent,
  formatMultiple,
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
  renderWaterfallChartHtml,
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

const TOOL_KEY = 'roas';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('roas-form');
  if (!form) return;

  let currencyCode = 'USD';
  let state = loadToolState(TOOL_KEY, DEFAULT_ROAS_SCENARIO);
  let lastResult = null;

  const chrome = initSiteChrome({
    onCurrencyChange: (newCode) => {
      currencyCode = newCode;
      recalculate();
    },
  });
  currencyCode = chrome.getCurrency();
  initMonetization('roas');

  // Consume optional Landed Cost handoff from Import Landed Cost tool
  const handoff = consumeLandedCostHandoff('roas');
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

  // Populate channel presets
  const presetSelect = form.querySelector('[name="presetId"]');
  if (presetSelect) {
    presetSelect.innerHTML = CHANNEL_PRESET_LIST.map(
      (p) => `<option value="${p.id}">${p.label}</option>`
    ).join('');
  }

  function syncFormFromState() {
    const numFields = [
      'sellingPrice',
      'landedUnitCost',
      'shippingFulfillmentCost',
      'channelFeePct',
      'affiliateCommissionPct',
      'paymentFeePct',
      'paymentFixedFee',
      'otherVariableCost',
      'returnRatePct',
      'restockableReturnPct',
      'returnShippingCost',
      'currentRoas',
      'currentCpa',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = state[f] ?? '';
    }
    if (presetSelect) presetSelect.value = state.presetId || 'shopify';

    const advCheck = form.querySelector('[name="advancedEnabled"]');
    if (advCheck) advCheck.checked = Boolean(state.advancedEnabled);
    const advBody = document.getElementById('advanced-body');
    if (advBody) advBody.hidden = !state.advancedEnabled;

    const nonRefCheck = form.querySelector('[name="paymentFeeNonRefundable"]');
    if (nonRefCheck) nonRefCheck.checked = Boolean(state.paymentFeeNonRefundable);

    updatePresetNote();
    updateAdModeUI();
  }

  function updatePresetNote() {
    const noteEl = document.getElementById('preset-note');
    if (!noteEl) return;
    const preset = getChannelPreset(state.presetId);
    noteEl.textContent = preset.notes;
  }

  function updateAdModeUI() {
    const mode = state.adInputMode || 'roas';
    document.querySelectorAll('[data-ad-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.adMode === mode);
      btn.setAttribute('aria-pressed', String(btn.dataset.adMode === mode));
    });
    const roasWrap = document.getElementById('ad-roas-wrap');
    const cpaWrap = document.getElementById('ad-cpa-wrap');
    if (roasWrap) roasWrap.hidden = mode !== 'roas';
    if (cpaWrap) cpaWrap.hidden = mode !== 'cpa';
  }

  function readStateFromForm() {
    const numFields = [
      'sellingPrice',
      'landedUnitCost',
      'shippingFulfillmentCost',
      'channelFeePct',
      'affiliateCommissionPct',
      'paymentFeePct',
      'paymentFixedFee',
      'otherVariableCost',
      'returnRatePct',
      'restockableReturnPct',
      'returnShippingCost',
      'currentRoas',
      'currentCpa',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) state[f] = parseNumericInput(el);
    }
    if (presetSelect) state.presetId = presetSelect.value;
    const advCheck = form.querySelector('[name="advancedEnabled"]');
    if (advCheck) state.advancedEnabled = advCheck.checked;
    const nonRefCheck = form.querySelector('[name="paymentFeeNonRefundable"]');
    if (nonRefCheck) state.paymentFeeNonRefundable = nonRefCheck.checked;
  }

  function recalculate() {
    const res = calculateRoasMargin({ ...state, reportingCurrency: currencyCode });
    lastResult = res;

    renderWarnings(document.getElementById('roas-alerts'), res.warnings);
    highlightFieldErrors(form, res.warnings);

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    const cmCard = document.getElementById('kpi-cm-card');
    const npCard = document.getElementById('kpi-np-card');

    if (!res.valid) {
      ['kpi-be-roas', 'kpi-be-cpa', 'kpi-cm', 'kpi-cm-sub', 'kpi-np', 'kpi-np-sub', 'kpi-net-rev'].forEach((id) =>
        setText(id, '—')
      );
      if (cmCard) cmCard.className = 'kpi-card';
      if (npCard) npCard.className = 'kpi-card';
      document.getElementById('roas-chart').innerHTML = '';
      const cmpBody = document.getElementById('roas-channel-compare-body');
      if (cmpBody) cmpBody.innerHTML = '';
      document.getElementById('roas-breakdown-body').innerHTML = '';
      document.getElementById('roas-sensitivity-body').innerHTML = '';
      return;
    }

    setText('kpi-be-roas', res.isProfitableBeforeAds ? formatMultiple(res.breakEvenRoas, 2, 'x') : 'N/A');
    setText(
      'kpi-be-cpa',
      res.isProfitableBeforeAds ? formatCurrency(res.breakEvenCpa, currencyCode) : 'Unprofitable'
    );
    setText('kpi-cm', formatCurrency(res.contributionMargin, currencyCode));
    setText(
      'kpi-cm-sub',
      `${formatPercent(res.contributionMarginPctOfNet, 2)} of net rev (${formatPercent(res.contributionMarginPctOfGross, 2)} gross)`
    );
    setText(
      'kpi-np',
      res.netProfitPerOrder !== null ? formatCurrency(res.netProfitPerOrder, currencyCode, { showPlus: true }) : '—'
    );
    setText(
      'kpi-np-sub',
      res.netMarginPctOfNet !== null
        ? `${formatPercent(res.netMarginPctOfNet, 2)} net margin at ${formatMultiple(res.effectiveRoas, 2, 'x')} ROAS`
        : 'Enter ROAS or CPA'
    );
    setText('kpi-net-rev', formatCurrency(res.netRevenue, currencyCode));

    if (cmCard) {
      cmCard.className = `kpi-card ${res.isProfitableBeforeAds ? 'kpi-positive' : 'kpi-danger'}`;
    }
    if (npCard) {
      if (res.netProfitPerOrder === null) {
        npCard.className = 'kpi-card';
      } else {
        npCard.className = `kpi-card ${res.netProfitPerOrder >= 0 ? 'kpi-positive' : 'kpi-danger'}`;
      }
    }

    // High-End Interactive Visuals: 1) ROAS Cushion Radial Gauge + 2) Profit Waterfall Bridge
    const b = res.breakdown;
    const chartEl = document.getElementById('roas-chart');

    let gaugeHtml = '';
    if (!res.isProfitableBeforeAds) {
      gaugeHtml = renderRadialGaugeHtml({
        title: 'ROAS Cushion & Margin Health',
        ratio: 0.05,
        zones: [
          { from: 0, to: 0.45, color: '#dc2626' },
          { from: 0.45, to: 0.65, color: '#d97706' },
          { from: 0.65, to: 1.0, color: '#059669' },
        ],
        centerValue: 'Unprofitable',
        centerSub: 'Negative Pre-Ad Margin',
        minLabel: 'Loss',
        maxLabel: '2.0x+ BE',
        status: 'danger',
        statusPillText: 'Danger Zone',
        headline: 'Negative contribution margin before ad spend',
        description: `Variable costs (${formatCurrency(b.totalVariableCost, currencyCode)}) exceed return-adjusted net revenue (${formatCurrency(res.netRevenue, currencyCode)}). Raise price or cut costs first.`,
      });
    } else {
      const be = res.breakEvenRoas;
      const eff = res.effectiveRoas ?? 0;
      const ratioToBe = be > 0 ? eff / be : 0; // 1.0 = exactly break-even, 2.0 = double break-even
      const gaugePos = Math.max(0, Math.min(1, ratioToBe / 2));
      const status = ratioToBe < 1 ? 'danger' : ratioToBe < 1.25 ? 'warn' : 'safe';
      const statusPillText =
        status === 'danger' ? 'Below Break-Even' : status === 'warn' ? 'Thin Cushion' : 'Profitable Scale';
      const headline =
        status === 'danger'
          ? `Losing ${formatCurrency(Math.abs(res.netProfitPerOrder ?? 0), currencyCode)} per order at ${formatMultiple(eff, 2, 'x')} ROAS`
          : status === 'warn'
            ? `Slim buffer above ${formatMultiple(be, 2, 'x')} Break-Even ROAS`
            : `Healthy +${formatPercent((ratioToBe - 1) * 100, 0)} cushion above Break-Even ROAS`;
      const description =
        `Break-even floor is ${formatMultiple(be, 2, 'x')} ROAS (max CPA ${formatCurrency(res.breakEvenCpa, currencyCode)}). ` +
        `At ${formatMultiple(eff, 2, 'x')} ROAS, net margin is ${formatPercent(res.netMarginPctOfNet ?? 0, 2)} of net revenue.`;

      gaugeHtml = renderRadialGaugeHtml({
        title: 'ROAS Cushion & Margin Health',
        ratio: gaugePos,
        zones: [
          { from: 0, to: 0.5, color: '#dc2626' },
          { from: 0.5, to: 0.625, color: '#d97706' },
          { from: 0.625, to: 1.0, color: '#059669' },
        ],
        centerValue: formatMultiple(eff, 2, 'x'),
        centerSub: `Floor: ${formatMultiple(be, 2, 'x')} BE`,
        minLabel: '0x',
        maxLabel: `${formatMultiple(be * 2, 1, 'x')}`,
        status,
        statusPillText,
        headline,
        description,
      });
    }

    const gross = res.grossRevenue;
    const pctGross = (val) => formatPercent((val / gross) * 100, 1);
    const waterfallSteps = [
      {
        label: 'Gross Selling Price',
        shortLabel: 'Gross',
        value: gross,
        kind: 'total',
        color: '#4f46e5',
        tooltipRows: [
          ['Gross AOV', formatCurrency(gross, currencyCode)],
          ['Share', '100.0%'],
        ],
      },
      ...(res.refundDeduction > 0
        ? [
            {
              label: `Expected Refunds (${formatPercent(state.returnRatePct, 1)})`,
              shortLabel: 'Refunds',
              value: -res.refundDeduction,
              kind: 'sub',
              color: '#f59e0b',
              tooltipRows: [
                ['Deducted', formatCurrency(-res.refundDeduction, currencyCode)],
                ['% of Gross', pctGross(-res.refundDeduction)],
                ['Net Revenue', formatCurrency(res.netRevenue, currencyCode)],
              ],
            },
          ]
        : []),
      {
        label: 'Effective Landed COGS',
        shortLabel: 'COGS',
        value: -b.effectiveCogs,
        kind: 'sub',
        color: '#334155',
        tooltipRows: [
          ['Landed COGS', formatCurrency(-b.effectiveCogs, currencyCode)],
          ['% of Gross', pctGross(-b.effectiveCogs)],
        ],
      },
      {
        label: 'Shipping, Returns & Packaging',
        shortLabel: 'Ship/Ops',
        value: -(b.outboundShipping + b.returnHandlingCost + b.otherVariableCost),
        kind: 'sub',
        color: '#0284c7',
        tooltipRows: [
          ['Outbound Shipping', formatCurrency(-b.outboundShipping, currencyCode)],
          ...(b.returnHandlingCost > 0
            ? [['Return Handling', formatCurrency(-b.returnHandlingCost, currencyCode)]]
            : []),
          ...(b.otherVariableCost > 0
            ? [['Other Variable', formatCurrency(-b.otherVariableCost, currencyCode)]]
            : []),
        ],
      },
      {
        label: 'Channel, Affiliate & Payment Fees',
        shortLabel: 'Fees',
        value: -(b.channelFee + (b.affiliateFee || 0) + b.paymentFee),
        kind: 'sub',
        color: '#7c3aed',
        tooltipRows: [
          ['Channel Fee', formatCurrency(-b.channelFee, currencyCode)],
          ...(b.affiliateFee > 0 ? [['Creator Affiliate', formatCurrency(-b.affiliateFee, currencyCode)]] : []),
          ['Payment Fee', formatCurrency(-b.paymentFee, currencyCode)],
          ['Total Fees', formatCurrency(-(b.channelFee + (b.affiliateFee || 0) + b.paymentFee), currencyCode)],
        ],
      },
      ...(res.actualAdSpend !== null
        ? [
            {
              label: `Ad Spend @ ${formatMultiple(res.effectiveRoas, 2, 'x')} ROAS`,
              shortLabel: 'Ad CPA',
              value: -res.actualAdSpend,
              kind: 'sub',
              color: '#ea580c',
              tooltipRows: [
                ['Ad CPA', formatCurrency(-res.actualAdSpend, currencyCode)],
                ['Max Safe CPA', res.breakEvenCpa !== null ? formatCurrency(res.breakEvenCpa, currencyCode) : 'N/A'],
              ],
            },
          ]
        : []),
      {
        label: res.actualAdSpend !== null ? 'Net Profit per Order' : 'Contribution Margin',
        shortLabel: res.actualAdSpend !== null ? 'Net Profit' : 'Contrib.',
        value: res.actualAdSpend !== null ? res.netProfitPerOrder : res.contributionMargin,
        kind: 'total',
        color: (res.actualAdSpend !== null ? res.netProfitPerOrder : res.contributionMargin) >= 0 ? '#059669' : '#dc2626',
        tooltipRows: [
          ['Profit / Order', formatCurrency(res.actualAdSpend !== null ? res.netProfitPerOrder : res.contributionMargin, currencyCode, { showPlus: true })],
          ['% of Net Rev', formatPercent(res.actualAdSpend !== null ? res.netMarginPctOfNet : res.contributionMarginPctOfNet, 2)],
        ],
      },
    ];

    const waterfallHtml = renderWaterfallChartHtml({
      title: 'Per-Order Profit Waterfall Bridge',
      steps: waterfallSteps,
      currencyCode,
    });

    chartEl.innerHTML = `<div class="visual-grid">${gaugeHtml}${waterfallHtml}</div>`;
    bindChartTooltips(chartEl);

    // 4-Channel Same-SKU Comparison Table
    const cmpBody = document.getElementById('roas-channel-compare-body');
    const compareRows = compareChannelsForSku({ ...state, reportingCurrency: currencyCode });
    if (cmpBody) {
      cmpBody.innerHTML = compareRows
        .map((row) => {
          const feeDetail =
            row.affiliateCommissionPct > 0
              ? `${formatPercent(row.channelFeePct, 0)} ref + ${formatPercent(row.affiliateCommissionPct, 0)} aff · ${formatCurrency(row.shippingFulfillmentCost, currencyCode)}`
              : row.paymentFeePct > 0
                ? `${formatPercent(row.channelFeePct, 1)} ref + ${formatPercent(row.paymentFeePct, 1)} pay · ${formatCurrency(row.shippingFulfillmentCost, currencyCode)}`
                : `${formatPercent(row.channelFeePct, 0)} ref · ${formatCurrency(row.shippingFulfillmentCost, currencyCode)} FBA`;
          const profitVal = row.netProfitPerOrder !== null ? row.netProfitPerOrder : row.contributionMargin;
          const isLoss = !row.isProfitableBeforeAds || (profitVal !== null && profitVal < 0);
          const rowCls = `row-clickable ${row.isActive ? 'row-breakeven' : isLoss ? 'row-loss' : row.isBest ? 'row-profit' : ''}`;
          const activeTag = row.isActive ? ' <span class="badge badge-even">Active</span>' : '';
          let verdict = '<span class="badge badge-profit">Profit</span>';
          if (!row.isProfitableBeforeAds) {
            verdict = '<span class="badge badge-loss">Neg CM</span>';
          } else if (isLoss) {
            verdict = '<span class="badge badge-loss">Loss</span>';
          } else if (row.isBest) {
            verdict = '<span class="badge badge-profit">Best</span>';
          }
          return `
            <tr class="${rowCls}" data-switch-channel="${row.id}" title="Click to switch calculator to ${row.fullLabel}">
              <td><strong>${row.label}</strong>${activeTag}<span class="cell-sub">${feeDetail}</span></td>
              <td class="num">${row.isProfitableBeforeAds ? formatMultiple(row.breakEvenRoas, 2, 'x') : 'N/A'}</td>
              <td class="num">${row.isProfitableBeforeAds ? formatCurrency(row.breakEvenCpa, currencyCode) : '—'}</td>
              <td class="num"><strong>${profitVal !== null ? formatCurrency(profitVal, currencyCode, { showPlus: true }) : '—'}</strong>${row.netMarginPctOfNet !== null ? `<span class="cell-sub">${formatPercent(row.netMarginPctOfNet, 1)} net</span>` : ''}</td>
              <td class="status-cell">${verdict}</td>
            </tr>`;
        })
        .join('');
    }

    // Itemized breakdown ledger
    const ledgerRows = [
      ['Gross Selling Price', res.grossRevenue, 100],
      [`Less: Expected Refunds (${formatPercent(state.returnRatePct, 1)})`, -res.refundDeduction, (-res.refundDeduction / res.grossRevenue) * 100],
      ['Return-Adjusted Net Revenue', res.netRevenue, (res.netRevenue / res.grossRevenue) * 100, true],
      ['Effective Landed COGS', -b.effectiveCogs, (-b.effectiveCogs / res.grossRevenue) * 100],
      ['Outbound Shipping & Fulfillment', -b.outboundShipping, (-b.outboundShipping / res.grossRevenue) * 100],
      ...(b.returnHandlingCost > 0
        ? [['Return Shipping & Handling', -b.returnHandlingCost, (-b.returnHandlingCost / res.grossRevenue) * 100]]
        : []),
      ['Channel / Referral Fee', -b.channelFee, (-b.channelFee / res.grossRevenue) * 100],
      ...(b.affiliateFee > 0
        ? [[`Creator / Affiliate Commission (${formatPercent(state.affiliateCommissionPct, 1)})`, -b.affiliateFee, (-b.affiliateFee / res.grossRevenue) * 100]]
        : []),
      ['Payment Processing Fee', -b.paymentFee, (-b.paymentFee / res.grossRevenue) * 100],
      ...(b.otherVariableCost > 0
        ? [['Other Variable Order Cost', -b.otherVariableCost, (-b.otherVariableCost / res.grossRevenue) * 100]]
        : []),
      ['Contribution Margin (Max Allowable CPA)', res.contributionMargin, res.contributionMarginPctOfGross, true],
      ...(res.actualAdSpend !== null
        ? [
            ['Current / Target Ad Spend (CPA)', -res.actualAdSpend, (-res.actualAdSpend / res.grossRevenue) * 100],
            ['Net Profit per Order', res.netProfitPerOrder, res.netMarginPctOfGross, true],
          ]
        : []),
    ];

    document.getElementById('roas-breakdown-body').innerHTML = ledgerRows
      .map(
        ([label, amount, pct, isTotal]) => `
      <tr class="${isTotal ? 'row-total' : ''}">
        <td>${label}</td>
        <td class="num">${formatCurrency(amount, currencyCode)}</td>
        <td class="num">${formatPercent(pct, 2)}</td>
      </tr>`
      )
      .join('');

    // ROAS Sensitivity Matrix
    document.getElementById('roas-sensitivity-body').innerHTML = res.sensitivityRows
      .map((row) => {
        const cls = row.isBreakEven ? 'row-breakeven' : row.status === 'loss' ? 'row-loss' : 'row-profit';
        const badge = row.isBreakEven
          ? '<span class="badge badge-even">Break-Even</span>'
          : row.status === 'loss'
            ? '<span class="badge badge-loss">Loss</span>'
            : '<span class="badge badge-profit">Profit</span>';
        const tag = row.isCurrent ? ' <strong>(Current)</strong>' : '';
        return `
          <tr class="${cls}">
            <td>${formatMultiple(row.roas, 2, 'x')}${tag}</td>
            <td class="num">${formatCurrency(row.cpa, currencyCode)}</td>
            <td class="num">${formatCurrency(row.netProfitPerOrder, currencyCode, { showPlus: true })}</td>
            <td class="num">${formatPercent(row.netMarginPctOfNet, 2)}</td>
            <td class="status-cell">${badge}</td>
          </tr>`;
      })
      .join('');
  }

  function applyChannelPreset(presetId) {
    const preset = getChannelPreset(presetId);
    state.presetId = preset.id;
    if (preset.id !== 'custom') {
      state.channelFeePct = preset.channelFeePct;
      state.affiliateCommissionPct = preset.affiliateCommissionPct ?? 0;
      state.paymentFeePct = preset.paymentFeePct;
      state.paymentFixedFee = preset.paymentFixedFee;
      state.shippingFulfillmentCost = preset.defaultShippingCost;
    }
    syncFormFromState();
    saveToolState(TOOL_KEY, state);
    recalculate();
    showToast(`Applied editable ${preset.label} preset.`);
  }

  // Event bindings
  if (presetSelect) {
    presetSelect.addEventListener('change', () => applyChannelPreset(presetSelect.value));
  }

  document.getElementById('roas-channel-compare-body')?.addEventListener('click', (e) => {
    const tr = e.target.closest('[data-switch-channel]');
    if (!tr) return;
    const chId = tr.dataset.switchChannel;
    if (chId && chId !== state.presetId) {
      applyChannelPreset(chId);
    }
  });

  document.getElementById('btn-copy-channels')?.addEventListener('click', async () => {
    if (!lastResult || !lastResult.valid) return;
    const rows = compareChannelsForSku({ ...state, reportingCurrency: currencyCode });
    const adTag =
      lastResult.effectiveRoas !== null
        ? `${formatMultiple(lastResult.effectiveRoas, 2, 'x')} ROAS (${formatCurrency(lastResult.actualAdSpend, currencyCode)} CPA)`
        : 'Before Ad Spend';
    const lines = [
      `SKU Benchmark: ${formatCurrency(state.sellingPrice, currencyCode)} Retail | ${formatCurrency(state.landedUnitCost, currencyCode)} Landed COGS | ${formatPercent(state.returnRatePct, 1)} Returns | ${adTag}`,
      '',
      ...rows.map((r) => {
        const be = r.isProfitableBeforeAds ? `${formatMultiple(r.breakEvenRoas, 2, 'x')} BE ROAS` : 'Unprofitable';
        const np =
          r.netProfitPerOrder !== null
            ? `${formatCurrency(r.netProfitPerOrder, currencyCode, { showPlus: true })}/order (${formatPercent(r.netMarginPctOfNet, 1)})`
            : `${formatCurrency(r.contributionMargin, currencyCode, { showPlus: true })} CM`;
        const flag = r.isBest ? ' [BEST]' : r.netProfitPerOrder !== null && r.netProfitPerOrder < 0 ? ' [LOSS]' : '';
        return `• ${r.label}: ${be} | Net: ${np}${flag}`;
      }),
    ];
    const { ok } = await copySummaryText('4-Channel Same-SKU Profit Comparison', lines);
    showToast(ok ? '4-Channel comparison copied!' : 'Could not copy automatically.');
  });

  form.addEventListener('input', (e) => {
    if (e.target === presetSelect) return;
    readStateFromForm();
    if (e.target.name === 'advancedEnabled') {
      const advBody = document.getElementById('advanced-body');
      if (advBody) advBody.hidden = !state.advancedEnabled;
    }
    saveToolState(TOOL_KEY, state);
    recalculate();
  });

  form.addEventListener('change', (e) => {
    if (e.target === presetSelect) return;
    readStateFromForm();
    if (e.target.name === 'advancedEnabled') {
      const advBody = document.getElementById('advanced-body');
      if (advBody) advBody.hidden = !state.advancedEnabled;
    }
    saveToolState(TOOL_KEY, state);
    recalculate();
  });

  document.querySelectorAll('[data-ad-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.adInputMode = btn.dataset.adMode;
      updateAdModeUI();
      saveToolState(TOOL_KEY, state);
      recalculate();
    });
  });

  // Reset & Clear
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    clearToolState(TOOL_KEY);
    state = { ...DEFAULT_ROAS_SCENARIO };
    syncFormFromState();
    recalculate();
    document.getElementById('handoff-banner')?.setAttribute('hidden', '');
    showToast('Reset to default example and cleared locally saved inputs.');
  });

  // Free Exports: Copy, CSV, Print/PDF
  document.getElementById('btn-copy')?.addEventListener('click', async () => {
    if (!lastResult || !lastResult.valid) return;
    const lines = [
      `Channel Preset: ${getChannelPreset(state.presetId).label}`,
      `Selling Price: ${formatCurrency(lastResult.grossRevenue, currencyCode)} | Return Rate: ${formatPercent(state.returnRatePct, 1)}`,
      `Return-Adjusted Net Revenue: ${formatCurrency(lastResult.netRevenue, currencyCode)}`,
      `Total Variable Cost: ${formatCurrency(lastResult.breakdown.totalVariableCost, currencyCode)}`,
      `Contribution Margin (Break-Even CPA): ${formatCurrency(lastResult.contributionMargin, currencyCode)} (${formatPercent(lastResult.contributionMarginPctOfNet, 2)} of Net Rev)`,
      `Break-Even ROAS: ${lastResult.isProfitableBeforeAds ? formatMultiple(lastResult.breakEvenRoas, 2, 'x') : 'Unprofitable at any ad spend'}`,
      ...(lastResult.netProfitPerOrder !== null
        ? [`Net Profit @ ${formatMultiple(lastResult.effectiveRoas, 2, 'x')} ROAS: ${formatCurrency(lastResult.netProfitPerOrder, currencyCode, { showPlus: true })} (${formatPercent(lastResult.netMarginPctOfNet, 2)} net margin)`]
        : []),
    ];
    const { ok } = await copySummaryText('Break-Even ROAS & Net Margin Summary', lines);
    showToast(ok ? 'Summary copied to clipboard!' : 'Could not copy automatically—use Print/CSV instead.');
  });

  document.getElementById('btn-csv')?.addEventListener('click', () => {
    if (!lastResult || !lastResult.valid) return;
    const b = lastResult.breakdown;
    const rows = [
      ['Gross Selling Price', lastResult.grossRevenue.toFixed(2), '100.00%'],
      ['Refund Deduction', (-lastResult.refundDeduction).toFixed(2), `${((-lastResult.refundDeduction / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Return-Adjusted Net Revenue', lastResult.netRevenue.toFixed(2), `${((lastResult.netRevenue / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Effective Landed COGS', (-b.effectiveCogs).toFixed(2), `${((-b.effectiveCogs / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Outbound Shipping', (-b.outboundShipping).toFixed(2), `${((-b.outboundShipping / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Return Shipping & Handling', (-b.returnHandlingCost).toFixed(2), `${((-b.returnHandlingCost / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Channel Fee', (-b.channelFee).toFixed(2), `${((-b.channelFee / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Creator / Affiliate Commission', (-(b.affiliateFee || 0)).toFixed(2), `${((-(b.affiliateFee || 0) / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Payment Processing Fee', (-b.paymentFee).toFixed(2), `${((-b.paymentFee / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Other Variable Cost', (-b.otherVariableCost).toFixed(2), `${((-b.otherVariableCost / lastResult.grossRevenue) * 100).toFixed(2)}%`],
      ['Contribution Margin (Break-Even CPA)', lastResult.contributionMargin.toFixed(2), `${lastResult.contributionMarginPctOfGross.toFixed(2)}%`],
      ['Break-Even ROAS', lastResult.breakEvenRoas !== null ? `${lastResult.breakEvenRoas.toFixed(2)}x` : 'N/A', ''],
      ['Net Profit at Current ROAS', lastResult.netProfitPerOrder !== null ? lastResult.netProfitPerOrder.toFixed(2) : '', lastResult.netMarginPctOfNet !== null ? `${lastResult.netMarginPctOfNet.toFixed(2)}% of Net` : ''],
    ];
    downloadCsv('break-even-roas-breakdown.csv', ['Line Item', `Amount (${currencyCode})`, '% of Gross Price'], rows);
    showToast('CSV breakdown downloaded.');
  });

  document.getElementById('btn-print')?.addEventListener('click', () => triggerPrintPdf());

  syncFormFromState();
  recalculate();
});
