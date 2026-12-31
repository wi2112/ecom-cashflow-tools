/**
 * High-End Interactive SVG Financial Visualization Library (Zero Dependencies).
 *
 * Components:
 * 1. Radial Health Gauge (semi-circle speedometer with semantic zones & animated needle)
 * 2. Profit / Cost Waterfall Bridge Chart (floating step connectors + hover tooltips)
 * 3. Side-by-Side Comparison Bridge (Regular vs. Promo visual comparison + tooltips)
 * 4. Interactive 12-Month Cash Runway Chart (gradient fill, trough halo, crosshair & hover tooltips)
 * 5. CCC Timeline Decomposition Strip (DIO + DSO - DPO)
 */

import { formatCurrency, formatPercent, formatNumber } from '../engine/currency.js';

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startDeg, endDeg) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * 1. Semi-Circle Radial Health Gauge
 * Maps ratio [0..1] across 180deg (-180deg left to 0deg right).
 * zones: array of { from: 0..1, to: 0..1, color: string }
 */
export function renderRadialGaugeHtml({
  title,
  ratio,
  zones,
  centerValue,
  centerSub,
  minLabel,
  maxLabel,
  status = 'safe', // 'safe' | 'warn' | 'danger'
  statusPillText,
  headline,
  description,
}) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  const cx = 110;
  const cy = 104;
  const r = 78;
  const markerAngle = -180 + clamped * 180;
  const marker = polarToCartesian(cx, cy, r, markerAngle);
  const innerTick = polarToCartesian(cx, cy, r - 14, markerAngle);
  const outerTick = polarToCartesian(cx, cy, r + 9, markerAngle);

  const zonePaths = (zones || []).map((z) => {
    const a1 = -180 + Math.max(0, Math.min(1, z.from)) * 180;
    const a2 = -180 + Math.max(0, Math.min(1, z.to)) * 180;
    if (a2 - a1 < 0.5) return '';
    return `<path d="${describeArc(cx, cy, r, a1, a2)}" fill="none" stroke="${z.color}" stroke-width="14" stroke-linecap="butt" opacity="0.88" />`;
  });

  const activeColor =
    status === 'danger' ? '#dc2626' : status === 'warn' ? '#d97706' : '#059669';

  return `
    <div class="chart-panel">
      <div class="chart-panel-head">
        <h3>${esc(title)}</h3>
        <span class="gauge-status-pill gauge-status-${esc(status)}">${esc(statusPillText)}</span>
      </div>
      <div class="gauge-layout">
        <svg class="gauge-svg" viewBox="0 0 220 132" role="img" aria-label="${esc(title)}: ${esc(centerValue)}">
          <title>${esc(title)}</title>
          <path d="${describeArc(cx, cy, r, -180, 0)}" fill="none" stroke="var(--chart-track)" stroke-width="14" stroke-linecap="round" />
          ${zonePaths.join('')}
          <line x1="${innerTick.x.toFixed(1)}" y1="${innerTick.y.toFixed(1)}" x2="${outerTick.x.toFixed(1)}" y2="${outerTick.y.toFixed(1)}" stroke="var(--text-primary)" stroke-width="3" stroke-linecap="round" />
          <circle cx="${marker.x.toFixed(1)}" cy="${marker.y.toFixed(1)}" r="7.5" fill="${activeColor}" stroke="var(--bg-surface)" stroke-width="2.5" />
          <text x="${cx}" y="${cy - 22}" text-anchor="middle" font-size="22" font-weight="800" fill="var(--text-primary)" class="tabular">${esc(centerValue)}</text>
          <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--chart-axis)">${esc(centerSub)}</text>
          <text x="24" y="124" text-anchor="start" font-size="9.5" fill="var(--chart-axis)">${esc(minLabel)}</text>
          <text x="196" y="124" text-anchor="end" font-size="9.5" fill="var(--chart-axis)">${esc(maxLabel)}</text>
        </svg>
        <div class="gauge-meta">
          <p class="gauge-headline">${esc(headline)}</p>
          <p class="gauge-desc">${esc(description)}</p>
        </div>
      </div>
    </div>`;
}

/**
 * 2. Interactive Profit / Landed-Cost Waterfall Bridge SVG
 * steps: Array<{
 *   label: string,
 *   shortLabel: string,
 *   value: number,        // delta for 'step', full height for 'total'
 *   kind: 'total' | 'add' | 'sub',
 *   color: string,
 *   tooltipRows: Array<[string, string]>
 * }>
 */
export function renderWaterfallChartHtml({ title, subtitle = 'Hover or tap any bar for exact figures', steps, currencyCode }) {
  if (!Array.isArray(steps) || steps.length === 0) {
    return `<div class="chart-empty">Enter valid figures to render ${esc(title)}.</div>`;
  }

  // Compute start/end y-values for each bar
  let running = 0;
  const computed = steps.map((s) => {
    if (s.kind === 'total') {
      const start = 0;
      const end = s.value;
      running = s.value;
      return { ...s, start, end };
    }
    const start = running;
    const end = running + s.value;
    running = end;
    return { ...s, start, end };
  });

  const allY = [0, ...computed.flatMap((c) => [c.start, c.end])];
  const minVal = Math.min(...allY);
  const maxVal = Math.max(...allY);
  const span = Math.max(1, maxVal - minVal);
  const padTopVal = span * 0.16;
  const padBotVal = minVal < 0 ? span * 0.14 : 0;
  const yMin = minVal - padBotVal;
  const yMax = maxVal + padTopVal;
  const yRange = Math.max(1, yMax - yMin);

  const width = 640;
  const height = 250;
  const padL = 62;
  const padR = 16;
  const padT = 22;
  const padB = 48;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yAt = (v) => padT + ((yMax - v) / yRange) * plotH;
  const zeroY = yAt(0);

  const slotW = plotW / computed.length;
  const barW = Math.min(54, Math.max(24, slotW * 0.56));

  // Horizontal grid lines (4 ticks)
  const grid = [];
  for (let i = 0; i <= 3; i += 1) {
    const val = yMin + (yRange * i) / 3;
    const y = yAt(val);
    grid.push(`
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" />
      <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--chart-axis)">${esc(formatCurrency(val, currencyCode, { decimals: span > 100 ? 0 : 2 }))}</text>
    `);
  }

  // Connectors + bars
  const connectors = [];
  const bars = computed.map((c, idx) => {
    const cx = padL + slotW * idx + slotW / 2;
    const x = cx - barW / 2;
    const yTop = yAt(Math.max(c.start, c.end));
    const yBot = yAt(Math.min(c.start, c.end));
    const h = Math.max(3, yBot - yTop);

    if (idx < computed.length - 1) {
      const nextCx = padL + slotW * (idx + 1) + slotW / 2;
      const connY = yAt(c.end);
      connectors.push(
        `<line x1="${(x + barW).toFixed(1)}" y1="${connY.toFixed(1)}" x2="${(nextCx - barW / 2).toFixed(1)}" y2="${connY.toFixed(1)}" stroke="var(--chart-zero)" stroke-width="1" stroke-dasharray="3 3" />`
      );
    }

    const displayVal = c.kind === 'total'
      ? formatCurrency(c.value, currencyCode, { decimals: Math.abs(c.value) >= 1000 ? 0 : 2 })
      : formatCurrency(c.value, currencyCode, { showPlus: true, decimals: Math.abs(c.value) >= 1000 ? 0 : 2 });

    const labelY = c.end >= c.start ? Math.max(13, yTop - 6) : Math.min(height - padB - 4, yBot + 12);
    const payload = esc(JSON.stringify({ title: c.label, rows: c.tooltipRows }));

    return `
      <g class="wf-bar-hit" tabindex="0" data-tooltip="${payload}" aria-label="${esc(c.label)}: ${esc(displayVal)}">
        <rect class="wf-bar-shape" x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${c.color}" />
        <text x="${cx.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--text-primary)" class="tabular">${esc(displayVal)}</text>
        <text x="${cx.toFixed(1)}" y="${height - 26}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--chart-axis)">${esc(c.shortLabel)}</text>
      </g>`;
  });

  return `
    <div class="chart-panel" data-interactive-chart>
      <div class="chart-panel-head">
        <h3>${esc(title)}</h3>
        <span class="chart-hint">${esc(subtitle)}</span>
      </div>
      <svg class="waterfall-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
        <title>${esc(title)}</title>
        ${grid.join('')}
        <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${width - padR}" y2="${zeroY.toFixed(1)}" stroke="var(--chart-zero)" stroke-width="1.2" />
        ${connectors.join('')}
        ${bars.join('')}
      </svg>
      <div class="chart-tooltip" role="tooltip"></div>
    </div>`;
}

/**
 * 3. Side-by-Side Promo vs. Baseline Comparison Bar Chart
 */
export function renderComparisonBarsHtml({ title, leftLabel, rightLabel, items, currencyCode }) {
  if (!Array.isArray(items) || items.length === 0) return '';

  const allVals = [0, ...items.flatMap((i) => [i.left, i.right])];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals);
  const span = Math.max(1, maxVal - minVal);
  const yMin = minVal < 0 ? minVal - span * 0.14 : 0;
  const yMax = maxVal + span * 0.18;
  const yRange = Math.max(1, yMax - yMin);

  const width = 620;
  const height = 235;
  const padL = 62;
  const padR = 16;
  const padT = 22;
  const padB = 42;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const yAt = (v) => padT + ((yMax - v) / yRange) * plotH;
  const zeroY = yAt(0);
  const groupW = plotW / items.length;
  const barW = Math.min(34, Math.max(18, groupW * 0.28));

  const grid = [];
  for (let i = 0; i <= 3; i += 1) {
    const val = yMin + (yRange * i) / 3;
    const y = yAt(val);
    grid.push(`
      <line x1="${padL}" y1="${y.toFixed(1)}" x2="${width - padR}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" />
      <text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--chart-axis)">${esc(formatCurrency(val, currencyCode, { decimals: span > 100 ? 0 : 2 }))}</text>
    `);
  }

  const groups = items.map((item, idx) => {
    const cx = padL + groupW * idx + groupW / 2;
    const drawBar = (val, xOffset, color, seriesName) => {
      const top = yAt(Math.max(0, val));
      const bot = yAt(Math.min(0, val));
      const h = Math.max(3, bot - top);
      const valStr = formatCurrency(val, currencyCode);
      const labelY = val >= 0 ? Math.max(12, top - 5) : Math.min(height - padB - 2, bot + 11);
      const payload = esc(
        JSON.stringify({
          title: `${item.label} — ${seriesName}`,
          rows: [
            [leftLabel, formatCurrency(item.left, currencyCode)],
            [rightLabel, formatCurrency(item.right, currencyCode)],
            ['Delta', formatCurrency(item.right - item.left, currencyCode, { showPlus: true })],
          ],
        })
      );
      return `
        <g class="wf-bar-hit" tabindex="0" data-tooltip="${payload}">
          <rect class="wf-bar-shape" x="${(cx + xOffset).toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="4" fill="${color}" />
          <text x="${(cx + xOffset + barW / 2).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--text-primary)" class="tabular">${esc(valStr)}</text>
        </g>`;
    };

    const promoColor = item.isProfit && item.right <= 0 ? '#dc2626' : '#059669';
    return `
      ${drawBar(item.left, -barW - 3, '#4f46e5', leftLabel)}
      ${drawBar(item.right, 3, promoColor, rightLabel)}
      <text x="${cx.toFixed(1)}" y="${height - 16}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--chart-axis)">${esc(item.label)}</text>
    `;
  });

  return `
    <div class="chart-panel" data-interactive-chart>
      <div class="chart-panel-head">
        <h3>${esc(title)}</h3>
        <span class="chart-hint">Hover bars to inspect delta</span>
      </div>
      <svg class="compare-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
        <title>${esc(title)}</title>
        ${grid.join('')}
        <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${width - padR}" y2="${zeroY.toFixed(1)}" stroke="var(--chart-zero)" stroke-width="1.2" />
        ${groups.join('')}
      </svg>
      <div class="chart-legend-inline">
        <span><i class="legend-swatch" style="background:#4f46e5"></i> ${esc(leftLabel)}</span>
        <span><i class="legend-swatch" style="background:#059669"></i> ${esc(rightLabel)} (Profitable)</span>
        <span><i class="legend-swatch" style="background:#dc2626"></i> ${esc(rightLabel)} (Loss)</span>
      </div>
      <div class="chart-tooltip" role="tooltip"></div>
    </div>`;
}

/**
 * 4. Interactive 12-Month Cash Runway & Trough Chart with Crosshair & Hover Tooltips
 */
export function renderCashflowChartHtml(months, startingCash, lowestCashMonth, currencyCode) {
  if (!Array.isArray(months) || months.length === 0) {
    return '<div class="chart-empty">Enter valid simulation parameters to plot your 12-month cash trajectory.</div>';
  }

  const points = [
    {
      label: 'Start',
      short: 'M0',
      value: startingCash,
      month: 0,
      tooltipRows: [['Starting Cash', formatCurrency(startingCash, currencyCode)]],
    },
    ...months.map((m) => ({
      label: `Month ${m.month}`,
      short: `M${m.month}`,
      value: m.endingCash,
      month: m.month,
      tooltipRows: [
        ['Units Sold', formatNumber(m.unitsSold, 0)],
        ['Cash Inflows', formatCurrency(m.cashInflows, currencyCode, { decimals: 0 })],
        ['PO Outflows', `-${formatCurrency(m.inventoryOutflows, currencyCode, { decimals: 0 })}`],
        ['Fixed Overhead', `-${formatCurrency(m.fixedOverhead, currencyCode, { decimals: 0 })}`],
        ['Net Cash Flow', formatCurrency(m.netCashFlow, currencyCode, { decimals: 0, showPlus: true })],
        ['Ending Cash', formatCurrency(m.endingCash, currencyCode, { decimals: 0 })],
        ['Ending Inventory', `${formatNumber(m.endingInventoryUnits, 0)} units`],
      ],
    })),
  ];

  const values = points.map((p) => p.value);
  const rawMin = Math.min(0, ...values);
  const rawMax = Math.max(0, ...values);
  const span = Math.max(100, rawMax - rawMin);
  const pad = span * 0.14;
  const minY = rawMin - pad;
  const maxY = rawMax + pad;
  const rangeY = maxY - minY;

  const width = 680;
  const height = 278;
  const padLeft = 78;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 38;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xAt = (idx) => padLeft + (idx / (points.length - 1)) * plotW;
  const yAt = (val) => padTop + ((maxY - val) / rangeY) * plotH;
  const zeroY = yAt(0);
  const stepW = plotW / (points.length - 1);

  const gridTicks = [];
  for (let i = 0; i <= 4; i += 1) {
    const val = minY + (rangeY * i) / 4;
    const y = yAt(val);
    gridTicks.push(`
      <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="var(--chart-grid)" stroke-width="1" />
      <text x="${padLeft - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--chart-axis)">${esc(formatCurrency(val, currencyCode, { decimals: 0 }))}</text>
    `);
  }

  const negativeZone =
    minY < 0
      ? `<rect x="${padLeft}" y="${zeroY.toFixed(1)}" width="${plotW}" height="${Math.max(0, height - padBottom - zeroY).toFixed(1)}" fill="#dc2626" opacity="0.08" />`
      : '';

  const lineCoords = points.map((p, idx) => `${xAt(idx).toFixed(1)},${yAt(p.value).toFixed(1)}`).join(' ');
  const areaPath =
    `M ${xAt(0).toFixed(1)},${zeroY.toFixed(1)} ` +
    points.map((p, idx) => `L ${xAt(idx).toFixed(1)},${yAt(p.value).toFixed(1)}`).join(' ') +
    ` L ${xAt(points.length - 1).toFixed(1)},${zeroY.toFixed(1)} Z`;

  const interactivePoints = points.map((p, idx) => {
    const cx = xAt(idx);
    const cy = yAt(p.value);
    const isTrough = p.month === lowestCashMonth && p.value < startingCash;
    const isNeg = p.value < 0;
    const fill = isNeg ? '#dc2626' : isTrough ? '#d97706' : '#4f46e5';
    const r = isTrough ? 6 : 4;
    const hitX = Math.max(padLeft, cx - stepW / 2);
    const hitW = idx === 0 || idx === points.length - 1 ? stepW / 2 : stepW;
    const payload = esc(JSON.stringify({ title: p.label, rows: p.tooltipRows }));

    const troughTag = isTrough
      ? `<g>
           <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="11" fill="${fill}" opacity="0.18" />
           <rect x="${Math.min(width - padRight - 86, Math.max(padLeft, cx - 42)).toFixed(1)}" y="${Math.max(4, cy - 28).toFixed(1)}" width="84" height="18" rx="9" fill="${fill}" />
           <text x="${(Math.min(width - padRight - 86, Math.max(padLeft, cx - 42)) + 42).toFixed(1)}" y="${(Math.max(4, cy - 28) + 12.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">Trough M${p.month}</text>
         </g>`
      : '';

    const xLabel =
      idx === 0 || idx === points.length - 1 || idx % 2 === 0
        ? `<text x="${cx.toFixed(1)}" y="${height - 12}" text-anchor="middle" font-size="10" font-weight="600" fill="var(--chart-axis)">${p.short}</text>`
        : '';

    return `
      ${xLabel}
      <g class="cf-point-group" tabindex="0" data-tooltip="${payload}" aria-label="${esc(p.label)}: Ending cash ${esc(formatCurrency(p.value, currencyCode, { decimals: 0 }))}">
        <line class="cf-crosshair" x1="${cx.toFixed(1)}" y1="${padTop}" x2="${cx.toFixed(1)}" y2="${height - padBottom}" stroke="var(--brand)" stroke-width="1.2" stroke-dasharray="3 3" />
        ${troughTag}
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${fill}" stroke="var(--bg-surface)" stroke-width="2" />
        <rect class="cf-hit-area" x="${hitX.toFixed(1)}" y="${padTop}" width="${hitW.toFixed(1)}" height="${plotH}" fill="transparent" />
      </g>`;
  });

  return `
    <div class="chart-panel" data-interactive-chart>
      <div class="chart-panel-head">
        <h3>12-Month Projected Ending Cash Runway</h3>
        <span class="chart-hint">Hover or tap any month for breakdown</span>
      </div>
      <svg class="cashflow-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="12-month projected cash balance chart">
        <defs>
          <linearGradient id="cf-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#4f46e5" stop-opacity="0.28" />
            <stop offset="100%" stop-color="#4f46e5" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <title>12-Month Projected Cash Balance</title>
        ${negativeZone}
        ${gridTicks.join('')}
        <line x1="${padLeft}" y1="${zeroY.toFixed(1)}" x2="${width - padRight}" y2="${zeroY.toFixed(1)}" stroke="var(--chart-zero)" stroke-width="1.4" stroke-dasharray="5 3" />
        <path d="${areaPath}" fill="url(#cf-area-grad)" />
        <polyline fill="none" stroke="#4f46e5" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" points="${lineCoords}" />
        ${interactivePoints.join('')}
      </svg>
      <div class="chart-legend-inline">
        <span><i class="legend-swatch" style="background:#4f46e5"></i> Ending Cash Balance</span>
        <span><i class="legend-swatch" style="background:#d97706"></i> Cash Trough</span>
        <span><i class="legend-swatch" style="background:#dc2626"></i> Cash Crunch (&lt; $0)</span>
      </div>
      <div class="chart-tooltip" role="tooltip"></div>
    </div>`;
}

/**
 * 5. Visual Cash Conversion Cycle Decomposition Strip (DIO + DSO - DPO)
 */
export function renderCccStripHtml({ dio, dso, dpo, ccc }) {
  return `
    <div class="chart-panel">
      <div class="chart-panel-head">
        <h3>Cash Conversion Cycle Bridge</h3>
        <span class="chart-hint">CCC = DIO + DSO &minus; DPO = <strong>${esc(formatNumber(ccc, 1))} days</strong></span>
      </div>
      <div class="ccc-strip">
        <div class="ccc-pill">
          <div class="ccc-pill-label">+ DIO · Stock</div>
          <div class="ccc-pill-val" style="color:#4f46e5">${esc(formatNumber(dio, 0))}d</div>
          <div class="ccc-pill-sub">Held in inventory</div>
        </div>
        <div class="ccc-pill">
          <div class="ccc-pill-label">+ DSO · Payout</div>
          <div class="ccc-pill-val" style="color:#0ea5e9">${esc(formatNumber(dso, 0))}d</div>
          <div class="ccc-pill-sub">Bank settlement</div>
        </div>
        <div class="ccc-pill">
          <div class="ccc-pill-label">&minus; DPO · Terms</div>
          <div class="ccc-pill-val" style="color:${dpo >= 0 ? '#059669' : '#d97706'}">${esc(formatNumber(dpo, 1, { showPlus: true }))}d</div>
          <div class="ccc-pill-sub">${dpo >= 0 ? 'Supplier credit' : 'Deposit drag'}</div>
        </div>
      </div>
    </div>`;
}

/**
 * Delegated Interactive Tooltip Binder for all `[data-interactive-chart]` panels.
 * Works seamlessly with desktop mouse hover, touch tap, and keyboard focus.
 */
export function bindChartTooltips(rootEl) {
  if (!rootEl) return;
  rootEl.querySelectorAll('[data-interactive-chart]').forEach((panel) => {
    const tooltip = panel.querySelector('.chart-tooltip');
    if (!tooltip) return;

    const showForTarget = (target, clientX, clientY) => {
      const raw = target.getAttribute('data-tooltip');
      if (!raw) return;
      try {
        const data = JSON.parse(raw);
        tooltip.innerHTML = `
          <div class="chart-tooltip-title">${esc(data.title)}</div>
          ${(data.rows || [])
            .map(([k, v]) => `<div class="chart-tooltip-row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`)
            .join('')}
        `;
        tooltip.classList.add('visible');

        const panelRect = panel.getBoundingClientRect();
        const tipW = tooltip.offsetWidth || 190;
        const tipH = tooltip.offsetHeight || 90;

        let left;
        let top;
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          left = clientX - panelRect.left + 12;
          top = clientY - panelRect.top - tipH - 10;
        } else {
          const targetRect = target.getBoundingClientRect();
          left = targetRect.left - panelRect.left + targetRect.width / 2 - tipW / 2;
          top = targetRect.top - panelRect.top - tipH - 8;
        }

        if (left + tipW > panelRect.width - 8) left = panelRect.width - tipW - 8;
        if (left < 8) left = 8;
        if (top < 8) top = 42;
        tooltip.style.left = `${left.toFixed(0)}px`;
        tooltip.style.top = `${top.toFixed(0)}px`;
      } catch {
        // ignore malformed tooltip json
      }
    };

    const hide = () => {
      tooltip.classList.remove('visible');
      panel.querySelectorAll('.cf-point-group.active').forEach((g) => g.classList.remove('active'));
    };

    panel.querySelectorAll('[data-tooltip]').forEach((hit) => {
      hit.addEventListener('pointerenter', (e) => {
        hit.classList.add('active');
        showForTarget(hit, e.clientX, e.clientY);
      });
      hit.addEventListener('pointermove', (e) => {
        showForTarget(hit, e.clientX, e.clientY);
      });
      hit.addEventListener('pointerleave', hide);
      hit.addEventListener('focus', () => {
        hit.classList.add('active');
        showForTarget(hit);
      });
      hit.addEventListener('blur', hide);
      hit.addEventListener('click', (e) => {
        hit.classList.add('active');
        showForTarget(hit, e.clientX, e.clientY);
      });
    });
  });
}

// Legacy helper kept for backward compatibility if referenced
export function renderStackedBarHtml(segments, currencyCode, title = 'Cost Breakdown') {
  const positiveSegments = segments.filter((s) => Number.isFinite(s.value) && s.value > 0);
  const total = positiveSegments.reduce((acc, s) => acc + s.value, 0);
  if (total <= 0) return `<div class="chart-empty">Enter positive figures to visualize ${esc(title)}.</div>`;
  const steps = positiveSegments.map((s) => ({
    label: s.label,
    shortLabel: s.label.split(' ')[0],
    value: s.value,
    kind: 'add',
    color: s.color,
    tooltipRows: [
      ['Amount', formatCurrency(s.value, currencyCode)],
      ['Share', formatPercent((s.value / total) * 100, 1)],
    ],
  }));
  return renderWaterfallChartHtml({ title, steps, currencyCode });
}
