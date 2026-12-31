/**
 * Inventory Cashflow & Cash Conversion Cycle (CCC) Simulator — DOM Controller (US3).
 * Delegates 100% of simulation math to engine/cashflowCcc.js.
 */

import {
  DEFAULT_CASHFLOW_SCENARIO,
  simulateCashflowCcc,
  formatCurrency,
  formatNumber,
} from '../engine/index.js';
import {
  loadToolState,
  saveToolState,
  clearToolState,
  consumeLandedCostHandoff,
} from '../ui/storage.js';
import { copySummaryText, downloadCsv, triggerPrintPdf } from '../ui/export.js';
import {
  renderCashflowChartHtml,
  renderCccStripHtml,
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

const TOOL_KEY = 'cashflow';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('cashflow-form');
  if (!form) return;

  let currencyCode = 'USD';
  let state = loadToolState(TOOL_KEY, DEFAULT_CASHFLOW_SCENARIO);
  let lastResult = null;

  const chrome = initSiteChrome({
    onCurrencyChange: (newCode) => {
      currencyCode = newCode;
      recalculate();
    },
  });
  currencyCode = chrome.getCurrency();
  initMonetization('cashflow');

  const handoff = consumeLandedCostHandoff('cashflow');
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
      'monthlyUnitSales',
      'monthlyGrowthRatePct',
      'landedUnitCost',
      'sellingPrice',
      'variableSellingCostPerUnit',
      'supplierDepositPct',
      'supplierCreditDays',
      'leadTimeDays',
      'inventoryHoldingDays',
      'payoutDelayDays',
      'safetyStockDays',
      'monthlyFixedOverhead',
      'startingCash',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) el.value = state[f] ?? '';
    }
    const timingSel = form.querySelector('[name="supplierBalanceTiming"]');
    if (timingSel) timingSel.value = state.supplierBalanceTiming || 'at_shipment';
    updateBalanceTimingUI();
  }

  function updateBalanceTimingUI() {
    const creditWrap = document.getElementById('credit-days-wrap');
    if (creditWrap) {
      creditWrap.hidden = state.supplierBalanceTiming !== 'net_terms';
    }
  }

  function readStateFromForm() {
    const numFields = [
      'monthlyUnitSales',
      'monthlyGrowthRatePct',
      'landedUnitCost',
      'sellingPrice',
      'variableSellingCostPerUnit',
      'supplierDepositPct',
      'supplierCreditDays',
      'leadTimeDays',
      'inventoryHoldingDays',
      'payoutDelayDays',
      'safetyStockDays',
      'monthlyFixedOverhead',
      'startingCash',
    ];
    for (const f of numFields) {
      const el = form.querySelector(`[name="${f}"]`);
      if (el) state[f] = parseNumericInput(el);
    }
    const timingSel = form.querySelector('[name="supplierBalanceTiming"]');
    if (timingSel) state.supplierBalanceTiming = timingSel.value;
    updateBalanceTimingUI();
  }

  function recalculate() {
    const res = simulateCashflowCcc({ ...state, reportingCurrency: currencyCode });
    lastResult = res;

    renderWarnings(document.getElementById('cashflow-alerts'), res.warnings);
    highlightFieldErrors(form, res.warnings);

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    const bufferCard = document.getElementById('kpi-buffer-card');
    const cccCard = document.getElementById('kpi-ccc-card');

    if (!res.valid) {
      [
        'kpi-ccc',
        'kpi-ccc-sub',
        'kpi-rop',
        'kpi-rop-sub',
        'kpi-trough',
        'kpi-trough-sub',
        'kpi-buffer',
        'kpi-buffer-sub',
      ].forEach((id) => setText(id, '—'));
      document.getElementById('cashflow-chart').innerHTML = '';
      document.getElementById('cashflow-table-body').innerHTML = '';
      return;
    }

    setText('kpi-ccc', `${formatNumber(res.cccDays, 1)} days`);
    setText(
      'kpi-ccc-sub',
      `DIO ${formatNumber(res.dioDays, 0)}d + DSO ${formatNumber(res.dsoDays, 0)}d − DPO ${formatNumber(res.effectiveDpoDays, 1)}d`
    );
    if (cccCard) {
      cccCard.className = `kpi-card ${res.cccDays < 0 ? 'kpi-positive' : 'kpi-highlight'}`;
    }

    setText('kpi-rop', `${formatNumber(res.reorderPointUnits, 0)} units`);
    setText(
      'kpi-rop-sub',
      `Includes ${formatNumber(res.safetyStockUnits, 0)} safety stock (${formatNumber(res.dailyDemandMonth1, 1)}/day)`
    );

    setText('kpi-trough', formatCurrency(res.lowestCashBalance, currencyCode));
    setText(
      'kpi-trough-sub',
      res.lowestCashMonth === 0
        ? `Lowest at Starting Cash · M12 End: ${formatCurrency(res.endingCashMonth12, currencyCode)}`
        : `Trough in Month ${res.lowestCashMonth} · M12 End: ${formatCurrency(res.endingCashMonth12, currencyCode)}`
    );

    if (res.cashCrunchDetected) {
      setText('kpi-buffer', formatCurrency(res.workingCapitalBufferNeeded, currencyCode));
      setText('kpi-buffer-sub', `Extra capital required to survive Month ${res.lowestCashMonth}`);
      if (bufferCard) bufferCard.className = 'kpi-card kpi-danger';
    } else {
      setText('kpi-buffer', formatCurrency(0, currencyCode));
      setText(
        'kpi-buffer-sub',
        `Funded! Peak drawdown: ${formatCurrency(res.peakCashRequirement, currencyCode)}`
      );
      if (bufferCard) bufferCard.className = 'kpi-card kpi-positive';
    }

    // CCC Bridge Strip + Interactive 12-Month Hover Cash Runway Chart
    const chartEl = document.getElementById('cashflow-chart');
    const cccStrip = renderCccStripHtml({
      dio: res.dioDays,
      dso: res.dsoDays,
      dpo: res.effectiveDpoDays,
      ccc: res.cccDays,
    });
    const runwaySvg = renderCashflowChartHtml(
      res.months,
      state.startingCash,
      res.lowestCashMonth,
      currencyCode
    );
    chartEl.innerHTML = `<div class="visual-grid">${cccStrip}${runwaySvg}</div>`;
    bindChartTooltips(chartEl);

    // 12-month table
    document.getElementById('cashflow-table-body').innerHTML = res.months
      .map((m) => {
        const isNeg = m.endingCash < -1e-6;
        const isTrough = m.month === res.lowestCashMonth && m.endingCash < state.startingCash;
        const rowCls = isNeg ? 'row-loss' : isTrough ? 'row-breakeven' : '';
        return `
          <tr class="${rowCls}">
            <td>Month ${m.month}${isTrough ? ' *' : ''}</td>
            <td class="num">${formatNumber(m.unitsSold, 0)}</td>
            <td class="num">${formatCurrency(m.cashInflows, currencyCode, { decimals: 0 })}</td>
            <td class="num">${formatCurrency(m.inventoryOutflows, currencyCode, { decimals: 0 })}</td>
            <td class="num">${formatCurrency(m.fixedOverhead, currencyCode, { decimals: 0 })}</td>
            <td class="num">${formatCurrency(m.netCashFlow, currencyCode, { decimals: 0, showPlus: true })}</td>
            <td class="num"><strong>${formatCurrency(m.endingCash, currencyCode, { decimals: 0 })}</strong></td>
            <td class="num">${formatNumber(m.endingInventoryUnits, 0)}</td>
          </tr>`;
      })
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

  document.getElementById('btn-reset')?.addEventListener('click', () => {
    clearToolState(TOOL_KEY);
    state = { ...DEFAULT_CASHFLOW_SCENARIO };
    syncFormFromState();
    recalculate();
    document.getElementById('handoff-banner')?.setAttribute('hidden', '');
    showToast('Reset to default scaling scenario and cleared locally saved inputs.');
  });

  document.getElementById('btn-copy')?.addEventListener('click', async () => {
    if (!lastResult || !lastResult.valid) return;
    const lines = [
      `Cash Conversion Cycle (CCC): ${formatNumber(lastResult.cccDays, 1)} days (DIO ${lastResult.dioDays}d + DSO ${lastResult.dsoDays}d − DPO ${formatNumber(lastResult.effectiveDpoDays, 1)}d)`,
      `Reorder Point: ${formatNumber(lastResult.reorderPointUnits, 0)} units (Safety Stock: ${formatNumber(lastResult.safetyStockUnits, 0)} units)`,
      `Starting Cash: ${formatCurrency(state.startingCash, currencyCode)} | Month 12 Ending Cash: ${formatCurrency(lastResult.endingCashMonth12, currencyCode)}`,
      `Lowest Cash Trough: ${formatCurrency(lastResult.lowestCashBalance, currencyCode)} (Month ${lastResult.lowestCashMonth})`,
      `Additional Working Capital Buffer Needed: ${formatCurrency(lastResult.workingCapitalBufferNeeded, currencyCode)}`,
    ];
    const { ok } = await copySummaryText('Inventory Cashflow & CCC Simulation Summary', lines);
    showToast(ok ? 'Summary copied to clipboard!' : 'Could not copy automatically—use Print/CSV instead.');
  });

  document.getElementById('btn-csv')?.addEventListener('click', () => {
    if (!lastResult || !lastResult.valid) return;
    const rows = lastResult.months.map((m) => [
      `Month ${m.month}`,
      m.unitsSold,
      m.grossRevenue.toFixed(2),
      m.cashInflows.toFixed(2),
      m.inventoryOutflows.toFixed(2),
      m.fixedOverhead.toFixed(2),
      m.netCashFlow.toFixed(2),
      m.endingCash.toFixed(2),
      m.endingInventoryUnits,
    ]);
    downloadCsv(
      'inventory-cashflow-ccc-12month.csv',
      [
        'Month',
        'Units Sold',
        `Gross Revenue (${currencyCode})`,
        `Net Cash Inflows (${currencyCode})`,
        `Inventory PO Outflows (${currencyCode})`,
        `Fixed Overhead (${currencyCode})`,
        `Net Cash Flow (${currencyCode})`,
        `Ending Cash (${currencyCode})`,
        'Ending Inventory Units',
      ],
      rows
    );
    showToast('12-month CSV projection downloaded.');
  });

  document.getElementById('btn-print')?.addEventListener('click', () => triggerPrintPdf());

  syncFormFromState();
  recalculate();
});
