/**
 * Import Landed Cost Calculator — DOM Controller (US2).
 * Supports FOB (default) vs CIF customs valuation, manual supplier FX conversion,
 * and private one-click handoff of Landed Cost to downstream calculators.
 */

import {
  DEFAULT_LANDED_COST_SCENARIO,
  SOURCING_PRESETS,
  calculateLandedCost,
  formatCurrency,
  formatForeignCurrency,
  formatPercent,
  formatMultiple,
  formatNumber,
} from '../engine/index.js';
import {
  loadToolState,
  saveToolState,
  clearToolState,
  sendLandedCostHandoff,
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

const TOOL_KEY = 'landed';
const LINE_COLORS = {
  factory: '#0f172a',
  origin: '#475569',
  freight: '#0369a1',
  insurance: '#0ea5e9',
  duties: '#d97706',
  brokerage: '#7c3aed',
  receiving: '#0f766e',
};

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('landed-form');
  if (!form) return;

  let currencyCode = 'USD';
  let state = loadToolState(TOOL_KEY, DEFAULT_LANDED_COST_SCENARIO);
  let lastResult = null;

  const chrome = initSiteChrome({
    onCurrencyChange: (newCode) => {
      currencyCode = newCode;
      state.reportingCurrency = newCode;
      updateFxUI();
      saveToolState(TOOL_KEY, state);
      recalculate();
    },
  });
  currencyCode = chrome.getCurrency();
  state.reportingCurrency = currencyCode;
  initMonetization('landed');

  function syncFormFromState() {
    const numFields = [
      'orderQuantity',
      'factoryUnitCost',
      'originInspectionFees',
      'exchangeRate',
      'internationalFreight',
      'cargoInsurance',
      'customsDutyRatePct',
      'customsBrokeragePortFees',
      'domestic3plReceivingFees',
      'defectShrinkagePct',
      'targetSellingPrice',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = state[f] ?? '';
    }
    const supCur = form.querySelector('[name="supplierCurrency"]');
    if (supCur) supCur.value = state.supplierCurrency || 'CNY';

    const fxCheck = form.querySelector('[name="useSupplierFx"]');
    if (fxCheck) fxCheck.checked = Boolean(state.useSupplierFx);

    const advCheck = form.querySelector('[name="advancedEnabled"]');
    if (advCheck) advCheck.checked = Boolean(state.advancedEnabled);
    const advBody = document.getElementById('advanced-body');
    if (advBody) advBody.hidden = !state.advancedEnabled;

    const dutySelect = form.querySelector('[name="dutyBase"]');
    if (dutySelect) dutySelect.value = state.dutyBase || 'FOB';

    updateFreightModeUI();
    updateFxUI();
  }

  function updateFreightModeUI() {
    const mode = state.freightMode || 'ocean';
    document.querySelectorAll('[data-freight-mode]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.freightMode === mode);
      btn.setAttribute('aria-pressed', String(btn.dataset.freightMode === mode));
    });
  }

  function updateFxUI() {
    const enabled = Boolean(state.useSupplierFx);
    const fxBody = document.getElementById('fx-panel-body');
    if (fxBody) fxBody.hidden = !enabled;

    const supCode = (state.supplierCurrency || 'CNY').toUpperCase();
    document.querySelectorAll('[data-factory-currency]').forEach((el) => {
      el.textContent = enabled ? supCode : '';
      if (!enabled) {
        el.setAttribute('data-currency-symbol', '');
      } else {
        el.removeAttribute('data-currency-symbol');
      }
    });
    if (!enabled) {
      chrome.setCurrency(currencyCode);
    }

    const rateLabel = document.getElementById('fx-rate-label');
    if (rateLabel) {
      rateLabel.textContent = `Manual Exchange Rate (1 ${currencyCode} = ? ${supCode})`;
    }
  }

  function readStateFromForm() {
    const numFields = [
      'orderQuantity',
      'factoryUnitCost',
      'originInspectionFees',
      'exchangeRate',
      'internationalFreight',
      'cargoInsurance',
      'customsDutyRatePct',
      'customsBrokeragePortFees',
      'domestic3plReceivingFees',
      'defectShrinkagePct',
      'targetSellingPrice',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) state[f] = parseNumericInput(el);
    }
    const supCur = form.querySelector('[name="supplierCurrency"]');
    if (supCur) state.supplierCurrency = (supCur.value || 'CNY').trim().toUpperCase().slice(0, 5);
    const fxCheck = form.querySelector('[name="useSupplierFx"]');
    if (fxCheck) state.useSupplierFx = fxCheck.checked;
    const advCheck = form.querySelector('[name="advancedEnabled"]');
    if (advCheck) state.advancedEnabled = advCheck.checked;
    const dutySelect = form.querySelector('[name="dutyBase"]');
    if (dutySelect) state.dutyBase = dutySelect.value;
    state.reportingCurrency = currencyCode;
  }

  function recalculate() {
    const res = calculateLandedCost(state);
    lastResult = res;

    renderWarnings(document.getElementById('landed-alerts'), res.warnings);
    highlightFieldErrors(form, res.warnings);

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    // Update live FX helper note
    const fxPreview = document.getElementById('fx-live-preview');
    if (fxPreview) {
      if (state.useSupplierFx && Number.isFinite(state.exchangeRate) && state.exchangeRate > 0 && res.valid) {
        const inv = 1 / state.exchangeRate;
        const supCode = (state.supplierCurrency || 'CNY').toUpperCase();
        fxPreview.textContent = `1 ${supCode} = ${formatCurrency(inv, currencyCode, { decimals: 4 })} · Factory + Origin: ${formatForeignCurrency(res.factorySubtotalSupplier + res.originFeesSupplier, supCode)} → ${formatCurrency(res.fobValue, currencyCode)}`;
      } else {
        fxPreview.textContent = 'Enter a positive manual exchange rate (zero external API calls).';
      }
    }

    const handoffButtons = document.querySelectorAll('[data-handoff-target]');
    handoffButtons.forEach((btn) => {
      btn.disabled = !res.valid;
    });

    if (!res.valid) {
      [
        'kpi-landed-unit',
        'kpi-landed-sub',
        'kpi-total-shipment',
        'kpi-sellable-sub',
        'kpi-multiplier',
        'kpi-duty-sub',
        'kpi-gross-margin',
        'kpi-gross-sub',
      ].forEach((id) => setText(id, '—'));
      document.getElementById('landed-chart').innerHTML = '';
      document.getElementById('landed-breakdown-body').innerHTML = '';
      const stressBody = document.getElementById('tariff-stress-body');
      if (stressBody) stressBody.innerHTML = '';
      return;
    }

    setText('kpi-landed-unit', formatCurrency(res.landedCostPerSellableUnit, currencyCode));
    setText(
      'kpi-landed-sub',
      res.defectCostImpactPerUnit > 0.001
        ? `Includes +${formatCurrency(res.defectCostImpactPerUnit, currencyCode)}/unit defect buffer`
        : '0% shrinkage/defect adjustment'
    );
    setText('kpi-total-shipment', formatCurrency(res.totalShipmentCost, currencyCode));
    setText(
      'kpi-sellable-sub',
      `${formatNumber(res.sellableUnits, 0)} sellable of ${formatNumber(state.orderQuantity, 0)} ordered`
    );
    setText(
      'kpi-multiplier',
      res.landedCostMultiplier !== null ? formatMultiple(res.landedCostMultiplier, 2, 'x') : '—'
    );
    setText(
      'kpi-duty-sub',
      `Duty (${res.effectiveDutyBase} base): ${formatCurrency(res.customsDutyTotal, currencyCode)}`
    );

    const gmCard = document.getElementById('kpi-gm-card');
    if (res.grossMarginPreviewPct !== null) {
      setText('kpi-gross-margin', formatPercent(res.grossMarginPreviewPct, 2));
      setText(
        'kpi-gross-sub',
        `${formatCurrency(res.grossProfitPreview, currencyCode)}/unit gross before channel & ads`
      );
      if (gmCard) {
        gmCard.className = `kpi-card ${res.grossProfitPreview > 0 ? 'kpi-positive' : 'kpi-danger'}`;
      }
    } else {
      setText('kpi-gross-margin', '—');
      setText('kpi-gross-sub', 'Enter target retail price');
      if (gmCard) gmCard.className = 'kpi-card';
    }

    // High-End Interactive Visuals: 1) Gross Margin Health Gauge + 2) Per-Unit Landed Cost Waterfall
    const chartEl = document.getElementById('landed-chart');
    let gaugeHtml = '';

    if (res.grossMarginPreviewPct !== null) {
      const gm = res.grossMarginPreviewPct;
      const ratio = Math.max(0, Math.min(1, gm / 100));
      const status = gm < 40 ? 'danger' : gm < 65 ? 'warn' : 'safe';
      const statusPillText =
        status === 'danger' ? 'Tight Gross Margin' : status === 'warn' ? 'Moderate Margin' : 'Strong DTC Margin';
      gaugeHtml = renderRadialGaugeHtml({
        title: 'Pre-Marketing Gross Margin Health',
        ratio,
        zones: [
          { from: 0, to: 0.4, color: '#dc2626' },
          { from: 0.4, to: 0.65, color: '#d97706' },
          { from: 0.65, to: 1.0, color: '#059669' },
        ],
        centerValue: formatPercent(gm, 1),
        centerSub: `Multiplier: ${res.landedCostMultiplier !== null ? formatMultiple(res.landedCostMultiplier, 2, 'x') : '—'}`,
        minLabel: '0%',
        maxLabel: '100%',
        status,
        statusPillText,
        headline: `${formatCurrency(res.grossProfitPreview, currencyCode)} gross profit before ads & channel fees`,
        description: `Healthy paid-ad e-commerce brands generally target 65%+ gross margin before fulfillment, payment fees, and ad CPA. Customs basis: ${res.effectiveDutyBase}.`,
      });
    } else {
      const mult = res.landedCostMultiplier ?? 1;
      const ratio = Math.max(0, Math.min(1, (mult - 1) / 1.5));
      const status = mult > 1.8 ? 'danger' : mult > 1.45 ? 'warn' : 'safe';
      gaugeHtml = renderRadialGaugeHtml({
        title: 'Landed Cost Expansion Multiplier',
        ratio,
        zones: [
          { from: 0, to: 0.3, color: '#059669' },
          { from: 0.3, to: 0.55, color: '#d97706' },
          { from: 0.55, to: 1.0, color: '#dc2626' },
        ],
        centerValue: formatMultiple(mult, 2, 'x'),
        centerSub: `Customs: ${res.effectiveDutyBase}`,
        minLabel: '1.0x',
        maxLabel: '2.5x+',
        status,
        statusPillText: status === 'safe' ? 'Lean Logistics' : status === 'warn' ? 'Typical Import' : 'Heavy Freight/Tariff',
        headline: `True landed cost is ${formatMultiple(mult, 2, 'x')} factory unit price`,
        description: 'Enter a Target Retail Price above to preview pre-marketing gross margin headroom.',
      });
    }

    const byKey = Object.fromEntries(res.lineItems.map((i) => [i.key, i]));
    const wfSteps = [
      {
        label: 'Factory Product Cost / Sellable Unit',
        shortLabel: 'Factory',
        value: byKey.factory.perSellableUnit,
        kind: 'total',
        color: '#334155',
        tooltipRows: [
          ['Shipment Total', formatCurrency(byKey.factory.total, currencyCode)],
          ['Per Sellable Unit', formatCurrency(byKey.factory.perSellableUnit, currencyCode)],
          ['Share', formatPercent(byKey.factory.sharePct, 1)],
        ],
      },
      ...(byKey.origin.total > 0
        ? [
            {
              label: 'Origin, Inspection & Tooling',
              shortLabel: 'Origin',
              value: byKey.origin.perSellableUnit,
              kind: 'add',
              color: '#64748b',
              tooltipRows: [
                ['Shipment Total', formatCurrency(byKey.origin.total, currencyCode)],
                ['Per Sellable Unit', formatCurrency(byKey.origin.perSellableUnit, currencyCode)],
                ['Share', formatPercent(byKey.origin.sharePct, 1)],
              ],
            },
          ]
        : []),
      {
        label: `${byKey.freight.label} + Insurance`,
        shortLabel: 'Freight',
        value: byKey.freight.perSellableUnit + byKey.insurance.perSellableUnit,
        kind: 'add',
        color: '#0284c7',
        tooltipRows: [
          ['Freight Total', formatCurrency(byKey.freight.total, currencyCode)],
          ['Insurance Total', formatCurrency(byKey.insurance.total, currencyCode)],
          ['Combined / Unit', formatCurrency(byKey.freight.perSellableUnit + byKey.insurance.perSellableUnit, currencyCode)],
        ],
      },
      {
        label: `Customs Duties (${res.effectiveDutyBase} Base)`,
        shortLabel: 'Duties',
        value: byKey.duties.perSellableUnit,
        kind: 'add',
        color: '#d97706',
        tooltipRows: [
          ['Customs Valuation', formatCurrency(res.customsValuationBase, currencyCode)],
          ['Total Duty', formatCurrency(byKey.duties.total, currencyCode)],
          ['Per Sellable Unit', formatCurrency(byKey.duties.perSellableUnit, currencyCode)],
        ],
      },
      {
        label: 'Brokerage, Port & 3PL Receiving',
        shortLabel: 'Port/3PL',
        value: byKey.brokerage.perSellableUnit + byKey.receiving.perSellableUnit,
        kind: 'add',
        color: '#7c3aed',
        tooltipRows: [
          ['Brokerage & Port', formatCurrency(byKey.brokerage.total, currencyCode)],
          ['Domestic & 3PL', formatCurrency(byKey.receiving.total, currencyCode)],
          ['Combined / Unit', formatCurrency(byKey.brokerage.perSellableUnit + byKey.receiving.perSellableUnit, currencyCode)],
        ],
      },
      {
        label: 'True Landed Cost / Sellable Unit',
        shortLabel: 'Landed',
        value: res.landedCostPerSellableUnit,
        kind: 'total',
        color: '#4f46e5',
        tooltipRows: [
          ['Total Shipment', formatCurrency(res.totalShipmentCost, currencyCode)],
          ['Sellable Units', formatNumber(res.sellableUnits, 0)],
          ['Defect Cost Impact', `+${formatCurrency(res.defectCostImpactPerUnit, currencyCode)}/unit`],
        ],
      },
    ];

    const waterfallHtml = renderWaterfallChartHtml({
      title: 'Per-Sellable-Unit Landed Cost Buildup Waterfall',
      steps: wfSteps,
      currencyCode,
    });

    chartEl.innerHTML = `<div class="visual-grid">${gaugeHtml}${waterfallHtml}</div>`;
    bindChartTooltips(chartEl);

    // Itemized breakdown table
    const rowsHtml = res.lineItems
      .map(
        (item) => `
      <tr>
        <td>${item.label}</td>
        <td class="num">${formatCurrency(item.total, currencyCode)}</td>
        <td class="num">${formatCurrency(item.perSellableUnit, currencyCode)}</td>
        <td class="num">${formatPercent(item.sharePct, 1)}</td>
      </tr>`
      )
      .join('');

    const totalRow = `
      <tr class="row-total">
        <td>Total Landed Shipment (${formatNumber(res.sellableUnits, 0)} sellable units)</td>
        <td class="num">${formatCurrency(res.totalShipmentCost, currencyCode)}</td>
        <td class="num">${formatCurrency(res.landedCostPerSellableUnit, currencyCode)}</td>
        <td class="num">100.0%</td>
      </tr>`;

    document.getElementById('landed-breakdown-body').innerHTML = rowsHtml + totalRow;

    // Tariff Shock Stress-Test Matrix
    const stressBody = document.getElementById('tariff-stress-body');
    if (stressBody && Array.isArray(res.tariffStressRows)) {
      stressBody.innerHTML = res.tariffStressRows
        .map((row) => {
          const rowCls = row.isCurrent
            ? 'row-breakeven'
            : row.status === 'loss' || row.status === 'danger'
              ? 'row-loss'
              : row.status === 'safe'
                ? 'row-profit'
                : '';
          const tag = row.isCurrent ? ' <span class="badge badge-even">Current</span>' : '';
          const gmText =
            row.grossMarginPct !== null
              ? formatPercent(row.grossMarginPct, 1)
              : '—';
          let priceText = '—';
          if (row.priceToKeepDollarProfit !== null) {
            const diff = row.deltaVsCurrentPerUnit;
            const diffNote =
              Math.abs(diff) < 0.005
                ? ' (Baseline)'
                : ` (${formatCurrency(diff, currencyCode, { showPlus: true })})`;
            priceText = `<strong>${formatCurrency(row.priceToKeepDollarProfit, currencyCode)}</strong><span class="cell-sub">${diffNote}</span>`;
          } else if (state.targetSellingPrice > 0) {
            priceText = '<span class="badge badge-loss">Raise Price</span>';
          }
          return `
            <tr class="${rowCls}">
              <td><strong>${formatPercent(row.tariffRatePct, row.tariffRatePct % 1 === 0 ? 0 : 1)}</strong>${tag}</td>
              <td class="num">${formatCurrency(row.dutyPerUnit, currencyCode)}</td>
              <td class="num"><strong>${formatCurrency(row.landedPerUnit, currencyCode)}</strong></td>
              <td class="num">${gmText}</td>
              <td class="num">${priceText}</td>
            </tr>`;
        })
        .join('');
    }
  }

  // Event bindings
  form.addEventListener('input', () => {
    readStateFromForm();
    updateFxUI();
    saveToolState(TOOL_KEY, state);
    recalculate();
  });

  form.addEventListener('change', (e) => {
    readStateFromForm();
    if (e.target.name === 'advancedEnabled') {
      const advBody = document.getElementById('advanced-body');
      if (advBody) advBody.hidden = !state.advancedEnabled;
    }
    updateFxUI();
    saveToolState(TOOL_KEY, state);
    recalculate();
  });

  document.querySelectorAll('[data-freight-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.freightMode = btn.dataset.freightMode;
      updateFreightModeUI();
      saveToolState(TOOL_KEY, state);
      recalculate();
    });
  });

  // Quick real-world sourcing presets (China 25% / China 145% Tariff Shock / Vietnam 10%)
  document.querySelectorAll('[data-sourcing-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = SOURCING_PRESETS[btn.dataset.sourcingPreset];
      if (!preset) return;
      state = {
        ...state,
        useSupplierFx: false,
        orderQuantity: preset.orderQuantity,
        factoryUnitCost: preset.factoryUnitCost,
        originInspectionFees: preset.originInspectionFees,
        freightMode: preset.freightMode,
        internationalFreight: preset.internationalFreight,
        cargoInsurance: preset.cargoInsurance,
        customsDutyRatePct: preset.customsDutyRatePct,
        customsBrokeragePortFees: preset.customsBrokeragePortFees,
        domestic3plReceivingFees: preset.domestic3plReceivingFees,
        defectShrinkagePct: preset.defectShrinkagePct,
        targetSellingPrice: preset.targetSellingPrice,
      };
      syncFormFromState();
      saveToolState(TOOL_KEY, state);
      recalculate();
      showToast(`Loaded "${preset.label}" scenario.`);
    });
  });

  // Copy Tariff Stress-Test table cleanly for Slack/WhatsApp/X
  document.getElementById('btn-copy-tariff')?.addEventListener('click', async () => {
    if (!lastResult || !lastResult.valid || !lastResult.tariffStressRows) return;
    const lines = [
      `Factory Unit Cost: ${formatCurrency(lastResult.factoryUnitCostReporting, currencyCode)} | Qty: ${formatNumber(state.orderQuantity, 0)} (${lastResult.effectiveDutyBase} basis)`,
      ...(state.targetSellingPrice > 0
        ? [`Current Retail Price: ${formatCurrency(state.targetSellingPrice, currencyCode)}`]
        : []),
      '',
      ...lastResult.tariffStressRows.map((r) => {
        const tag = r.isCurrent ? ' [Current]' : '';
        const gm = r.grossMarginPct !== null ? ` | GM: ${formatPercent(r.grossMarginPct, 1)}` : '';
        const rec =
          r.priceToKeepDollarProfit !== null
            ? ` | Hold $ Profit Price: ${formatCurrency(r.priceToKeepDollarProfit, currencyCode)}`
            : '';
        return `• ${formatPercent(r.tariffRatePct, 0)} Duty${tag}: Landed ${formatCurrency(r.landedPerUnit, currencyCode)}/unit${gm}${rec}`;
      }),
    ];
    const { ok } = await copySummaryText('Tariff Shock Stress-Test (Landed Cost)', lines);
    showToast(ok ? 'Tariff Stress-Test table copied!' : 'Could not copy automatically.');
  });

  // One-click private cross-tool handoffs (FR-020)
  document.querySelectorAll('[data-handoff-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!lastResult || !lastResult.valid) return;
      sendLandedCostHandoff(btn.dataset.handoffTarget, lastResult.landedCostPerSellableUnit, currencyCode);
    });
  });

  // Reset
  document.getElementById('btn-reset')?.addEventListener('click', () => {
    clearToolState(TOOL_KEY);
    state = { ...DEFAULT_LANDED_COST_SCENARIO, reportingCurrency: currencyCode };
    syncFormFromState();
    recalculate();
    showToast('Reset to default shipment example and cleared locally saved inputs.');
  });

  // Free Exports
  document.getElementById('btn-copy')?.addEventListener('click', async () => {
    if (!lastResult || !lastResult.valid) return;
    const lines = [
      `Order Quantity: ${formatNumber(state.orderQuantity, 0)} units (${formatNumber(lastResult.sellableUnits, 0)} sellable after ${formatPercent(state.defectShrinkagePct, 1)} defects)`,
      `Customs Duty Base: ${lastResult.effectiveDutyBase} (${formatCurrency(lastResult.customsValuationBase, currencyCode)}) @ ${formatPercent(state.customsDutyRatePct, 2)} = ${formatCurrency(lastResult.customsDutyTotal, currencyCode)}`,
      `Total Shipment Cost: ${formatCurrency(lastResult.totalShipmentCost, currencyCode)}`,
      `True Landed Cost per Sellable Unit: ${formatCurrency(lastResult.landedCostPerSellableUnit, currencyCode)} (${formatMultiple(lastResult.landedCostMultiplier, 2, 'x')} factory cost)`,
      ...(lastResult.grossMarginPreviewPct !== null
        ? [`Gross Margin @ ${formatCurrency(state.targetSellingPrice, currencyCode)}: ${formatCurrency(lastResult.grossProfitPreview, currencyCode)} (${formatPercent(lastResult.grossMarginPreviewPct, 2)})`]
        : []),
    ];
    const { ok } = await copySummaryText('Import Landed Cost Summary', lines);
    showToast(ok ? 'Summary copied to clipboard!' : 'Could not copy automatically—use Print/CSV instead.');
  });

  document.getElementById('btn-csv')?.addEventListener('click', () => {
    if (!lastResult || !lastResult.valid) return;
    const rows = [
      ...lastResult.lineItems.map((i) => [
        i.label,
        i.total.toFixed(2),
        i.perSellableUnit.toFixed(2),
        `${i.sharePct.toFixed(2)}%`,
      ]),
      [
        'TOTAL LANDED COST',
        lastResult.totalShipmentCost.toFixed(2),
        lastResult.landedCostPerSellableUnit.toFixed(2),
        '100.00%',
      ],
    ];
    downloadCsv(
      'import-landed-cost-breakdown.csv',
      ['Cost Category', `Shipment Total (${currencyCode})`, `Per Sellable Unit (${currencyCode})`, 'Share of Total'],
      rows
    );
    showToast('CSV breakdown downloaded.');
  });

  document.getElementById('btn-print')?.addEventListener('click', () => triggerPrintPdf());

  syncFormFromState();
  recalculate();
});
