/**
 * Client-side localStorage persistence, clear/reset, and private cross-tool handoff.
 * Financial inputs NEVER leave the browser and NEVER enter URL query strings.
 */

import { DEFAULT_CURRENCY, normalizeCurrencyCode } from '../engine/currency.js';

const PREFIX = 'ecom_cashflow_v1_';
const CURRENCY_KEY = `${PREFIX}currency`;
const THEME_KEY = `${PREFIX}theme`;
const HANDOFF_KEY = `${PREFIX}handoff`;

function safeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage fallback
  }
  return null;
}

export function loadCurrency() {
  const store = safeStorage();
  if (!store) return DEFAULT_CURRENCY;
  try {
    return normalizeCurrencyCode(store.getItem(CURRENCY_KEY));
  } catch {
    return DEFAULT_CURRENCY;
  }
}

export function saveCurrency(code) {
  const normalized = normalizeCurrencyCode(code);
  const store = safeStorage();
  if (store) {
    try {
      store.setItem(CURRENCY_KEY, normalized);
    } catch {
      // ignore quota errors
    }
  }
  return normalized;
}

export function loadTheme() {
  const store = safeStorage();
  if (!store) return 'light';
  try {
    const val = store.getItem(THEME_KEY);
    return val === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  const store = safeStorage();
  if (store) {
    try {
      store.setItem(THEME_KEY, normalized);
    } catch {
      // ignore
    }
  }
  return normalized;
}

export function loadToolState(toolKey, defaults) {
  const store = safeStorage();
  if (!store) return { ...defaults };
  try {
    const raw = store.getItem(`${PREFIX}state_${toolKey}`);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...defaults };
    return { ...defaults, ...parsed };
  } catch {
    return { ...defaults };
  }
}

export function saveToolState(toolKey, state) {
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(`${PREFIX}state_${toolKey}`, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function clearToolState(toolKey) {
  const store = safeStorage();
  if (!store) return;
  try {
    store.removeItem(`${PREFIX}state_${toolKey}`);
  } catch {
    // ignore
  }
}

export function clearAllSavedData() {
  const store = safeStorage();
  if (!store) return;
  try {
    const keysToRemove = [];
    for (let i = 0; i < store.length; i += 1) {
      const k = store.key(i);
      if (k && k.startsWith(PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => store.removeItem(k));
  } catch {
    // ignore
  }
}

const TARGET_ROUTES = Object.freeze({
  roas: '../break-even-roas/',
  promo: '../max-safe-discount/',
  cashflow: '../inventory-cashflow-ccc/',
});

/**
 * Privately pass calculated Landed Cost per Sellable Unit to another tool via localStorage.
 */
export function sendLandedCostHandoff(targetTool, landedUnitCost, reportingCurrency) {
  const route = TARGET_ROUTES[targetTool];
  if (!route || !Number.isFinite(landedUnitCost) || landedUnitCost < 0) return false;
  const store = safeStorage();
  if (store) {
    try {
      const payload = {
        target: targetTool,
        landedUnitCost: Number(landedUnitCost.toFixed(2)),
        reportingCurrency: normalizeCurrencyCode(reportingCurrency),
        timestamp: Date.now(),
      };
      store.setItem(HANDOFF_KEY, JSON.stringify(payload));
      saveCurrency(payload.reportingCurrency);
    } catch {
      // ignore storage errors
    }
  }
  window.location.href = route;
  return true;
}

/**
 * Consume a pending one-time Landed Cost handoff for the active calculator page.
 */
export function consumeLandedCostHandoff(currentTool) {
  const store = safeStorage();
  if (!store) return null;
  try {
    const raw = store.getItem(HANDOFF_KEY);
    if (!raw) return null;
    const payload = JSON.parse(raw);
    if (!payload || payload.target !== currentTool) return null;
    store.removeItem(HANDOFF_KEY);
    if (!Number.isFinite(payload.landedUnitCost) || payload.landedUnitCost < 0) return null;
    return {
      landedUnitCost: payload.landedUnitCost,
      reportingCurrency: normalizeCurrencyCode(payload.reportingCurrency),
    };
  } catch {
    return null;
  }
}
